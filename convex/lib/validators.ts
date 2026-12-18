import { v } from "convex/values";

/**
 * Shared strict Convex validators (Mission M03).
 * Replaces loose v.any() blobs with explicit, additive, deterministic shapes
 * across schema tables and public/internal mutation contracts.
 */

export const companionVisualStateValidator = v.union(
    v.literal("greet"),
    v.literal("idle"),
    v.literal("listen"),
    v.literal("speak"),
    v.literal("sit"),
    v.literal("rest"),
    v.literal("release_worry"),
    v.literal("toss_pebble")
);

export const traitSlidersValidator = v.object({
    warmth: v.optional(v.number()),
    playfulness: v.optional(v.number()),
    directness: v.optional(v.number()),
    calmness: v.optional(v.number()),
    curiosity: v.optional(v.number()),
});

export const notificationPrefsValidator = v.object({
    enabled: v.optional(v.boolean()),
    dailyCheckin: v.optional(v.boolean()),
    eveningUnwind: v.optional(v.boolean()),
    quietHoursStart: v.optional(v.string()), // HH:MM (24h)
    quietHoursEnd: v.optional(v.string()), // HH:MM (24h)
});

export const journalHighlightsValidator = v.object({
    gratitude: v.optional(v.array(v.string())),
    themes: v.optional(v.array(v.string())),
    summary: v.optional(v.string()),
});

export const messageMetadataValidator = v.object({
    safety: v.optional(v.boolean()),
    voiceSessionId: v.optional(v.id("voiceSessions")),
    visualState: v.optional(companionVisualStateValidator),
});

export const lunchboxDropContentValidator = v.object({
    items: v.array(
        v.object({
            id: v.string(),
            kind: v.union(v.literal("quote"), v.literal("affirmation"), v.literal("meme")),
            title: v.optional(v.string()),
            body: v.string(),
            author: v.optional(v.string()),
        })
    ),
});

export const vaultItemPayloadValidator = v.object({
    title: v.optional(v.string()),
    body: v.optional(v.string()),
    assetRef: v.optional(v.string()),
    sourceId: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
});

const HH_MM_24H = /^([01]\d|2[0-3]):[0-5]\d$/;

export function areValidTraitSliders(
    sliders?: {
        warmth?: number;
        playfulness?: number;
        directness?: number;
        calmness?: number;
        curiosity?: number;
    }
): boolean {
    if (!sliders) return true;
    for (const val of Object.values(sliders)) {
        if (val === undefined) continue;
        if (typeof val !== "number" || !Number.isFinite(val) || val < 0 || val > 100) {
            return false;
        }
    }
    return true;
}

export function areValidNotificationPrefs(
    prefs?: {
        enabled?: boolean;
        dailyCheckin?: boolean;
        eveningUnwind?: boolean;
        quietHoursStart?: string;
        quietHoursEnd?: string;
    }
): boolean {
    if (!prefs) return true;
    if (prefs.quietHoursStart !== undefined && !HH_MM_24H.test(prefs.quietHoursStart)) {
        return false;
    }
    if (prefs.quietHoursEnd !== undefined && !HH_MM_24H.test(prefs.quietHoursEnd)) {
        return false;
    }
    return true;
}
