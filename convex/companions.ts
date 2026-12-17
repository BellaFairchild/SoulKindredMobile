import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireBetaUser, requireUser } from "./lib/auth";
import {
    COMPANION_PRESET_VERSION,
    DEFAULT_APPEARANCE_ID,
    DEFAULT_COMPANION_NAME,
    DEFAULT_PERSONALITY_ID,
    DEFAULT_VOICE_ID,
    isValidAppearancePreset,
    isValidPersonality,
    isValidVoiceProfile,
    MAX_COMPANION_NAME_CHARS,
    normalizeLegacyPersonality,
} from "./lib/companionCatalog";

function cleanName(raw: string, fieldLabel: string): string {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > MAX_COMPANION_NAME_CHARS) {
        throw new ConvexError(`Enter a valid ${fieldLabel} (1–${MAX_COMPANION_NAME_CHARS} characters).`);
    }
    return trimmed;
}

export const getActive = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return null;
        const user = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .first();
        if (!user || user.deletionPending) return null;

        if (user.activeCompanionId) {
            const active = await ctx.db.get(user.activeCompanionId);
            if (active && active.userId === user.clerkId && active.state === "active") {
                return active;
            }
        }

        const firstActive = await ctx.db
            .query("companions")
            .withIndex("by_user_state", (q) => q.eq("userId", user.clerkId).eq("state", "active"))
            .first();
        if (firstActive) return firstActive;

        // Backwards-compatible fallback view for accounts onboarded prior to Phase 2.
        if (user.onboardingComplete) {
            return {
                _id: null,
                userId: user.clerkId,
                name: user.companion?.name || DEFAULT_COMPANION_NAME,
                appearancePresetId: user.companion?.appearancePresetId || DEFAULT_APPEARANCE_ID,
                voiceProfileId:
                    user.companion?.voiceId && isValidVoiceProfile(user.companion.voiceId)
                        ? user.companion.voiceId
                        : DEFAULT_VOICE_ID,
                personaPreset: normalizeLegacyPersonality(user.companion?.personaPreset),
                presetVersion: COMPANION_PRESET_VERSION,
                memoryConsent: user.memoryConsent === true,
                state: "active" as const,
                createdAt: user.createdAt,
                updatedAt: user.createdAt,
            };
        }

        return null;
    },
});

export const getDraft = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return null;
        const user = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .first();
        if (!user || user.deletionPending) return null;
        return await ctx.db
            .query("companionDrafts")
            .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
            .first();
    },
});

export const saveDraft = mutation({
    args: {
        step: v.number(),
        appearancePresetId: v.string(),
        voiceProfileId: v.string(),
        personaPreset: v.string(),
        name: v.string(),
        userName: v.string(),
        memoryConsent: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const user = await requireUser(ctx);
        if (!user.adultConfirmed) {
            throw new ConvexError("Complete the age check first.");
        }
        if (!Number.isInteger(args.step) || args.step < 1 || args.step > 4) {
            throw new ConvexError("Invalid Creator step.");
        }
        if (
            !isValidAppearancePreset(args.appearancePresetId) ||
            !isValidVoiceProfile(args.voiceProfileId) ||
            !isValidPersonality(args.personaPreset)
        ) {
            throw new ConvexError("Check your companion selections.");
        }
        if (
            args.name.trim().length > MAX_COMPANION_NAME_CHARS ||
            args.userName.trim().length > MAX_COMPANION_NAME_CHARS
        ) {
            throw new ConvexError(`Names must be ${MAX_COMPANION_NAME_CHARS} characters or fewer.`);
        }

        const now = Date.now();
        const existing = await ctx.db
            .query("companionDrafts")
            .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
            .first();

        const doc = {
            userId: user.clerkId,
            step: args.step,
            appearancePresetId: args.appearancePresetId,
            voiceProfileId: args.voiceProfileId,
            personaPreset: args.personaPreset,
            name: args.name.trim(),
            userName: args.userName.trim(),
            ...(args.memoryConsent !== undefined ? { memoryConsent: args.memoryConsent } : {}),
            updatedAt: now,
        };

        if (existing) {
            await ctx.db.patch(existing._id, doc);
            return existing._id;
        }
        return await ctx.db.insert("companionDrafts", doc);
    },
});

export const completeCreator = mutation({
    args: {
        userName: v.optional(v.string()),
        name: v.string(),
        appearancePresetId: v.string(),
        voiceProfileId: v.string(),
        personaPreset: v.string(),
        // Explicit opt-in choice; never silently enabled.
        memoryConsent: v.boolean(),
    },
    handler: async (ctx, args) => {
        const user = await requireUser(ctx);
        if (!user.adultConfirmed) {
            throw new ConvexError("Complete the age check first.");
        }

        const companionName = cleanName(args.name, "companion name");
        const resolvedUserName =
            args.userName !== undefined ? cleanName(args.userName, "first name") : user.name;

        if (!resolvedUserName) {
            throw new ConvexError("Enter your first name to continue.");
        }
        if (
            !isValidAppearancePreset(args.appearancePresetId) ||
            !isValidVoiceProfile(args.voiceProfileId) ||
            !isValidPersonality(args.personaPreset)
        ) {
            throw new ConvexError("Check your companion look, voice, and personality choices.");
        }

        const now = Date.now();
        let companionId = user.activeCompanionId;
        const existingActive = companionId
            ? await ctx.db.get(companionId)
            : await ctx.db
                  .query("companions")
                  .withIndex("by_user_state", (q) => q.eq("userId", user.clerkId).eq("state", "active"))
                  .first();

        if (existingActive && existingActive.userId === user.clerkId && existingActive.state === "active") {
            // Preserve the same companion ID so conversation history and memories stay attached.
            companionId = existingActive._id;
            await ctx.db.patch(existingActive._id, {
                name: companionName,
                appearancePresetId: args.appearancePresetId,
                voiceProfileId: args.voiceProfileId,
                personaPreset: args.personaPreset,
                presetVersion: COMPANION_PRESET_VERSION,
                memoryConsent: args.memoryConsent,
                updatedAt: now,
            });
        } else {
            companionId = await ctx.db.insert("companions", {
                userId: user.clerkId,
                name: companionName,
                appearancePresetId: args.appearancePresetId,
                voiceProfileId: args.voiceProfileId,
                personaPreset: args.personaPreset,
                presetVersion: COMPANION_PRESET_VERSION,
                memoryConsent: args.memoryConsent,
                state: "active",
                createdAt: now,
                updatedAt: now,
            });
        }

        await ctx.db.patch(user._id, {
            name: resolvedUserName,
            ageRange: undefined,
            onboardingComplete: true,
            memoryConsent: args.memoryConsent,
            activeCompanionId: companionId,
            companion: {
                ...user.companion,
                name: companionName,
                appearancePresetId: args.appearancePresetId,
                voiceId: args.voiceProfileId,
                personaPreset: args.personaPreset,
            },
        });

        const draft = await ctx.db
            .query("companionDrafts")
            .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
            .first();
        if (draft) {
            await ctx.db.delete(draft._id);
        }

        return await ctx.db.get(companionId);
    },
});

export const updateActive = mutation({
    args: {
        name: v.optional(v.string()),
        appearancePresetId: v.optional(v.string()),
        voiceProfileId: v.optional(v.string()),
        personaPreset: v.optional(v.string()),
        memoryConsent: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);

        const nextName = args.name !== undefined ? cleanName(args.name, "companion name") : undefined;
        if (args.appearancePresetId !== undefined && !isValidAppearancePreset(args.appearancePresetId)) {
            throw new ConvexError("Choose a supported look preset.");
        }
        if (args.voiceProfileId !== undefined && !isValidVoiceProfile(args.voiceProfileId)) {
            throw new ConvexError("Choose a supported voice profile.");
        }
        if (args.personaPreset !== undefined && !isValidPersonality(args.personaPreset)) {
            throw new ConvexError("Choose a supported personality preset.");
        }

        const now = Date.now();
        let active = user.activeCompanionId ? await ctx.db.get(user.activeCompanionId) : null;
        if (!active || active.userId !== user.clerkId || active.state !== "active") {
            active = await ctx.db
                .query("companions")
                .withIndex("by_user_state", (q) => q.eq("userId", user.clerkId).eq("state", "active"))
                .first();
        }

        const merged = {
            name: nextName ?? active?.name ?? user.companion?.name ?? DEFAULT_COMPANION_NAME,
            appearancePresetId:
                args.appearancePresetId ??
                active?.appearancePresetId ??
                user.companion?.appearancePresetId ??
                DEFAULT_APPEARANCE_ID,
            voiceProfileId:
                args.voiceProfileId ??
                active?.voiceProfileId ??
                (user.companion?.voiceId && isValidVoiceProfile(user.companion.voiceId)
                    ? user.companion.voiceId
                    : DEFAULT_VOICE_ID),
            personaPreset:
                args.personaPreset ??
                active?.personaPreset ??
                normalizeLegacyPersonality(user.companion?.personaPreset ?? DEFAULT_PERSONALITY_ID),
            memoryConsent: args.memoryConsent ?? active?.memoryConsent ?? user.memoryConsent ?? false,
        };

        let companionId = active?._id;
        if (active) {
            await ctx.db.patch(active._id, {
                ...merged,
                presetVersion: COMPANION_PRESET_VERSION,
                updatedAt: now,
            });
        } else {
            companionId = await ctx.db.insert("companions", {
                userId: user.clerkId,
                ...merged,
                presetVersion: COMPANION_PRESET_VERSION,
                state: "active",
                createdAt: now,
                updatedAt: now,
            });
        }

        await ctx.db.patch(user._id, {
            activeCompanionId: companionId,
            memoryConsent: merged.memoryConsent,
            companion: {
                ...user.companion,
                name: merged.name,
                appearancePresetId: merged.appearancePresetId,
                voiceId: merged.voiceProfileId,
                personaPreset: merged.personaPreset,
            },
        });

        return await ctx.db.get(companionId!);
    },
});
