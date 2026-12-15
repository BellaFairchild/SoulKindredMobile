/**
 * Pure server-side billing, RevenueCat webhook reconciliation, spend-cap, and
 * contribution-margin calculations for Phase 5 (Kindred Plus & Usage Guardrails).
 *
 * Non-negotiables:
 * - Crisis support (Get Help), privacy controls, memory editing/erasure, data export,
 *   account deletion, Rest Mode, and core wellness are NEVER paywalled.
 * - Pricing & allowances remain unapproved hypotheses until measured >=60% contribution
 *   margin and explicit owner sign-off.
 */

export type BillingTier = "free" | "plus" | "circle";

export type BillingStatus =
    | "none"
    | "trialing"
    | "active"
    | "grace_period"
    | "billing_issue"
    | "cancelled"
    | "expired"
    | "refunded";

export type BillingCycle = "none" | "monthly" | "annual";
export type BillingStore = "app_store" | "play_store" | "stripe" | "promotional" | "unknown";
export type BillingEnvironment = "sandbox" | "production";

export type RevenueCatEventType =
    | "INITIAL_PURCHASE"
    | "RENEWAL"
    | "PRODUCT_CHANGE"
    | "CANCELLATION"
    | "UNCANCELLATION"
    | "BILLING_ISSUE"
    | "EXPIRATION"
    | "REFUND"
    | "SUBSCRIPTION_PAUSED"
    | "TRANSFER"
    | "NON_RENEWING_PURCHASE";

export const SUPPORTED_REVENUECAT_EVENTS: readonly RevenueCatEventType[] = [
    "INITIAL_PURCHASE",
    "RENEWAL",
    "PRODUCT_CHANGE",
    "CANCELLATION",
    "UNCANCELLATION",
    "BILLING_ISSUE",
    "EXPIRATION",
    "REFUND",
    "SUBSCRIPTION_PAUSED",
    "TRANSFER",
    "NON_RENEWING_PURCHASE",
];

// Unapproved pricing hypotheses in CAD (require measured >=60% margin + owner sign-off).
export const PLAN_HYPOTHESES_CAD = {
    plus_monthly: {
        tier: "plus" as const,
        cycle: "monthly" as const,
        grossPriceCad: 14.99,
        monthlyEquivalentCad: 14.99,
        storeFeeRate: 0.15, // Apple/Google Small Business Program (15%)
        maxVariableCostCad: 5.1, // >=60% contribution margin on $12.74 net
    },
    plus_annual: {
        tier: "plus" as const,
        cycle: "annual" as const,
        grossPriceCad: 119.99,
        monthlyEquivalentCad: 10.0,
        storeFeeRate: 0.15,
        maxVariableCostCad: 3.4, // >=60% contribution margin on $8.50/mo net
    },
    circle_monthly: {
        tier: "circle" as const,
        cycle: "monthly" as const,
        grossPriceCad: 24.99,
        monthlyEquivalentCad: 24.99,
        storeFeeRate: 0.15,
        maxVariableCostCad: 8.5,
    },
    circle_annual: {
        tier: "circle" as const,
        cycle: "annual" as const,
        grossPriceCad: 199.99,
        monthlyEquivalentCad: 16.67,
        storeFeeRate: 0.15,
        maxVariableCostCad: 5.66,
    },
} as const;

export const MIN_LAUNCH_CONTRIBUTION_MARGIN_PCT = 60;
export const DEFAULT_USD_TO_CAD_RATE = 1.38;

// Hard server-enforced monthly variable spend caps (USD) per account to prevent runaway bills.
export const MONTHLY_SPEND_CAP_USD: Record<BillingTier, number> = {
    free: 0.75,
    plus: 3.65, // ~ $5.04 CAD at 1.38 FX, strictly under $5.10 CAD monthly cap
    circle: 6.1, // ~ $8.42 CAD at 1.38 FX, strictly under $8.50 CAD monthly cap
};

export const MONTHLY_VOICE_ALLOWANCE_SECONDS: Record<BillingTier, number> = {
    free: 5 * 60, // 5 min preview
    plus: 90 * 60, // 90 min hypothesis (Inworld + LiveKit)
    circle: 180 * 60, // 180 min hypothesis
};

// Always-free features that must never be gated by tier, billing issue, or kill switch.
export const ALWAYS_FREE_GUARANTEES = [
    "Crisis support & Get Help (offline & online)",
    "Privacy controls & Memory Journal inspection/erasure",
    "Portable memory export & full account deletion",
    "Rest Mode (streak pause) & lifetime Days Together",
    "Core text chat, private journal, mood check-ins & grounding tools",
] as const;

export type SubscriptionRecord = {
    tier: BillingTier;
    status: BillingStatus;
    entitlements: string[];
    billingCycle: BillingCycle;
    productId?: string;
    store: BillingStore;
    environment: BillingEnvironment;
    willRenew: boolean;
    expiresAt?: number;
    gracePeriodExpiresAt?: number;
    originalTransactionId?: string;
    lastEventId?: string;
    lastEventAt: number;
    lastEventType?: string;
};

export type NormalizedRevenueCatEvent = {
    eventId: string;
    type: RevenueCatEventType;
    appUserId: string;
    entitlementIds: string[];
    productId?: string;
    store: BillingStore;
    environment: BillingEnvironment;
    eventTimestampMs: number;
    expirationAtMs?: number;
    gracePeriodExpirationAtMs?: number;
    originalTransactionId?: string;
    cancelReason?: string;
    isTrial?: boolean;
    transferredFrom?: string[];
    transferredTo?: string[];
};

export type EffectiveEntitlement = {
    tier: BillingTier;
    planTierMirror: "free" | "soul_plus" | "circle";
    status: BillingStatus;
    isPaidActive: boolean;
    willRenew: boolean;
    expiresAt?: number;
    gracePeriodExpiresAt?: number;
    entitlements: string[];
    monthlyVoiceLimitSeconds: number;
    monthlySpendCapUsd: number;
};

export function isSupportedRevenueCatEventType(value: string): value is RevenueCatEventType {
    return (SUPPORTED_REVENUECAT_EVENTS as readonly string[]).includes(value);
}

/**
 * Rejects RevenueCat anonymous IDs ($RCAnonymousID:...) so entitlements only attach
 * to verified Clerk user IDs.
 */
export function isValidBoundClerkUserId(appUserId: string | undefined | null): appUserId is string {
    if (!appUserId) return false;
    const trimmed = appUserId.trim();
    if (!trimmed || trimmed.length > 128) return false;
    if (trimmed.startsWith("$RCAnonymousID:")) return false;
    return true;
}

export function normalizeStore(raw?: string): BillingStore {
    const upper = (raw ?? "").toUpperCase();
    if (upper === "APP_STORE" || upper === "MAC_APP_STORE") return "app_store";
    if (upper === "PLAY_STORE") return "play_store";
    if (upper === "STRIPE") return "stripe";
    if (upper === "PROMOTIONAL") return "promotional";
    return "unknown";
}

export function normalizeEnvironment(raw?: string): BillingEnvironment {
    return (raw ?? "").toUpperCase() === "PRODUCTION" ? "production" : "sandbox";
}

export function inferBillingCycle(productId?: string): BillingCycle {
    const id = (productId ?? "").toLowerCase();
    if (!id) return "none";
    if (id.includes("annual") || id.includes("yearly") || id.includes("year")) return "annual";
    if (id.includes("month")) return "monthly";
    return "monthly";
}

export function inferTierFromEntitlements(entitlementIds: string[], productId?: string): BillingTier {
    const normalized = entitlementIds.map((e) => e.toLowerCase());
    const prod = (productId ?? "").toLowerCase();
    if (
        normalized.some((e) => e.includes("circle")) ||
        prod.includes("circle")
    ) {
        return "circle";
    }
    if (
        normalized.some((e) => e === "soul_plus" || e === "kindred_plus" || e === "plus") ||
        prod.includes("plus")
    ) {
        return "plus";
    }
    return "free";
}

export function tierToLegacyPlanTier(tier: BillingTier): "free" | "soul_plus" | "circle" {
    if (tier === "plus") return "soul_plus";
    if (tier === "circle") return "circle";
    return "free";
}

export function legacyPlanTierToTier(planTier?: string): BillingTier {
    if (planTier === "circle") return "circle";
    if (planTier === "soul_plus" || planTier === "plus") return "plus";
    return "free";
}

/**
 * Constant-time authorization header check for RevenueCat webhooks.
 * Supports either exact token match or "Bearer <token>".
 */
export function verifyRevenueCatWebhookAuth(
    authHeader: string | null | undefined,
    expectedSecret: string | null | undefined
): boolean {
    if (!authHeader || !expectedSecret || !expectedSecret.trim()) return false;
    const expected = expectedSecret.trim();
    const provided = authHeader.trim().startsWith("Bearer ")
        ? authHeader.trim().slice("Bearer ".length).trim()
        : authHeader.trim();
    if (provided.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) {
        diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
    }
    return diff === 0;
}

/**
 * Computes effective server-side entitlements at a given timestamp.
 * Automatically downgrades expired subscriptions or expired grace periods to "free"
 * without deleting any user data, memories, companions, or safety features.
 */
export function resolveEffectiveEntitlement(
    sub: Partial<SubscriptionRecord> | null | undefined,
    nowMs: number
): EffectiveEntitlement {
    if (!sub) {
        return {
            tier: "free",
            planTierMirror: "free",
            status: "none",
            isPaidActive: false,
            willRenew: false,
            entitlements: [],
            monthlyVoiceLimitSeconds: MONTHLY_VOICE_ALLOWANCE_SECONDS.free,
            monthlySpendCapUsd: MONTHLY_SPEND_CAP_USD.free,
        };
    }

    const baseTier: BillingTier =
        sub.tier ??
        inferTierFromEntitlements(sub.entitlements ?? [], sub.productId);
    const rawStatus: BillingStatus = sub.status ?? "none";

    // Immediate non-active statuses
    if (rawStatus === "refunded" || rawStatus === "expired" || rawStatus === "none") {
        return {
            tier: "free",
            planTierMirror: "free",
            status: rawStatus,
            isPaidActive: false,
            willRenew: false,
            expiresAt: sub.expiresAt,
            gracePeriodExpiresAt: sub.gracePeriodExpiresAt,
            entitlements: [],
            monthlyVoiceLimitSeconds: MONTHLY_VOICE_ALLOWANCE_SECONDS.free,
            monthlySpendCapUsd: MONTHLY_SPEND_CAP_USD.free,
        };
    }

    // Grace period check: active only until gracePeriodExpiresAt (or expiresAt)
    if (rawStatus === "grace_period" || rawStatus === "billing_issue") {
        const graceUntil = sub.gracePeriodExpiresAt ?? sub.expiresAt ?? 0;
        if (graceUntil > nowMs && baseTier !== "free") {
            return {
                tier: baseTier,
                planTierMirror: tierToLegacyPlanTier(baseTier),
                status: "grace_period",
                isPaidActive: true,
                willRenew: Boolean(sub.willRenew),
                expiresAt: sub.expiresAt,
                gracePeriodExpiresAt: graceUntil,
                entitlements: sub.entitlements ?? [tierToLegacyPlanTier(baseTier)],
                monthlyVoiceLimitSeconds: MONTHLY_VOICE_ALLOWANCE_SECONDS[baseTier],
                monthlySpendCapUsd: MONTHLY_SPEND_CAP_USD[baseTier],
            };
        }
        return {
            tier: "free",
            planTierMirror: "free",
            status: "expired",
            isPaidActive: false,
            willRenew: false,
            expiresAt: sub.expiresAt,
            gracePeriodExpiresAt: sub.gracePeriodExpiresAt,
            entitlements: [],
            monthlyVoiceLimitSeconds: MONTHLY_VOICE_ALLOWANCE_SECONDS.free,
            monthlySpendCapUsd: MONTHLY_SPEND_CAP_USD.free,
        };
    }

    // Active / trialing / cancelled-but-not-yet-expired
    const stillWithinWindow =
        sub.expiresAt === undefined || sub.expiresAt > nowMs;
    if (stillWithinWindow && baseTier !== "free") {
        return {
            tier: baseTier,
            planTierMirror: tierToLegacyPlanTier(baseTier),
            status: rawStatus,
            isPaidActive: true,
            willRenew: rawStatus === "cancelled" ? false : Boolean(sub.willRenew),
            expiresAt: sub.expiresAt,
            gracePeriodExpiresAt: sub.gracePeriodExpiresAt,
            entitlements: sub.entitlements ?? [tierToLegacyPlanTier(baseTier)],
            monthlyVoiceLimitSeconds: MONTHLY_VOICE_ALLOWANCE_SECONDS[baseTier],
            monthlySpendCapUsd: MONTHLY_SPEND_CAP_USD[baseTier],
        };
    }

    return {
        tier: "free",
        planTierMirror: "free",
        status: "expired",
        isPaidActive: false,
        willRenew: false,
        expiresAt: sub.expiresAt,
        gracePeriodExpiresAt: sub.gracePeriodExpiresAt,
        entitlements: [],
        monthlyVoiceLimitSeconds: MONTHLY_VOICE_ALLOWANCE_SECONDS.free,
        monthlySpendCapUsd: MONTHLY_SPEND_CAP_USD.free,
    };
}

function eventTieBreakerPriority(type: RevenueCatEventType): number {
    switch (type) {
        case "REFUND":
            return 100;
        case "EXPIRATION":
            return 90;
        case "BILLING_ISSUE":
            return 70;
        case "CANCELLATION":
            return 60;
        case "UNCANCELLATION":
            return 55;
        case "PRODUCT_CHANGE":
            return 50;
        case "RENEWAL":
            return 40;
        case "INITIAL_PURCHASE":
        case "NON_RENEWING_PURCHASE":
            return 30;
        case "SUBSCRIPTION_PAUSED":
            return 65;
        case "TRANSFER":
            return 80;
    }
}

export type ReconcileResult =
    | { applied: false; reason: "stale_out_of_order" }
    | { applied: true; next: SubscriptionRecord };

/**
 * Pure out-of-order RevenueCat subscription state reconciliation.
 * Older webhooks arriving late never resurrect a cancelled, expired, or refunded state.
 */
export function reconcileRevenueCatEvent(
    current: SubscriptionRecord | null,
    event: NormalizedRevenueCatEvent
): ReconcileResult {
    if (current) {
        if (event.eventTimestampMs < current.lastEventAt) {
            return { applied: false, reason: "stale_out_of_order" };
        }
        if (
            event.eventTimestampMs === current.lastEventAt &&
            current.lastEventType &&
            isSupportedRevenueCatEventType(current.lastEventType) &&
            eventTieBreakerPriority(event.type) < eventTieBreakerPriority(current.lastEventType)
        ) {
            return { applied: false, reason: "stale_out_of_order" };
        }
    }

    const inferredTier = inferTierFromEntitlements(
        event.entitlementIds,
        event.productId ?? current?.productId
    );
    const activeTier: BillingTier =
        inferredTier !== "free" ? inferredTier : current?.tier ?? "plus";
    const entitlementList =
        event.entitlementIds.length > 0
            ? event.entitlementIds
            : activeTier !== "free"
              ? [tierToLegacyPlanTier(activeTier)]
              : [];

    const base: SubscriptionRecord = {
        tier: activeTier,
        status: current?.status ?? "none",
        entitlements: entitlementList,
        billingCycle: inferBillingCycle(event.productId ?? current?.productId),
        productId: event.productId ?? current?.productId,
        store: event.store !== "unknown" ? event.store : current?.store ?? "unknown",
        environment: event.environment,
        willRenew: current?.willRenew ?? false,
        expiresAt: event.expirationAtMs ?? current?.expiresAt,
        gracePeriodExpiresAt:
            event.gracePeriodExpirationAtMs ?? current?.gracePeriodExpiresAt,
        originalTransactionId:
            event.originalTransactionId ?? current?.originalTransactionId,
        lastEventId: event.eventId,
        lastEventAt: event.eventTimestampMs,
        lastEventType: event.type,
    };

    switch (event.type) {
        case "INITIAL_PURCHASE":
        case "RENEWAL":
        case "PRODUCT_CHANGE":
        case "NON_RENEWING_PURCHASE":
            return {
                applied: true,
                next: {
                    ...base,
                    status: event.isTrial ? "trialing" : "active",
                    willRenew: event.type !== "NON_RENEWING_PURCHASE",
                    gracePeriodExpiresAt: undefined,
                },
            };

        case "UNCANCELLATION":
            return {
                applied: true,
                next: {
                    ...base,
                    status: "active",
                    willRenew: true,
                },
            };

        case "CANCELLATION": {
            const isRefundCancellation =
                (event.cancelReason ?? "").toUpperCase() === "CUSTOMER_SUPPORT";
            if (isRefundCancellation) {
                return {
                    applied: true,
                    next: {
                        ...base,
                        tier: "free",
                        status: "refunded",
                        entitlements: [],
                        willRenew: false,
                        gracePeriodExpiresAt: undefined,
                    },
                };
            }
            // Normal cancellation preserves paid access until expiresAt.
            return {
                applied: true,
                next: {
                    ...base,
                    status: "cancelled",
                    willRenew: false,
                },
            };
        }

        case "BILLING_ISSUE":
            return {
                applied: true,
                next: {
                    ...base,
                    status: event.gracePeriodExpirationAtMs ? "grace_period" : "billing_issue",
                    willRenew: true,
                    gracePeriodExpiresAt:
                        event.gracePeriodExpirationAtMs ??
                        event.expirationAtMs ??
                        current?.expiresAt,
                },
            };

        case "SUBSCRIPTION_PAUSED":
            return {
                applied: true,
                next: {
                    ...base,
                    status: "cancelled",
                    willRenew: false,
                },
            };

        case "EXPIRATION":
            return {
                applied: true,
                next: {
                    ...base,
                    tier: "free",
                    status: "expired",
                    entitlements: [],
                    willRenew: false,
                    gracePeriodExpiresAt: undefined,
                },
            };

        case "REFUND":
            return {
                applied: true,
                next: {
                    ...base,
                    tier: "free",
                    status: "refunded",
                    entitlements: [],
                    willRenew: false,
                    gracePeriodExpiresAt: undefined,
                },
            };

        case "TRANSFER":
            // Transfer is handled per-account in convex/billing.ts; if passed directly, treat as active grant.
            return {
                applied: true,
                next: {
                    ...base,
                    status: "active",
                    willRenew: true,
                },
            };
    }
}

export type ContributionMarginReport = {
    planKey: keyof typeof PLAN_HYPOTHESES_CAD;
    monthlyGrossCad: number;
    monthlyNetCad: number;
    variableCostUsd: number;
    variableCostCad: number;
    contributionCad: number;
    contributionMarginPct: number;
    maxAllowedVariableCostCad: number;
    meetsLaunchGate: boolean;
};

/**
 * Evaluates whether measured per-user monthly variable costs (LiveKit + Inworld + LLM + embeddings)
 * satisfy the non-negotiable >=60% contribution margin launch gate in CAD.
 */
export function evaluateContributionMargin(params: {
    planKey: keyof typeof PLAN_HYPOTHESES_CAD;
    monthlyVariableCostUsd: number;
    usdToCadRate?: number;
}): ContributionMarginReport {
    const plan = PLAN_HYPOTHESES_CAD[params.planKey];
    const fx = params.usdToCadRate ?? DEFAULT_USD_TO_CAD_RATE;
    const monthlyNetCad = Number((plan.monthlyEquivalentCad * (1 - plan.storeFeeRate)).toFixed(4));
    const variableCostUsd = Math.max(0, Number(params.monthlyVariableCostUsd.toFixed(6)));
    const variableCostCad = Number((variableCostUsd * fx).toFixed(4));
    const contributionCad = Number((monthlyNetCad - variableCostCad).toFixed(4));
    const contributionMarginPct =
        monthlyNetCad > 0 ? Number(((contributionCad / monthlyNetCad) * 100).toFixed(2)) : 0;

    return {
        planKey: params.planKey,
        monthlyGrossCad: plan.monthlyEquivalentCad,
        monthlyNetCad,
        variableCostUsd,
        variableCostCad,
        contributionCad,
        contributionMarginPct,
        maxAllowedVariableCostCad: plan.maxVariableCostCad,
        meetsLaunchGate:
            contributionMarginPct >= MIN_LAUNCH_CONTRIBUTION_MARGIN_PCT &&
            variableCostCad <= plan.maxVariableCostCad,
    };
}
