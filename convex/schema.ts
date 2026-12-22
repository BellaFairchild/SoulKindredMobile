import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
    journalHighlightsValidator,
    lunchboxDropContentValidator,
    messageMetadataValidator,
    notificationPrefsValidator,
    traitSlidersValidator,
    vaultItemPayloadValidator,
} from "./lib/validators";

export default defineSchema({
    // Users: Syncs with Clerk
    users: defineTable({
        clerkId: v.string(), // Unique index
        email: v.optional(v.string()), // Older Clerk-owned profiles may not have an email claim.
        name: v.optional(v.string()),
        createdAt: v.number(),

        // Profile & Onboarding
        ageRange: v.optional(v.string()), // legacy rows only
        adultConfirmed: v.optional(v.boolean()),
        deletionPending: v.optional(v.boolean()),
        language: v.optional(v.string()),
        onboardingComplete: v.optional(v.boolean()),
        memoryConsent: v.optional(v.boolean()),
        memoryPaused: v.optional(v.boolean()),
        voiceConsent: v.optional(v.boolean()),
        activeCompanionId: v.optional(v.id("companions")),

        // Companion Config (mirrored from active companion for compatibility)
        companion: v.optional(v.object({
            voiceId: v.optional(v.string()), // Inworld voice profile ID
            name: v.optional(v.string()),
            appearancePresetId: v.optional(v.string()),
            personaPreset: v.optional(v.string()),
            traitSliders: v.optional(traitSlidersValidator),
        })),

        // Preferences
        preferences: v.optional(v.object({
            theme: v.string(), // "day" | "night" | "dark" | "light" | "system"
            soundEnabled: v.boolean(),
            notificationPrefs: v.optional(notificationPrefsValidator),
        })),

        // Monetization
        planTier: v.optional(v.string()), // "free" | "soul_plus"
    }).index("by_clerkId", ["clerkId"]),

    // Moods: Daily emotional logs
    moods: defineTable({
        userId: v.string(), // clerkId
        emotion: v.string(), // e.g. "Joy", "Anxious"
        intensity: v.number(), // 1-10
        note: v.optional(v.string()),
        sceneId: v.optional(v.string()), // Context of where it was logged
        timestamp: v.number(),
        checkinEventId: v.optional(v.string()),
    })
        .index("by_userId", ["userId"])
        .index("by_userId_timestamp", ["userId", "timestamp"])
        .index("by_user_checkin_event", ["userId", "checkinEventId"]),

    // Journals: Written or spoken entries
    journals: defineTable({
        userId: v.string(), // clerkId
        text: v.string(),
        audioFileId: v.optional(v.string()), // Reference to file storage
        tags: v.optional(v.array(v.string())),
        highlights: v.optional(journalHighlightsValidator),
        timestamp: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_userId_timestamp", ["userId", "timestamp"]),

    // Affirmations: Daily tracking
    affirmations: defineTable({
        userId: v.string(), // clerkId (if saving specific ones)
        text: v.string(),
        date: v.string(), // YYYY-MM-DD
        saved: v.boolean(),
    }).index("by_userId", ["userId"]),

    // Conversations: Tracks distinct chat sessions
    // Renamed 'sessions' in blueprint, mapping to 'conversations' for consistency with existing code
    conversations: defineTable({
        userId: v.string(), // clerkId
        startedAt: v.number(),
        updatedAt: v.optional(v.number()),
        title: v.optional(v.string()),
        safetyFlags: v.optional(v.array(v.string())),
    })
        .index("by_userId", ["userId"])
        .index("by_userId_updatedAt", ["userId", "updatedAt"]),

    // Messages: Individual chat bubbles
    messages: defineTable({
        conversationId: v.id("conversations"),
        userId: v.string(), // clerkId (or 'system'/'assistant')
        role: v.union(v.literal("user"), v.literal("assistant")),
        content: v.string(),
        timestamp: v.number(),
        metadata: v.optional(messageMetadataValidator),
        requestId: v.optional(v.string()),
    }).index("by_conversationId", ["conversationId"])
        .index("by_conversation_request", ["conversationId", "requestId"]),

    // Memories: The "Brain" - user-owned autobiographical facts & embeddings
    memories: defineTable({
        userId: v.string(), // clerkId
        companionId: v.optional(v.id("companions")),
        scope: v.optional(v.union(v.literal("private"), v.literal("shared"))),
        type: v.string(), // legacy compatibility: "fact" | "chat_context" | "journal_insight"
        category: v.optional(
            v.union(
                v.literal("identity_preferences"),
                v.literal("life_goals"),
                v.literal("conversation"),
                v.literal("wellness")
            )
        ),
        content: v.string(), // Text content
        normalizedKey: v.optional(v.string()),
        confidence: v.optional(v.number()),
        sensitivity: v.optional(v.union(v.literal("standard"), v.literal("sensitive"))),
        pinned: v.optional(v.boolean()),
        status: v.optional(
            v.union(v.literal("active"), v.literal("superseded"), v.literal("forgotten"))
        ),
        embedding: v.optional(v.array(v.number())), // Vector for semantic search
        source: v.optional(v.string()),
        sourceMessageId: v.optional(v.id("messages")),
        followUpDate: v.optional(v.string()), // YYYY-MM-DD temporal follow-up cue
        expiresAt: v.optional(v.number()),
        supersededBy: v.optional(v.id("memories")),
        lastConfirmedAt: v.optional(v.number()),
        updatedAt: v.optional(v.number()),
        timestamp: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_user_companion", ["userId", "companionId"])
        .index("by_user_key", ["userId", "normalizedKey"])
        .vectorIndex("by_embedding", {
            vectorField: "embedding",
            dimensions: 1536,
            // Lets memory search be limited to one person's memories.
            filterFields: ["userId"],
        }),

    // Lunchbox Drops: Daily gamification
    lunchbox_drops: defineTable({
        date: v.string(), // YYYY-MM-DD (Global or User Local?)
        content: lunchboxDropContentValidator,
    }).index("by_date", ["date"]),

    // Rewards: User inventory/unlocks from Lunchbox
    rewards: defineTable({
        userId: v.string(),
        itemType: v.string(), // "meme" | "cosmetic" | "capsule"
        payloadRef: v.string(), // ID or URL
        openedAt: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_userId_openedAt", ["userId", "openedAt"]),

    // Vault Items: Saved content
    vault_items: defineTable({
        userId: v.string(),
        type: v.string(), // "meme" | "capsule"
        payload: vaultItemPayloadValidator,
        savedAt: v.number(),
    }).index("by_userId", ["userId"]),

    // Subscriptions: Server-owned RevenueCat entitlement mirror
    subscriptions: defineTable({
        userId: v.string(), // clerkId
        status: v.string(), // "none" | "trialing" | "active" | "grace_period" | "billing_issue" | "cancelled" | "expired" | "refunded"
        entitlements: v.array(v.string()), // e.g. ["soul_plus"]
        tier: v.optional(v.union(v.literal("free"), v.literal("plus"), v.literal("circle"))),
        billingCycle: v.optional(v.union(v.literal("none"), v.literal("monthly"), v.literal("annual"))),
        productId: v.optional(v.string()),
        store: v.optional(
            v.union(
                v.literal("app_store"),
                v.literal("play_store"),
                v.literal("stripe"),
                v.literal("promotional"),
                v.literal("unknown")
            )
        ),
        environment: v.optional(v.union(v.literal("sandbox"), v.literal("production"))),
        willRenew: v.optional(v.boolean()),
        expiresAt: v.optional(v.number()),
        gracePeriodExpiresAt: v.optional(v.number()),
        originalTransactionId: v.optional(v.string()),
        lastEventId: v.optional(v.string()),
        lastEventAt: v.optional(v.number()),
        lastEventType: v.optional(v.string()),
        revenueCatAppUserId: v.optional(v.string()),
        updatedAt: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_originalTransactionId", ["originalTransactionId"]),

    // Billing Webhook Events: Server-only deduplication and audit log for RevenueCat webhooks
    billingWebhookEvents: defineTable({
        eventId: v.string(),
        userId: v.string(), // clerkId (or "unmapped")
        eventType: v.string(),
        environment: v.union(v.literal("sandbox"), v.literal("production")),
        eventTimestampMs: v.number(),
        processedAt: v.number(),
        outcome: v.union(
            v.literal("applied"),
            v.literal("ignored_stale"),
            v.literal("ignored_unmapped"),
            v.literal("transferred")
        ),
        summary: v.string(),
    })
        .index("by_eventId", ["eventId"])
        .index("by_userId", ["userId"]),

    // Usage Ledger: Unified atomic monthly spend-cap reservations & settlements across paid AI operations
    usageLedger: defineTable({
        userId: v.string(), // clerkId
        monthKey: v.string(), // YYYY-MM
        operationType: v.union(
            v.literal("voice_session"),
            v.literal("chat_completion"),
            v.literal("memory_embedding"),
            v.literal("avatar_generation")
        ),
        eventId: v.string(), // idempotency key
        status: v.union(v.literal("reserved"), v.literal("settled"), v.literal("released")),
        reservedUnits: v.number(),
        settledUnits: v.number(),
        reservedCostUsd: v.number(),
        settledCostUsd: v.number(),
        createdAt: v.number(),
        settledAt: v.optional(v.number()),
    })
        .index("by_userId", ["userId"])
        .index("by_user_month", ["userId", "monthKey"])
        .index("by_user_event", ["userId", "eventId"]),

    // Rate limits: how many times each person has used a guarded action in the current window.
    rate_limits: defineTable({
        userId: v.string(), // clerkId
        key: v.string(), // e.g. "chat:minute"
        windowStart: v.number(),
        count: v.number(),
    }).index("by_user_key", ["userId", "key"]),

    // Daily Check-ins: one unique local check-in day per account (server-owned).
    dailyCheckins: defineTable({
        userId: v.string(), // clerkId
        localDate: v.string(), // YYYY-MM-DD in user's IANA timezone
        timeZone: v.string(), // validated IANA timezone
        utcTimestamp: v.number(), // effective UTC timestamp of check-in
        recordedAt: v.number(), // server write timestamp
        eventId: v.string(), // idempotency key
        source: v.union(v.literal("online"), v.literal("offline_sync")),
        ruleVersion: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_user_date", ["userId", "localDate"])
        .index("by_user_event", ["userId", "eventId"]),

    // User Progress: server-computed Days Together, optional streak, and Rest Mode state.
    userProgress: defineTable({
        userId: v.string(), // clerkId
        timeZone: v.string(),
        lifetimeDays: v.number(),
        currentStreak: v.number(),
        bestStreak: v.number(),
        lastCheckinDate: v.optional(v.string()),
        lastCheckinUtc: v.optional(v.number()),
        lastCheckinTimeZone: v.optional(v.string()),
        restModeActive: v.boolean(),
        restPeriods: v.array(
            v.object({
                startLocalDate: v.string(),
                endLocalDate: v.optional(v.string()),
            })
        ),
        showStreak: v.boolean(),
        gamificationEnabled: v.boolean(),
        weeklyGoal: v.number(),
        updatedAt: v.number(),
    }).index("by_userId", ["userId"]),

    // User Milestones: permanent lifetime-day unlocks granted once per account.
    userMilestones: defineTable({
        userId: v.string(), // clerkId
        milestoneId: v.string(),
        daysRequired: v.number(),
        title: v.string(),
        unlockLabel: v.string(),
        ruleVersion: v.number(),
        unlockedAt: v.number(),
        triggerLocalDate: v.string(),
    })
        .index("by_userId", ["userId"])
        .index("by_user_milestone", ["userId", "milestoneId"]),

    // Companions: prepared for multiple companions (Kindred Circle), shipping 1 active companion first.
    companions: defineTable({
        userId: v.string(), // clerkId
        name: v.string(),
        appearancePresetId: v.string(),
        voiceProfileId: v.string(),
        personaPreset: v.string(),
        presetVersion: v.number(),
        memoryConsent: v.boolean(),
        state: v.union(v.literal("active"), v.literal("archived")),
        createdAt: v.number(),
        updatedAt: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_user_state", ["userId", "state"]),

    // Creator Drafts: lets users step back or leave the 4-step Creator and resume without losing choices.
    companionDrafts: defineTable({
        userId: v.string(), // clerkId
        step: v.number(), // 1..4
        appearancePresetId: v.string(),
        voiceProfileId: v.string(),
        personaPreset: v.string(),
        name: v.string(),
        userName: v.string(),
        memoryConsent: v.optional(v.boolean()),
        updatedAt: v.number(),
    }).index("by_userId", ["userId"]),

    // Memory Tombstones: prevents forgotten memories from being re-extracted from older sources.
    memoryTombstones: defineTable({
        userId: v.string(), // clerkId
        normalizedKey: v.string(),
        sourceMessageId: v.optional(v.id("messages")),
        forgottenAt: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_user_key", ["userId", "normalizedKey"]),

    // Memory Summaries: derived session summaries cleared immediately on Erase All or account deletion.
    memorySummaries: defineTable({
        userId: v.string(), // clerkId
        companionId: v.optional(v.id("companions")),
        summary: v.string(),
        createdAt: v.number(),
        updatedAt: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_user_companion", ["userId", "companionId"]),

    // Voice Sessions: LiveKit + Inworld real-time voice sessions with per-session cost telemetry.
    voiceSessions: defineTable({
        userId: v.string(), // clerkId
        companionId: v.optional(v.id("companions")),
        conversationId: v.id("conversations"),
        eventId: v.string(), // idempotency key
        roomName: v.string(),
        voiceProfileId: v.string(),
        mode: v.union(v.literal("push_to_talk"), v.literal("walk_with_me")),
        ambientSoundscape: v.union(
            v.literal("none"),
            v.literal("cabin_hearth"),
            v.literal("gentle_rain"),
            v.literal("beach_waves")
        ),
        status: v.union(
            v.literal("reserved"),
            v.literal("active"),
            v.literal("completed"),
            v.literal("interrupted"),
            v.literal("failed"),
            v.literal("cancelled")
        ),
        reservedSeconds: v.number(),
        settledSeconds: v.number(),
        inworldTtsChars: v.number(),
        inworldSttSeconds: v.number(),
        estimatedCostUsd: v.number(),
        failureReason: v.optional(v.string()),
        startedAt: v.number(),
        endedAt: v.optional(v.number()),
        updatedAt: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_user_event", ["userId", "eventId"])
        .index("by_user_startedAt", ["userId", "startedAt"]),

    // Voice Usage Reservations: atomic quota reservation separated from settled costs.
    voiceUsageReservations: defineTable({
        userId: v.string(), // clerkId
        monthKey: v.string(), // YYYY-MM
        sessionId: v.id("voiceSessions"),
        eventId: v.string(),
        reservedSeconds: v.number(),
        settledSeconds: v.number(),
        status: v.union(v.literal("reserved"), v.literal("settled"), v.literal("released")),
        estimatedCostUsd: v.number(),
        createdAt: v.number(),
        settledAt: v.optional(v.number()),
    })
        .index("by_userId", ["userId"])
        .index("by_user_month", ["userId", "monthKey"])
        .index("by_sessionId", ["sessionId"]),

    // Sparks Ledger: append-only atomic earn/spend events (earned-only, 40/day routine cap, never negative).
    sparksLedger: defineTable({
        userId: v.string(), // clerkId
        eventId: v.string(), // idempotency key
        direction: v.union(v.literal("earn"), v.literal("spend")),
        activityType: v.union(
            v.literal("daily_checkin"),
            v.literal("mindful_moment"),
            v.literal("reflect_release"),
            v.literal("journey_together"),
            v.literal("gratitude"),
            v.literal("quiet_together"),
            v.literal("discover_destination"),
            v.literal("milestone_grant"),
            v.literal("boutique_redemption")
        ),
        amount: v.number(), // positive integer magnitude
        signedDelta: v.number(), // +amount for earn, -amount for spend
        localDate: v.string(), // YYYY-MM-DD
        balanceAfter: v.number(),
        reason: v.string(),
        referenceId: v.optional(v.string()),
        ruleVersion: v.number(),
        createdAt: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_user_event", ["userId", "eventId"])
        .index("by_user_date", ["userId", "localDate"]),

    // Sparks Wallets: server-computed atomic balance (never negative, no cash conversion).
    sparksWallets: defineTable({
        userId: v.string(), // clerkId
        balance: v.number(),
        lifetimeEarned: v.number(),
        lifetimeSpent: v.number(),
        updatedAt: v.number(),
    }).index("by_userId", ["userId"]),

    // Journey Passport: visited living sanctuaries & one-time discovery stamps.
    journeyPassport: defineTable({
        userId: v.string(), // clerkId
        destinationId: v.union(
            v.literal("companion_cabin"),
            v.literal("reflection_lake"),
            v.literal("worry_fire"),
            v.literal("serenity_garden"),
            v.literal("resting_room")
        ),
        visitCount: v.number(),
        firstVisitedAt: v.number(),
        lastVisitedAt: v.number(),
        discoveryBonusAwarded: v.boolean(),
    })
        .index("by_userId", ["userId"])
        .index("by_user_destination", ["userId", "destinationId"]),

    // User Keepsakes: permanent symbolic keepsakes earned through Calm Journeys & Quiet Together.
    userKeepsakes: defineTable({
        userId: v.string(), // clerkId
        keepsakeId: v.union(
            v.literal("smooth_lake_pebble"),
            v.literal("warm_ember_ash"),
            v.literal("pressed_fern_leaf"),
            v.literal("soft_starlight_bell")
        ),
        destinationId: v.string(),
        title: v.string(),
        description: v.string(),
        earnedAt: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_user_keepsake", ["userId", "keepsakeId"]),

    // Boutique Inventory: earned-only Sparks cosmetic unlocks (zero loot boxes).
    boutiqueInventory: defineTable({
        userId: v.string(), // clerkId
        itemId: v.string(),
        category: v.union(
            v.literal("room_decor"),
            v.literal("companion_style"),
            v.literal("sanctuary_ambient")
        ),
        sparksPaid: v.number(),
        equipped: v.boolean(),
        acquiredAt: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_user_item", ["userId", "itemId"]),

    // Co-Presence Sessions: Quiet Together / Focus Co-Presence timer sessions.
    coPresenceSessions: defineTable({
        userId: v.string(), // clerkId
        eventId: v.string(), // idempotency key
        destinationId: v.union(
            v.literal("companion_cabin"),
            v.literal("reflection_lake"),
            v.literal("worry_fire"),
            v.literal("serenity_garden"),
            v.literal("resting_room")
        ),
        plannedMinutes: v.number(),
        completedSeconds: v.number(),
        lowPowerMode: v.boolean(),
        status: v.union(v.literal("active"), v.literal("completed"), v.literal("ended_early")),
        startedAt: v.number(),
        endedAt: v.optional(v.number()),
    })
        .index("by_userId", ["userId"])
        .index("by_user_event", ["userId", "eventId"]),
});
