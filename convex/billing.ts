import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import {
    action,
    internalMutation,
    internalQuery,
    query,
} from "./_generated/server";
import { requireBetaUser, requireClerkId } from "./lib/auth";
import {
    ALWAYS_FREE_GUARANTEES,
    evaluateContributionMargin,
    inferBillingCycle,
    inferTierFromEntitlements,
    isSupportedRevenueCatEventType,
    isValidBoundClerkUserId,
    normalizeEnvironment,
    normalizeStore,
    PLAN_HYPOTHESES_CAD,
    reconcileRevenueCatEvent,
    resolveEffectiveEntitlement,
    tierToLegacyPlanTier,
    type BillingStatus,
    type BillingTier,
    type EffectiveEntitlement,
    type NormalizedRevenueCatEvent,
    type SubscriptionRecord,
} from "./lib/billing";
import { isValidEventId } from "./lib/progress";
import { getMonthKey } from "./lib/voiceSession";

const operationTypeValidator = v.union(
    v.literal("voice_session"),
    v.literal("chat_completion"),
    v.literal("memory_embedding"),
    v.literal("avatar_generation")
);

function mapDbSubToRecord(doc: {
    tier?: BillingTier;
    status: string;
    entitlements: string[];
    billingCycle?: "none" | "monthly" | "annual";
    productId?: string;
    store?: "app_store" | "play_store" | "stripe" | "promotional" | "unknown";
    environment?: "sandbox" | "production";
    willRenew?: boolean;
    expiresAt?: number;
    gracePeriodExpiresAt?: number;
    originalTransactionId?: string;
    lastEventId?: string;
    lastEventAt?: number;
    lastEventType?: string;
    updatedAt: number;
}): SubscriptionRecord {
    return {
        tier: doc.tier ?? inferTierFromEntitlements(doc.entitlements, doc.productId),
        status: doc.status as BillingStatus,
        entitlements: doc.entitlements,
        billingCycle: doc.billingCycle ?? inferBillingCycle(doc.productId),
        productId: doc.productId,
        store: doc.store ?? "unknown",
        environment: doc.environment ?? "sandbox",
        willRenew: doc.willRenew ?? false,
        expiresAt: doc.expiresAt,
        gracePeriodExpiresAt: doc.gracePeriodExpiresAt,
        originalTransactionId: doc.originalTransactionId,
        lastEventId: doc.lastEventId,
        lastEventAt: doc.lastEventAt ?? doc.updatedAt,
        lastEventType: doc.lastEventType,
    };
}

export function isBillingKillSwitchActive(): boolean {
    return process.env.BILLING_EMERGENCY_KILL_SWITCH === "true";
}

export function isPaidAiKillSwitchActive(): boolean {
    return process.env.PAID_AI_EMERGENCY_KILL_SWITCH === "true";
}

export function isServerBillingEnabled(): boolean {
    return (
        !isBillingKillSwitchActive() &&
        (process.env.BILLING_SANDBOX_ENABLED === "true" ||
            process.env.BILLING_PRODUCTION_ENABLED === "true")
    );
}

async function computeMonthlySpendSummary(
    ctx: { db: any },
    userId: string,
    monthKey: string
) {
    const [ledgerRows, voiceRows] = await Promise.all([
        ctx.db
            .query("usageLedger")
            .withIndex("by_user_month", (q: any) =>
                q.eq("userId", userId).eq("monthKey", monthKey)
            )
            .collect(),
        ctx.db
            .query("voiceUsageReservations")
            .withIndex("by_user_month", (q: any) =>
                q.eq("userId", userId).eq("monthKey", monthKey)
            )
            .collect(),
    ]);

    const seenEventIds = new Set<string>();
    let settledCostUsd = 0;
    let reservedCostUsd = 0;

    for (const row of ledgerRows) {
        seenEventIds.add(row.eventId);
        if (row.status === "settled") {
            settledCostUsd += row.settledCostUsd;
        } else if (row.status === "reserved") {
            reservedCostUsd += row.reservedCostUsd;
        }
    }

    let voiceUsedSeconds = 0;
    let voiceReservedSeconds = 0;
    for (const vRow of voiceRows) {
        if (vRow.status === "settled") {
            voiceUsedSeconds += vRow.settledSeconds;
            if (!seenEventIds.has(vRow.eventId)) {
                settledCostUsd += vRow.estimatedCostUsd;
            }
        } else if (vRow.status === "reserved") {
            voiceReservedSeconds += vRow.reservedSeconds;
        }
    }

    return {
        settledCostUsd: Number(settledCostUsd.toFixed(6)),
        reservedCostUsd: Number(reservedCostUsd.toFixed(6)),
        totalCommittedCostUsd: Number((settledCostUsd + reservedCostUsd).toFixed(6)),
        voiceUsedSeconds,
        voiceReservedSeconds,
    };
}

/**
 * Public Clerk-authenticated billing & usage guardrail status for the signed-in user.
 * Never trusts client-supplied entitlements or balances.
 */
export const getBillingStatus = query({
    args: {},
    handler: async (ctx) => {
        const user = await requireBetaUser(ctx);
        const nowMs = Date.now();
        const monthKey = getMonthKey(nowMs);

        const [subDoc, spend, latestConversation] = await Promise.all([
            ctx.db
                .query("subscriptions")
                .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
                .first(),
            computeMonthlySpendSummary(ctx, user.clerkId, monthKey),
            ctx.db
                .query("conversations")
                .withIndex("by_userId_updatedAt", (q) => q.eq("userId", user.clerkId))
                .order("desc")
                .first(),
        ]);

        const record = subDoc ? mapDbSubToRecord(subDoc) : null;
        const effective = resolveEffectiveEntitlement(record, nowMs);

        // Non-negotiable: never display upgrade/paywall prompts when recent conversation has crisis flags.
        const hasRecentSafetyFlag = Boolean(
            latestConversation?.safetyFlags && latestConversation.safetyFlags.length > 0
        );

        const remainingSpendUsd = Math.max(
            0,
            Number((effective.monthlySpendCapUsd - spend.totalCommittedCostUsd).toFixed(6))
        );
        const remainingVoiceSeconds = Math.max(
            0,
            effective.monthlyVoiceLimitSeconds -
                spend.voiceUsedSeconds -
                spend.voiceReservedSeconds
        );

        const plusMonthlyMargin = evaluateContributionMargin({
            planKey: "plus_monthly",
            monthlyVariableCostUsd: spend.settledCostUsd,
        });
        const plusAnnualMargin = evaluateContributionMargin({
            planKey: "plus_annual",
            monthlyVariableCostUsd: spend.settledCostUsd,
        });

        return {
            monthKey,
            tier: effective.tier,
            status: effective.status,
            isPaidActive: effective.isPaidActive,
            willRenew: effective.willRenew,
            entitlements: effective.entitlements,
            productId: record?.productId ?? null,
            billingCycle: record?.billingCycle ?? "none",
            store: record?.store ?? "unknown",
            environment: record?.environment ?? "sandbox",
            expiresAt: effective.expiresAt ?? null,
            gracePeriodExpiresAt: effective.gracePeriodExpiresAt ?? null,
            monthlyVoiceLimitSeconds: effective.monthlyVoiceLimitSeconds,
            voiceUsedSeconds: spend.voiceUsedSeconds,
            voiceReservedSeconds: spend.voiceReservedSeconds,
            remainingVoiceSeconds,
            monthlySpendCapUsd: effective.monthlySpendCapUsd,
            settledCostUsd: spend.settledCostUsd,
            reservedCostUsd: spend.reservedCostUsd,
            remainingSpendUsd,
            killSwitches: {
                billingKillSwitch: isBillingKillSwitchActive(),
                paidAiKillSwitch: isPaidAiKillSwitchActive(),
                voiceKillSwitch: process.env.VOICE_EMERGENCY_KILL_SWITCH === "true",
            },
            serverBillingEnabled: isServerBillingEnabled(),
            suppressUpgradePrompts: hasRecentSafetyFlag,
            alwaysFreeGuarantees: [...ALWAYS_FREE_GUARANTEES],
            planHypothesesCad: PLAN_HYPOTHESES_CAD,
            unitEconomics: {
                plusMonthly: plusMonthlyMargin,
                plusAnnual: plusAnnualMargin,
            },
        };
    },
});

/**
 * Internal helper used by server actions (e.g. voice & paid AI) to resolve effective entitlements
 * and monthly spend headroom atomically.
 */
export const getEffectiveEntitlementForUser = internalQuery({
    args: { userId: v.string() },
    handler: async (ctx, args) => {
        const nowMs = Date.now();
        const monthKey = getMonthKey(nowMs);
        const [subDoc, spend] = await Promise.all([
            ctx.db
                .query("subscriptions")
                .withIndex("by_userId", (q) => q.eq("userId", args.userId))
                .first(),
            computeMonthlySpendSummary(ctx, args.userId, monthKey),
        ]);
        const effective = resolveEffectiveEntitlement(
            subDoc ? mapDbSubToRecord(subDoc) : null,
            nowMs
        );
        return {
            monthKey,
            effective,
            spend,
            remainingSpendUsd: Math.max(
                0,
                Number((effective.monthlySpendCapUsd - spend.totalCommittedCostUsd).toFixed(6))
            ),
        };
    },
});

async function upsertSubscriptionAndMirror(
    ctx: { db: any },
    userId: string,
    next: SubscriptionRecord,
    nowMs: number
) {
    const existing = await ctx.db
        .query("subscriptions")
        .withIndex("by_userId", (q: any) => q.eq("userId", userId))
        .first();

    const effective = resolveEffectiveEntitlement(next, nowMs);
    const payload = {
        userId,
        status: next.status,
        entitlements: next.entitlements,
        tier: next.tier,
        billingCycle: next.billingCycle,
        productId: next.productId,
        store: next.store,
        environment: next.environment,
        willRenew: next.willRenew,
        expiresAt: next.expiresAt,
        gracePeriodExpiresAt: next.gracePeriodExpiresAt,
        originalTransactionId: next.originalTransactionId,
        lastEventId: next.lastEventId,
        lastEventAt: next.lastEventAt,
        lastEventType: next.lastEventType,
        revenueCatAppUserId: userId,
        updatedAt: nowMs,
    };

    if (existing) {
        await ctx.db.patch(existing._id, payload);
    } else {
        await ctx.db.insert("subscriptions", payload);
    }

    const user = await ctx.db
        .query("users")
        .withIndex("by_clerkId", (q: any) => q.eq("clerkId", userId))
        .first();
    if (user) {
        await ctx.db.patch(user._id, {
            planTier: effective.planTierMirror,
        });
    }

    return effective;
}

/**
 * Server-only RevenueCat webhook processor.
 * Guarantees:
 * - Strict eventId deduplication (replays are safe no-ops)
 * - Rejects unbound anonymous IDs ($RCAnonymousID:...)
 * - Out-of-order reconciliation (stale events never overwrite newer revocations/expirations)
 * - Atomic TRANSFER handling for login-switches across Clerk accounts on the same store receipt
 */
export const processRevenueCatWebhook = internalMutation({
    args: {
        eventId: v.string(),
        type: v.string(),
        appUserId: v.optional(v.string()),
        entitlementIds: v.optional(v.array(v.string())),
        productId: v.optional(v.string()),
        store: v.optional(v.string()),
        environment: v.optional(v.string()),
        eventTimestampMs: v.number(),
        expirationAtMs: v.optional(v.number()),
        gracePeriodExpirationAtMs: v.optional(v.number()),
        originalTransactionId: v.optional(v.string()),
        cancelReason: v.optional(v.string()),
        isTrial: v.optional(v.boolean()),
        transferredFrom: v.optional(v.array(v.string())),
        transferredTo: v.optional(v.array(v.string())),
    },
    handler: async (ctx, args) => {
        const nowMs = Date.now();
        const eventId = args.eventId.trim();
        if (!eventId || eventId.length > 160) {
            throw new ConvexError("Missing or invalid RevenueCat eventId.");
        }
        if (!isSupportedRevenueCatEventType(args.type)) {
            throw new ConvexError(`Unsupported RevenueCat event type: ${args.type}`);
        }

        // 1. Strict idempotency / webhook replay deduplication
        const existingEvent = await ctx.db
            .query("billingWebhookEvents")
            .withIndex("by_eventId", (q) => q.eq("eventId", eventId))
            .first();
        if (existingEvent) {
            return {
                duplicate: true,
                outcome: existingEvent.outcome,
                summary: existingEvent.summary,
            };
        }

        const environment = normalizeEnvironment(args.environment);
        const store = normalizeStore(args.store);
        const entitlementIds = args.entitlementIds ?? [];

        // 2. Special handling for login-switch / store receipt TRANSFER across Clerk accounts
        if (args.type === "TRANSFER") {
            const fromIds = (args.transferredFrom ?? []).filter(isValidBoundClerkUserId);
            const toIds = (args.transferredTo ?? []).filter(isValidBoundClerkUserId);

            if (fromIds.length === 0 && toIds.length === 0) {
                await ctx.db.insert("billingWebhookEvents", {
                    eventId,
                    userId: "unmapped",
                    eventType: args.type,
                    environment,
                    eventTimestampMs: args.eventTimestampMs,
                    processedAt: nowMs,
                    outcome: "ignored_unmapped",
                    summary: "Transfer contained no verified Clerk user IDs.",
                });
                return { duplicate: false, outcome: "ignored_unmapped" as const };
            }

            let sourceRecord: SubscriptionRecord | null = null;
            for (const fromId of fromIds) {
                const sub = await ctx.db
                    .query("subscriptions")
                    .withIndex("by_userId", (q) => q.eq("userId", fromId))
                    .first();
                if (sub) {
                    const currentRec = mapDbSubToRecord(sub);
                    if (!sourceRecord) sourceRecord = currentRec;
                    if (args.eventTimestampMs >= currentRec.lastEventAt) {
                        const revoked: SubscriptionRecord = {
                            ...currentRec,
                            tier: "free",
                            status: "expired",
                            entitlements: [],
                            willRenew: false,
                            gracePeriodExpiresAt: undefined,
                            lastEventId: eventId,
                            lastEventAt: args.eventTimestampMs,
                            lastEventType: "TRANSFER",
                        };
                        await upsertSubscriptionAndMirror(ctx, fromId, revoked, nowMs);
                    }
                }
            }

            const grantedTier = inferTierFromEntitlements(
                entitlementIds.length > 0 ? entitlementIds : sourceRecord?.entitlements ?? [],
                args.productId ?? sourceRecord?.productId
            );
            const targetTier: BillingTier = grantedTier !== "free" ? grantedTier : sourceRecord?.tier ?? "plus";

            for (const toId of toIds) {
                const targetUser = await ctx.db
                    .query("users")
                    .withIndex("by_clerkId", (q) => q.eq("clerkId", toId))
                    .first();
                if (!targetUser || targetUser.deletionPending) continue;

                const existingTo = await ctx.db
                    .query("subscriptions")
                    .withIndex("by_userId", (q) => q.eq("userId", toId))
                    .first();
                const currentTo = existingTo ? mapDbSubToRecord(existingTo) : null;
                if (currentTo && args.eventTimestampMs < currentTo.lastEventAt) {
                    continue;
                }

                const granted: SubscriptionRecord = {
                    tier: targetTier,
                    status: "active",
                    entitlements:
                        entitlementIds.length > 0
                            ? entitlementIds
                            : [tierToLegacyPlanTier(targetTier)],
                    billingCycle: inferBillingCycle(args.productId ?? sourceRecord?.productId),
                    productId: args.productId ?? sourceRecord?.productId,
                    store: store !== "unknown" ? store : sourceRecord?.store ?? "unknown",
                    environment,
                    willRenew: sourceRecord?.willRenew ?? true,
                    expiresAt: args.expirationAtMs ?? sourceRecord?.expiresAt,
                    gracePeriodExpiresAt: undefined,
                    originalTransactionId:
                        args.originalTransactionId ?? sourceRecord?.originalTransactionId,
                    lastEventId: eventId,
                    lastEventAt: args.eventTimestampMs,
                    lastEventType: "TRANSFER",
                };
                await upsertSubscriptionAndMirror(ctx, toId, granted, nowMs);
            }

            const auditUserId = toIds[0] ?? fromIds[0] ?? "unmapped";
            const summary = `Transferred receipt from [${fromIds.length}] to [${toIds.length}] Clerk accounts.`;
            await ctx.db.insert("billingWebhookEvents", {
                eventId,
                userId: auditUserId,
                eventType: args.type,
                environment,
                eventTimestampMs: args.eventTimestampMs,
                processedAt: nowMs,
                outcome: "transferred",
                summary,
            });
            return { duplicate: false, outcome: "transferred" as const, summary };
        }

        // 3. Standard single-account RevenueCat event: require verified Clerk user ID binding
        if (!isValidBoundClerkUserId(args.appUserId)) {
            await ctx.db.insert("billingWebhookEvents", {
                eventId,
                userId: "unmapped",
                eventType: args.type,
                environment,
                eventTimestampMs: args.eventTimestampMs,
                processedAt: nowMs,
                outcome: "ignored_unmapped",
                summary: "Rejected unbound or anonymous RevenueCat app_user_id.",
            });
            return { duplicate: false, outcome: "ignored_unmapped" as const };
        }

        const user = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", args.appUserId!))
            .first();
        if (!user || user.deletionPending) {
            await ctx.db.insert("billingWebhookEvents", {
                eventId,
                userId: args.appUserId,
                eventType: args.type,
                environment,
                eventTimestampMs: args.eventTimestampMs,
                processedAt: nowMs,
                outcome: "ignored_unmapped",
                summary: "No active Clerk user found for app_user_id.",
            });
            return { duplicate: false, outcome: "ignored_unmapped" as const };
        }

        const existingSub = await ctx.db
            .query("subscriptions")
            .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
            .first();
        const currentRecord = existingSub ? mapDbSubToRecord(existingSub) : null;

        const normalizedEvent: NormalizedRevenueCatEvent = {
            eventId,
            type: args.type,
            appUserId: user.clerkId,
            entitlementIds,
            productId: args.productId,
            store,
            environment,
            eventTimestampMs: args.eventTimestampMs,
            expirationAtMs: args.expirationAtMs,
            gracePeriodExpirationAtMs: args.gracePeriodExpirationAtMs,
            originalTransactionId: args.originalTransactionId,
            cancelReason: args.cancelReason,
            isTrial: args.isTrial,
        };

        const reconciled = reconcileRevenueCatEvent(currentRecord, normalizedEvent);
        if (!reconciled.applied) {
            const summary = `Ignored stale ${args.type} event (${args.eventTimestampMs} < ${currentRecord?.lastEventAt ?? 0}).`;
            await ctx.db.insert("billingWebhookEvents", {
                eventId,
                userId: user.clerkId,
                eventType: args.type,
                environment,
                eventTimestampMs: args.eventTimestampMs,
                processedAt: nowMs,
                outcome: "ignored_stale",
                summary,
            });
            return { duplicate: false, outcome: "ignored_stale" as const, summary };
        }

        const effective = await upsertSubscriptionAndMirror(
            ctx,
            user.clerkId,
            reconciled.next,
            nowMs
        );
        const summary = `Applied ${args.type} -> tier=${effective.tier}, status=${effective.status}.`;
        await ctx.db.insert("billingWebhookEvents", {
            eventId,
            userId: user.clerkId,
            eventType: args.type,
            environment,
            eventTimestampMs: args.eventTimestampMs,
            processedAt: nowMs,
            outcome: "applied",
            summary,
        });

        return {
            duplicate: false,
            outcome: "applied" as const,
            tier: effective.tier,
            status: effective.status,
            summary,
        };
    },
});

/**
 * Server-only store restore / RevenueCat REST subscriber sync reconciliation.
 * Never trusts client-supplied entitlement claims; called only after server verification.
 */
export const reconcileStoreRestore = internalMutation({
    args: {
        userId: v.string(),
        entitlementIds: v.array(v.string()),
        productId: v.optional(v.string()),
        store: v.optional(v.string()),
        environment: v.optional(v.string()),
        willRenew: v.boolean(),
        expiresAt: v.optional(v.number()),
        gracePeriodExpiresAt: v.optional(v.number()),
        syncedAtMs: v.number(),
    },
    handler: async (ctx, args) => {
        const nowMs = Date.now();
        const user = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", args.userId))
            .first();
        if (!user || user.deletionPending) {
            throw new ConvexError("Account not found.");
        }

        const existingSub = await ctx.db
            .query("subscriptions")
            .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
            .first();
        const current = existingSub ? mapDbSubToRecord(existingSub) : null;

        // Protect against stale restore overwriting a newer webhook revocation
        if (current && args.syncedAtMs < current.lastEventAt) {
            return {
                applied: false,
                effective: resolveEffectiveEntitlement(current, nowMs),
            };
        }

        const tier = inferTierFromEntitlements(args.entitlementIds, args.productId);
        const hasActiveWindow =
            tier !== "free" &&
            (args.expiresAt === undefined ||
                args.expiresAt > nowMs ||
                (args.gracePeriodExpiresAt !== undefined && args.gracePeriodExpiresAt > nowMs));

        const status: BillingStatus = !hasActiveWindow
            ? "expired"
            : args.gracePeriodExpiresAt &&
                args.expiresAt &&
                args.expiresAt <= nowMs &&
                args.gracePeriodExpiresAt > nowMs
              ? "grace_period"
              : args.willRenew
                ? "active"
                : "cancelled";

        const next: SubscriptionRecord = {
            tier: hasActiveWindow ? tier : "free",
            status,
            entitlements: hasActiveWindow ? args.entitlementIds : [],
            billingCycle: inferBillingCycle(args.productId),
            productId: args.productId,
            store: normalizeStore(args.store),
            environment: normalizeEnvironment(args.environment),
            willRenew: hasActiveWindow ? args.willRenew : false,
            expiresAt: args.expiresAt,
            gracePeriodExpiresAt: args.gracePeriodExpiresAt,
            originalTransactionId: current?.originalTransactionId,
            lastEventId: `restore_${args.syncedAtMs}`,
            lastEventAt: args.syncedAtMs,
            lastEventType: "RESTORE_SYNC",
        };

        const effective = await upsertSubscriptionAndMirror(ctx, user.clerkId, next, nowMs);
        return { applied: true, effective };
    },
});

/**
 * Clerk-authenticated restore/sync action that queries RevenueCat REST API server-side.
 * Remains strictly dormant while billing is disabled or killed.
 */
export const syncSubscriptionFromServer = action({
    args: {},
    handler: async (
        ctx
    ): Promise<{ applied: boolean; effective: EffectiveEntitlement }> => {
        const userId = await requireClerkId(ctx);
        if (!isServerBillingEnabled()) {
            throw new ConvexError(
                "Purchases and subscription sync are disabled during beta. Core wellness and safety tools remain free."
            );
        }
        const apiKey = process.env.REVENUECAT_SECRET_API_KEY;
        if (!apiKey) {
            throw new ConvexError("Billing sync is not configured on the server yet.");
        }

        const resp = await fetch(
            `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    Accept: "application/json",
                },
                signal: AbortSignal.timeout(15000),
            }
        );

        if (!resp.ok) {
            throw new ConvexError("Couldn’t verify subscription status right now. Please try again.");
        }

        const data = (await resp.json()) as {
            subscriber?: {
                entitlements?: Record<
                    string,
                    {
                        expires_date?: string | null;
                        grace_period_expires_date?: string | null;
                        product_identifier?: string;
                    }
                >;
                subscriptions?: Record<
                    string,
                    {
                        store?: string;
                        is_sandbox?: boolean;
                        unsubscribe_detected_at?: string | null;
                    }
                >;
            };
        };

        const subscriber = data.subscriber ?? {};
        const entMap = subscriber.entitlements ?? {};
        const subMap = subscriber.subscriptions ?? {};
        const nowMs = Date.now();

        const activeEntitlements: string[] = [];
        let primaryProductId: string | undefined;
        let primaryExpiresAt: number | undefined;
        let primaryGraceAt: number | undefined;
        let willRenew = false;
        let store: string | undefined;
        let environment: "sandbox" | "production" = "sandbox";

        for (const [entId, ent] of Object.entries(entMap)) {
            const expMs = ent.expires_date ? Date.parse(ent.expires_date) : undefined;
            const graceMs = ent.grace_period_expires_date
                ? Date.parse(ent.grace_period_expires_date)
                : undefined;
            const isValid =
                expMs === undefined ||
                expMs > nowMs ||
                (graceMs !== undefined && graceMs > nowMs);
            if (isValid) {
                activeEntitlements.push(entId);
                if (!primaryProductId && ent.product_identifier) {
                    primaryProductId = ent.product_identifier;
                    primaryExpiresAt = expMs;
                    primaryGraceAt = graceMs;
                    const subMeta = subMap[ent.product_identifier];
                    if (subMeta) {
                        store = subMeta.store;
                        environment = subMeta.is_sandbox === false ? "production" : "sandbox";
                        willRenew = !subMeta.unsubscribe_detected_at;
                    }
                }
            }
        }

        return await ctx.runMutation(internal.billing.reconcileStoreRestore, {
            userId,
            entitlementIds: activeEntitlements,
            productId: primaryProductId,
            store,
            environment,
            willRenew,
            expiresAt: primaryExpiresAt,
            gracePeriodExpiresAt: primaryGraceAt,
            syncedAtMs: nowMs,
        });
    },
});

/**
 * Server-only atomic usage budget reservation enforcing monthly USD spend caps
 * and emergency kill switches before any paid third-party AI/voice call executes.
 */
export const reserveUsageBudget = internalMutation({
    args: {
        userId: v.string(),
        operationType: operationTypeValidator,
        eventId: v.string(),
        reservedUnits: v.number(),
        reservedCostUsd: v.number(),
    },
    handler: async (ctx, args) => {
        if (isPaidAiKillSwitchActive()) {
            throw new ConvexError(
                "Paid AI features are temporarily paused by an emergency spend guardrail. Core wellness and Get Help remain available."
            );
        }
        if (!isValidEventId(args.eventId)) {
            throw new ConvexError("Invalid usage reservation eventId.");
        }
        if (args.reservedUnits < 0 || args.reservedCostUsd < 0) {
            throw new ConvexError("Reservation units and cost must be non-negative.");
        }

        // Strict idempotency
        const existing = await ctx.db
            .query("usageLedger")
            .withIndex("by_user_event", (q) =>
                q.eq("userId", args.userId).eq("eventId", args.eventId)
            )
            .first();
        if (existing) {
            return {
                ledgerId: existing._id,
                status: existing.status,
                reservedCostUsd: existing.reservedCostUsd,
                replayed: true,
            };
        }

        const nowMs = Date.now();
        const monthKey = getMonthKey(nowMs);
        const [subDoc, spend] = await Promise.all([
            ctx.db
                .query("subscriptions")
                .withIndex("by_userId", (q) => q.eq("userId", args.userId))
                .first(),
            computeMonthlySpendSummary(ctx, args.userId, monthKey),
        ]);

        const effective = resolveEffectiveEntitlement(
            subDoc ? mapDbSubToRecord(subDoc) : null,
            nowMs
        );
        const remainingUsd = Number(
            (effective.monthlySpendCapUsd - spend.totalCommittedCostUsd).toFixed(6)
        );
        if (args.reservedCostUsd > remainingUsd) {
            throw new ConvexError(
                "Monthly usage guardrail reached for this account. Core text support, journal, and Get Help remain available."
            );
        }

        const ledgerId = await ctx.db.insert("usageLedger", {
            userId: args.userId,
            monthKey,
            operationType: args.operationType,
            eventId: args.eventId,
            status: "reserved",
            reservedUnits: args.reservedUnits,
            settledUnits: 0,
            reservedCostUsd: Number(args.reservedCostUsd.toFixed(6)),
            settledCostUsd: 0,
            createdAt: nowMs,
        });

        return {
            ledgerId,
            status: "reserved" as const,
            reservedCostUsd: Number(args.reservedCostUsd.toFixed(6)),
            remainingSpendUsd: Number((remainingUsd - args.reservedCostUsd).toFixed(6)),
            replayed: false,
        };
    },
});

/**
 * Server-only idempotent settlement of a previously reserved usage ledger row.
 * Replaces reservedCostUsd with actual settledCostUsd (freeing unused headroom).
 */
export const settleUsageBudget = internalMutation({
    args: {
        userId: v.string(),
        eventId: v.string(),
        settledUnits: v.number(),
        settledCostUsd: v.number(),
    },
    handler: async (ctx, args) => {
        const row = await ctx.db
            .query("usageLedger")
            .withIndex("by_user_event", (q) =>
                q.eq("userId", args.userId).eq("eventId", args.eventId)
            )
            .first();
        if (!row) {
            throw new ConvexError("Usage reservation not found.");
        }
        if (row.status === "settled" || row.status === "released") {
            return {
                ledgerId: row._id,
                status: row.status,
                settledCostUsd: row.settledCostUsd,
                alreadyFinalized: true,
            };
        }

        const nowMs = Date.now();
        const safeUnits = Math.max(0, args.settledUnits);
        const safeCost = Math.max(0, Number(args.settledCostUsd.toFixed(6)));
        const nextStatus = safeUnits === 0 && safeCost === 0 ? "released" : "settled";

        await ctx.db.patch(row._id, {
            status: nextStatus,
            settledUnits: safeUnits,
            settledCostUsd: safeCost,
            settledAt: nowMs,
        });

        return {
            ledgerId: row._id,
            status: nextStatus,
            settledCostUsd: safeCost,
            alreadyFinalized: false,
        };
    },
});

/**
 * Server-only release of an unused usage reservation (e.g. provider error/timeout).
 */
export const releaseUsageBudget = internalMutation({
    args: {
        userId: v.string(),
        eventId: v.string(),
    },
    handler: async (ctx, args) => {
        const row = await ctx.db
            .query("usageLedger")
            .withIndex("by_user_event", (q) =>
                q.eq("userId", args.userId).eq("eventId", args.eventId)
            )
            .first();
        if (!row || row.status !== "reserved") {
            return { released: false };
        }
        await ctx.db.patch(row._id, {
            status: "released",
            settledUnits: 0,
            settledCostUsd: 0,
            settledAt: Date.now(),
        });
        return { released: true };
    },
});
