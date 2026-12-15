import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import {
    action,
    internalMutation,
    mutation,
    query,
} from "./_generated/server";
import { getOwnedConversation, requireBetaUser } from "./lib/auth";
import {
    DEFAULT_VOICE_ID,
    getVoiceProfile,
    isValidVoiceProfile,
} from "./lib/companionCatalog";
import { isValidEventId } from "./lib/progress";
import { isSafetyCategory } from "./lib/safety";
import {
    buildOpaqueRoomName,
    computeMonthlyQuotaLimitSeconds,
    DEFAULT_SESSION_RESERVATION_SECONDS,
    estimateVoiceSessionCostUsd,
    getMonthKey,
    inspectVoiceTranscript,
    MAX_SESSION_RESERVATION_SECONDS,
    type AmbientSoundscape,
    type VoiceMode,
} from "./lib/voiceSession";
import {
    DEFAULT_LIVEKIT_TOKEN_TTL_SECONDS,
    mintLiveKitAccessToken,
} from "./lib/voiceToken";
import {
    legacyPlanTierToTier,
    MONTHLY_SPEND_CAP_USD,
    resolveEffectiveEntitlement,
    type BillingStatus,
} from "./lib/billing";

const modeValidator = v.union(v.literal("push_to_talk"), v.literal("walk_with_me"));
const ambientValidator = v.union(
    v.literal("none"),
    v.literal("cabin_hearth"),
    v.literal("gentle_rain"),
    v.literal("beach_waves")
);

export const getVoiceStatus = query({
    args: {},
    handler: async (ctx) => {
        const user = await requireBetaUser(ctx);
        const nowMs = Date.now();
        const monthKey = getMonthKey(nowMs);

        const [activeCompanion, monthReservations, recentSessions, subDoc] = await Promise.all([
            user.activeCompanionId
                ? ctx.db.get(user.activeCompanionId)
                : ctx.db
                      .query("companions")
                      .withIndex("by_user_state", (q) =>
                          q.eq("userId", user.clerkId).eq("state", "active")
                      )
                      .first(),
            ctx.db
                .query("voiceUsageReservations")
                .withIndex("by_user_month", (q) =>
                    q.eq("userId", user.clerkId).eq("monthKey", monthKey)
                )
                .collect(),
            ctx.db
                .query("voiceSessions")
                .withIndex("by_user_startedAt", (q) => q.eq("userId", user.clerkId))
                .order("desc")
                .take(10),
            ctx.db
                .query("subscriptions")
                .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
                .first(),
        ]);

        let usedSeconds = 0;
        let reservedSeconds = 0;
        let estimatedMonthCostUsd = 0;
        for (const row of monthReservations) {
            if (row.status === "settled") {
                usedSeconds += row.settledSeconds;
                estimatedMonthCostUsd += row.estimatedCostUsd;
            } else if (row.status === "reserved") {
                reservedSeconds += row.reservedSeconds;
            }
        }

        const effectiveSub = subDoc
            ? resolveEffectiveEntitlement(
                  {
                      tier: subDoc.tier,
                      status: subDoc.status as BillingStatus,
                      entitlements: subDoc.entitlements,
                      productId: subDoc.productId,
                      willRenew: subDoc.willRenew,
                      expiresAt: subDoc.expiresAt,
                      gracePeriodExpiresAt: subDoc.gracePeriodExpiresAt,
                  },
                  nowMs
              )
            : null;
        const monthlyLimitSeconds = effectiveSub
            ? effectiveSub.monthlyVoiceLimitSeconds
            : computeMonthlyQuotaLimitSeconds(user.planTier);
        const remainingSeconds = Math.max(0, monthlyLimitSeconds - usedSeconds - reservedSeconds);
        const rawVoiceId = activeCompanion?.voiceProfileId ?? user.companion?.voiceId;
        const activeVoiceProfile = getVoiceProfile(
            rawVoiceId && isValidVoiceProfile(rawVoiceId) ? rawVoiceId : DEFAULT_VOICE_ID
        );

        const killSwitchActive =
            process.env.VOICE_EMERGENCY_KILL_SWITCH === "true" ||
            process.env.PAID_AI_EMERGENCY_KILL_SWITCH === "true";
        const serverConfigured = Boolean(
            process.env.LIVEKIT_URL &&
                process.env.LIVEKIT_API_KEY &&
                process.env.LIVEKIT_API_SECRET
        );

        return {
            killSwitchActive,
            serverConfigured,
            voiceConsent: user.voiceConsent === true,
            companionName: activeCompanion?.name ?? user.companion?.name ?? "Kindred",
            activeVoiceProfile,
            monthKey,
            monthlyLimitSeconds,
            usedSeconds,
            reservedSeconds,
            remainingSeconds,
            estimatedMonthCostUsd: Number(estimatedMonthCostUsd.toFixed(6)),
            recentSessions: recentSessions.map((s) => ({
                _id: s._id,
                mode: s.mode,
                ambientSoundscape: s.ambientSoundscape,
                voiceProfileId: s.voiceProfileId,
                status: s.status,
                settledSeconds: s.settledSeconds,
                estimatedCostUsd: s.estimatedCostUsd,
                startedAt: s.startedAt,
                endedAt: s.endedAt,
            })),
        };
    },
});

export const setVoiceConsent = mutation({
    args: {
        consent: v.boolean(),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        await ctx.db.patch(user._id, { voiceConsent: args.consent });
        return { voiceConsent: args.consent };
    },
});

// Server-only: atomically checks consent, ownership, idempotency, and monthly voice quota.
export const reserveSession = internalMutation({
    args: {
        userId: v.string(),
        conversationId: v.id("conversations"),
        eventId: v.string(),
        voiceProfileId: v.optional(v.string()),
        mode: modeValidator,
        ambientSoundscape: ambientValidator,
        reserveSeconds: v.optional(v.number()),
    },
    handler: async (ctx, args) => {
        if (!isValidEventId(args.eventId)) {
            throw new ConvexError("Invalid voice session request. Please try again.");
        }

        const user = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", args.userId))
            .first();
        if (!user?.adultConfirmed || !user.onboardingComplete || user.deletionPending) {
            throw new ConvexError("Finish setting up your account first.");
        }
        if (user.voiceConsent !== true) {
            throw new ConvexError("Enable voice & microphone consent before starting a voice session.");
        }

        const conversation = await getOwnedConversation(ctx, args.conversationId, args.userId);
        if (!conversation) {
            throw new ConvexError("Conversation not found.");
        }

        // Idempotency: replay of the same eventId returns the existing session without reserving twice.
        const existing = await ctx.db
            .query("voiceSessions")
            .withIndex("by_user_event", (q) =>
                q.eq("userId", args.userId).eq("eventId", args.eventId)
            )
            .first();
        if (existing) {
            return {
                sessionId: existing._id,
                roomName: existing.roomName,
                voiceProfileId: existing.voiceProfileId,
                mode: existing.mode,
                ambientSoundscape: existing.ambientSoundscape,
                reservedSeconds: existing.reservedSeconds,
                companionName: user.companion?.name ?? "Kindred",
                replayed: true,
            };
        }

        const activeCompanion = user.activeCompanionId
            ? await ctx.db.get(user.activeCompanionId)
            : await ctx.db
                  .query("companions")
                  .withIndex("by_user_state", (q) =>
                      q.eq("userId", args.userId).eq("state", "active")
                  )
                  .first();

        const requestedVoiceId =
            args.voiceProfileId ?? activeCompanion?.voiceProfileId ?? user.companion?.voiceId ?? DEFAULT_VOICE_ID;
        if (!isValidVoiceProfile(requestedVoiceId)) {
            throw new ConvexError("Choose a supported synthetic voice profile.");
        }

        if (process.env.PAID_AI_EMERGENCY_KILL_SWITCH === "true") {
            throw new ConvexError(
                "Voice and paid AI features are temporarily paused by an emergency guardrail. Text chat and Get Help remain available."
            );
        }

        const nowMs = Date.now();
        const monthKey = getMonthKey(nowMs);
        const [subDoc, monthReservations, monthLedgerRows] = await Promise.all([
            ctx.db
                .query("subscriptions")
                .withIndex("by_userId", (q) => q.eq("userId", args.userId))
                .first(),
            ctx.db
                .query("voiceUsageReservations")
                .withIndex("by_user_month", (q) =>
                    q.eq("userId", args.userId).eq("monthKey", monthKey)
                )
                .collect(),
            ctx.db
                .query("usageLedger")
                .withIndex("by_user_month", (q) =>
                    q.eq("userId", args.userId).eq("monthKey", monthKey)
                )
                .collect(),
        ]);

        const effectiveSub = subDoc
            ? resolveEffectiveEntitlement(
                  {
                      tier: subDoc.tier,
                      status: subDoc.status as BillingStatus,
                      entitlements: subDoc.entitlements,
                      productId: subDoc.productId,
                      willRenew: subDoc.willRenew,
                      expiresAt: subDoc.expiresAt,
                      gracePeriodExpiresAt: subDoc.gracePeriodExpiresAt,
                  },
                  nowMs
              )
            : null;
        const monthlyLimitSeconds = effectiveSub
            ? effectiveSub.monthlyVoiceLimitSeconds
            : computeMonthlyQuotaLimitSeconds(user.planTier);
        const monthlySpendCapUsd = effectiveSub
            ? effectiveSub.monthlySpendCapUsd
            : MONTHLY_SPEND_CAP_USD[legacyPlanTierToTier(user.planTier)];

        const ledgerEventIds = new Set<string>();
        let committedSpendUsd = 0;
        for (const l of monthLedgerRows) {
            ledgerEventIds.add(l.eventId);
            if (l.status === "settled") committedSpendUsd += l.settledCostUsd;
            else if (l.status === "reserved") committedSpendUsd += l.reservedCostUsd;
        }

        let usedOrReserved = 0;
        for (const r of monthReservations) {
            if (r.status === "settled") {
                usedOrReserved += r.settledSeconds;
                if (!ledgerEventIds.has(r.eventId)) committedSpendUsd += r.estimatedCostUsd;
            } else if (r.status === "reserved") {
                usedOrReserved += r.reservedSeconds;
            }
        }

        if (committedSpendUsd >= monthlySpendCapUsd) {
            throw new ConvexError(
                "You’ve reached your monthly usage guardrail. You can keep chatting in text anytime."
            );
        }

        const remainingSeconds = monthlyLimitSeconds - usedOrReserved;
        if (remainingSeconds <= 0) {
            throw new ConvexError(
                "You’ve reached your monthly voice allowance. You can keep chatting in text anytime."
            );
        }

        const desiredReserve = Math.min(
            MAX_SESSION_RESERVATION_SECONDS,
            Math.max(60, Math.round(args.reserveSeconds ?? DEFAULT_SESSION_RESERVATION_SECONDS))
        );
        const reservedSeconds = Math.min(desiredReserve, remainingSeconds);
        const roomName = buildOpaqueRoomName(args.userId, args.eventId);

        const sessionId = await ctx.db.insert("voiceSessions", {
            userId: args.userId,
            ...(activeCompanion ? { companionId: activeCompanion._id } : {}),
            conversationId: args.conversationId,
            eventId: args.eventId,
            roomName,
            voiceProfileId: requestedVoiceId,
            mode: args.mode,
            ambientSoundscape: args.ambientSoundscape,
            status: "reserved",
            reservedSeconds,
            settledSeconds: 0,
            inworldTtsChars: 0,
            inworldSttSeconds: 0,
            estimatedCostUsd: 0,
            startedAt: nowMs,
            updatedAt: nowMs,
        });

        await ctx.db.insert("voiceUsageReservations", {
            userId: args.userId,
            monthKey,
            sessionId,
            eventId: args.eventId,
            reservedSeconds,
            settledSeconds: 0,
            status: "reserved",
            estimatedCostUsd: 0,
            createdAt: nowMs,
        });

        return {
            sessionId,
            roomName,
            voiceProfileId: requestedVoiceId,
            mode: args.mode,
            ambientSoundscape: args.ambientSoundscape,
            reservedSeconds,
            companionName: activeCompanion?.name ?? user.companion?.name ?? "Kindred",
            replayed: false,
        };
    },
});

// Server-only: releases a reservation immediately if token minting or provider startup fails.
export const releaseReservation = internalMutation({
    args: {
        sessionId: v.id("voiceSessions"),
        reason: v.string(),
    },
    handler: async (ctx, args) => {
        const nowMs = Date.now();
        const session = await ctx.db.get(args.sessionId);
        if (session && session.status === "reserved") {
            await ctx.db.patch(session._id, {
                status: "failed",
                failureReason: args.reason.slice(0, 120),
                endedAt: nowMs,
                updatedAt: nowMs,
            });
        }
        const reservation = await ctx.db
            .query("voiceUsageReservations")
            .withIndex("by_sessionId", (q) => q.eq("sessionId", args.sessionId))
            .first();
        if (reservation && reservation.status === "reserved") {
            await ctx.db.patch(reservation._id, {
                status: "released",
                settledSeconds: 0,
                estimatedCostUsd: 0,
                settledAt: nowMs,
            });
        }
    },
});

export const startSession = action({
    args: {
        conversationId: v.id("conversations"),
        eventId: v.string(),
        voiceProfileId: v.optional(v.string()),
        mode: modeValidator,
        ambientSoundscape: ambientValidator,
        reserveSeconds: v.optional(v.number()),
    },
    handler: async (
        ctx,
        args
    ): Promise<{
        sessionId: Id<"voiceSessions">;
        roomName: string;
        livekitUrl: string;
        token: string;
        expiresAt: number;
        voiceProfileId: string;
        mode: VoiceMode;
        ambientSoundscape: AmbientSoundscape;
        reservedSeconds: number;
        replayed: boolean;
    }> => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) {
            throw new ConvexError("Please sign in first.");
        }
        if (process.env.VOICE_EMERGENCY_KILL_SWITCH === "true") {
            throw new ConvexError("Voice sessions are temporarily paused. Text chat is still available.");
        }

        const livekitUrl = process.env.LIVEKIT_URL?.trim();
        const apiKey = process.env.LIVEKIT_API_KEY?.trim();
        const apiSecret = process.env.LIVEKIT_API_SECRET?.trim();
        if (!livekitUrl || !apiKey || !apiSecret) {
            throw new ConvexError("Voice service is not configured yet. Text chat remains available.");
        }

        const reserved = await ctx.runMutation(internal.voice.reserveSession, {
            userId: identity.subject,
            conversationId: args.conversationId,
            eventId: args.eventId,
            ...(args.voiceProfileId ? { voiceProfileId: args.voiceProfileId } : {}),
            mode: args.mode,
            ambientSoundscape: args.ambientSoundscape,
            ...(args.reserveSeconds !== undefined ? { reserveSeconds: args.reserveSeconds } : {}),
        });

        try {
            const minted = await mintLiveKitAccessToken({
                apiKey,
                apiSecret,
                identity: identity.subject,
                roomName: reserved.roomName,
                jti: args.eventId,
                ttlSeconds: Math.min(DEFAULT_LIVEKIT_TOKEN_TTL_SECONDS, reserved.reservedSeconds + 120),
                metadata: {
                    voiceProfileId: reserved.voiceProfileId,
                    mode: reserved.mode,
                    ambientSoundscape: reserved.ambientSoundscape,
                    companionName: reserved.companionName,
                    provider: "inworld",
                },
            });

            return {
                sessionId: reserved.sessionId,
                roomName: reserved.roomName,
                livekitUrl,
                token: minted.token,
                expiresAt: minted.expiresAt,
                voiceProfileId: reserved.voiceProfileId,
                mode: reserved.mode,
                ambientSoundscape: reserved.ambientSoundscape,
                reservedSeconds: reserved.reservedSeconds,
                replayed: reserved.replayed,
            };
        } catch {
            await ctx.runMutation(internal.voice.releaseReservation, {
                sessionId: reserved.sessionId,
                reason: "token_mint_failed",
            });
            throw new ConvexError("Couldn’t start your voice session. Text chat is still available.");
        }
    },
});

export const recordTranscriptTurn = mutation({
    args: {
        sessionId: v.id("voiceSessions"),
        requestId: v.string(),
        userTranscript: v.string(),
        assistantReply: v.string(),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        if (!isValidEventId(args.requestId)) {
            throw new ConvexError("Invalid transcript request.");
        }

        const session = await ctx.db.get(args.sessionId);
        if (!session || session.userId !== user.clerkId) {
            throw new ConvexError("Voice session not found.");
        }

        const conversation = await getOwnedConversation(ctx, session.conversationId, user.clerkId);
        if (!conversation) {
            throw new ConvexError("Conversation not found.");
        }

        // Idempotent check so caption retries never duplicate turns in chat history.
        const existing = await ctx.db
            .query("messages")
            .withIndex("by_conversation_request", (q) =>
                q.eq("conversationId", session.conversationId).eq("requestId", args.requestId)
            )
            .unique();
        if (existing) {
            return {
                safetyTriggered: existing.metadata?.safety === true,
                reply: existing.content,
                saved: true,
            };
        }

        const check = inspectVoiceTranscript(args.userTranscript);
        const now = Date.now();

        if (check.flagged) {
            // Record ONLY category flags; never save raw crisis speech.
            const incoming = check.categories.filter(isSafetyCategory);
            const merged = [...(conversation.safetyFlags ?? [])];
            for (const cat of incoming) {
                if (!merged.includes(cat)) merged.push(cat);
            }
            await ctx.db.patch(conversation._id, {
                safetyFlags: merged,
                updatedAt: now,
            });
            await ctx.db.insert("messages", {
                conversationId: session.conversationId,
                userId: user.clerkId,
                role: "user",
                content: check.safeUserPlaceholder,
                timestamp: now,
            });
            await ctx.db.insert("messages", {
                conversationId: session.conversationId,
                userId: user.clerkId,
                role: "assistant",
                content: check.safeReply,
                timestamp: now + 1,
                requestId: args.requestId,
                metadata: { safety: true },
            });
            // Interrupt active voice session immediately on crisis detection.
            await ctx.db.patch(session._id, {
                status: "interrupted",
                updatedAt: now,
            });
            return {
                safetyTriggered: true,
                reply: check.safeReply,
                saved: true,
            };
        }

        const cleanUser = check.content.slice(0, 2000);
        const cleanAssistant = args.assistantReply.trim().slice(0, 4000);
        if (!cleanUser || !cleanAssistant) {
            throw new ConvexError("Transcript turn cannot be empty.");
        }

        await ctx.db.insert("messages", {
            conversationId: session.conversationId,
            userId: user.clerkId,
            role: "user",
            content: cleanUser,
            timestamp: now,
        });
        await ctx.db.insert("messages", {
            conversationId: session.conversationId,
            userId: user.clerkId,
            role: "assistant",
            content: cleanAssistant,
            timestamp: now + 1,
            requestId: args.requestId,
        });
        await ctx.db.patch(conversation._id, { updatedAt: now + 1 });
        if (session.status === "reserved") {
            await ctx.db.patch(session._id, { status: "active", updatedAt: now });
        }

        return {
            safetyTriggered: false,
            reply: cleanAssistant,
            saved: true,
        };
    },
});

export const settleSession = mutation({
    args: {
        sessionId: v.id("voiceSessions"),
        status: v.union(
            v.literal("completed"),
            v.literal("interrupted"),
            v.literal("failed"),
            v.literal("cancelled")
        ),
        settledSeconds: v.number(),
        inworldTtsChars: v.optional(v.number()),
        inworldSttSeconds: v.optional(v.number()),
        failureReason: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const session = await ctx.db.get(args.sessionId);
        if (!session || session.userId !== user.clerkId) {
            throw new ConvexError("Voice session not found.");
        }

        // Idempotent settlement: already finalized sessions return existing settled state.
        if (
            session.status === "completed" ||
            session.status === "failed" ||
            session.status === "cancelled"
        ) {
            return {
                sessionId: session._id,
                status: session.status,
                settledSeconds: session.settledSeconds,
                estimatedCostUsd: session.estimatedCostUsd,
                alreadySettled: true,
            };
        }

        if (!Number.isFinite(args.settledSeconds) || args.settledSeconds < 0) {
            throw new ConvexError("Invalid voice usage duration.");
        }

        const boundedSeconds = Math.min(
            Math.max(0, Math.round(args.settledSeconds)),
            MAX_SESSION_RESERVATION_SECONDS * 2
        );
        const ttsChars = Math.max(0, Math.round(args.inworldTtsChars ?? 0));
        const sttSeconds = Math.max(0, Math.round(args.inworldSttSeconds ?? 0));
        const estimatedCostUsd = estimateVoiceSessionCostUsd({
            activeSeconds: boundedSeconds,
            inworldTtsChars: ttsChars,
            inworldSttSeconds: sttSeconds,
        });
        const nowMs = Date.now();

        await ctx.db.patch(session._id, {
            status: args.status,
            settledSeconds: boundedSeconds,
            inworldTtsChars: ttsChars,
            inworldSttSeconds: sttSeconds,
            estimatedCostUsd,
            ...(args.failureReason ? { failureReason: args.failureReason.slice(0, 120) } : {}),
            endedAt: nowMs,
            updatedAt: nowMs,
        });

        const reservation = await ctx.db
            .query("voiceUsageReservations")
            .withIndex("by_sessionId", (q) => q.eq("sessionId", session._id))
            .first();
        if (reservation && reservation.status === "reserved") {
            const releaseAll =
                (args.status === "failed" || args.status === "cancelled") && boundedSeconds === 0;
            await ctx.db.patch(reservation._id, {
                status: releaseAll ? "released" : "settled",
                settledSeconds: releaseAll ? 0 : boundedSeconds,
                estimatedCostUsd: releaseAll ? 0 : estimatedCostUsd,
                settledAt: nowMs,
            });
        }

        return {
            sessionId: session._id,
            status: args.status,
            settledSeconds: boundedSeconds,
            estimatedCostUsd,
            alreadySettled: false,
        };
    },
});
