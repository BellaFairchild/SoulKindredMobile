import { v, ConvexError } from "convex/values";
import { internalQuery, mutation, query } from "./_generated/server";
import { requireUser } from "./lib/auth";
import { isAllowedPersonaPreset } from "./lib/persona";
import {
    areValidNotificationPrefs,
    areValidTraitSliders,
    notificationPrefsValidator,
    traitSlidersValidator,
} from "./lib/validators";

const MAX_NAME_CHARS = 40;
const MAX_SMALL_TEXT_CHARS = 50;

// The signed-in person's own profile. Returns null if nobody is signed in.
export const getUser = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) {
            return null;
        }

        return await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .first();
    },
});

// Server-only: returns minimal companion, display-name, and memory consent fields for chat prompting.
export const getPromptContext = internalQuery({
    args: { userId: v.string() },
    handler: async (ctx, args) => {
        const user = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", args.userId))
            .first();
        if (!user?.adultConfirmed || !user.onboardingComplete || user.deletionPending) {
            return null;
        }
        const activeCompanion = user.activeCompanionId
            ? await ctx.db.get(user.activeCompanionId)
            : await ctx.db
                  .query("companions")
                  .withIndex("by_user_state", (q) =>
                      q.eq("userId", user.clerkId).eq("state", "active")
                  )
                  .first();
        const progress = await ctx.db
            .query("userProgress")
            .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
            .first();
        return {
            userName: user.name,
            companionId: activeCompanion?._id,
            companionName: activeCompanion?.name ?? user.companion?.name,
            personaPreset: activeCompanion?.personaPreset ?? user.companion?.personaPreset,
            memoryConsent: activeCompanion?.memoryConsent ?? user.memoryConsent ?? false,
            memoryPaused: user.memoryPaused === true,
            timeZone: progress?.timeZone ?? "UTC",
        };
    },
});

// Creates the signed-in person's profile the first time, then returns its id.
// It only ever reads the identity from the sign-in token, never from the phone's input.
export const storeUser = mutation({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) {
            throw new ConvexError("Please sign in first.");
        }

        const user = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .first();

        // Email is optional metadata, never an ownership key. Older records
        // and tokens without an email claim must remain usable.
        const email = identity.email?.trim() || undefined;
        if (user !== null) {
            if (!user.deletionPending && !user.email?.trim() && email) {
                await ctx.db.patch(user._id, { email });
            }
            return user._id;
        }

        return await ctx.db.insert("users", {
            name: identity.name,
            ...(email !== undefined ? { email } : {}),
            clerkId: identity.subject,
            createdAt: Date.now(),
            preferences: {
                theme: "dark",
                soundEnabled: true,
            },
        });
    },
});

// Saves the signed-in person's onboarding answers on their own profile only.
export const completeOnboarding = mutation({
    args: {
        name: v.optional(v.string()),
        language: v.optional(v.string()),
        companion: v.optional(
            v.object({
                voiceId: v.optional(v.string()),
                name: v.optional(v.string()),
                personaPreset: v.optional(v.string()),
                traitSliders: v.optional(traitSlidersValidator),
            })
        ),
        preferences: v.optional(
            v.object({
                theme: v.optional(v.string()),
                soundEnabled: v.optional(v.boolean()),
                notificationPrefs: v.optional(notificationPrefsValidator),
            })
        ),
    },
    handler: async (ctx, args) => {
        const user = await requireUser(ctx);
        if (!user.adultConfirmed) throw new ConvexError("Complete the age check first.");

        const trimmedName = args.name?.trim();
        const trimmedLanguage = args.language?.trim();
        const trimmedCompanionName = args.companion?.name?.trim();
        const preset = args.companion?.personaPreset;

        if (
            (args.name !== undefined && (!trimmedName || trimmedName.length > MAX_NAME_CHARS)) ||
            (args.language !== undefined && trimmedLanguage !== undefined && trimmedLanguage.length > MAX_SMALL_TEXT_CHARS) ||
            (args.companion?.name !== undefined && (!trimmedCompanionName || trimmedCompanionName.length > MAX_NAME_CHARS)) ||
            (args.companion?.voiceId !== undefined && args.companion.voiceId.length > MAX_SMALL_TEXT_CHARS) ||
            (preset !== undefined && !isAllowedPersonaPreset(preset)) ||
            (args.preferences?.theme !== undefined && !["day", "night", "dark", "light", "system"].includes(args.preferences.theme)) ||
            !areValidTraitSliders(args.companion?.traitSliders) ||
            !areValidNotificationPrefs(args.preferences?.notificationPrefs)
        ) {
            throw new ConvexError("Check your name and companion choices.");
        }

        const nextCompanion = args.companion
            ? {
                ...user.companion,
                ...args.companion,
                ...(trimmedCompanionName !== undefined ? { name: trimmedCompanionName } : {}),
            }
            : user.companion;

        const nextPreferences = args.preferences
            ? {
                theme: args.preferences.theme ?? user.preferences?.theme ?? "dark",
                soundEnabled: args.preferences.soundEnabled ?? user.preferences?.soundEnabled ?? true,
                ...(args.preferences.notificationPrefs !== undefined
                    ? { notificationPrefs: args.preferences.notificationPrefs }
                    : user.preferences?.notificationPrefs !== undefined
                        ? { notificationPrefs: user.preferences.notificationPrefs }
                        : {}),
            }
            : user.preferences;

        await ctx.db.patch(user._id, {
            name: trimmedName || user.name,
            ageRange: undefined,
            ...(trimmedLanguage !== undefined ? { language: trimmedLanguage } : {}),
            onboardingComplete: true,
            ...(nextCompanion !== undefined ? { companion: nextCompanion } : {}),
            ...(nextPreferences !== undefined ? { preferences: nextPreferences } : {}),
        });
    },
});

// The client validates the date locally. No birth date enters this request.
export const attestAdult = mutation({
    args: {},
    handler: async (ctx) => {
        const user = await requireUser(ctx);
        if (!user.adultConfirmed) {
            await ctx.db.patch(user._id, { adultConfirmed: true, ageRange: undefined });
        }
    },
});

export const updateProfile = mutation({
    args: { name: v.optional(v.string()), companionName: v.optional(v.string()), preset: v.optional(v.string()) },
    handler: async (ctx, args) => {
        const user = await requireUser(ctx);
        const name = args.name?.trim();
        const companionName = args.companionName?.trim();
        if ((args.name !== undefined && (!name || name.length > MAX_NAME_CHARS)) ||
            (args.companionName !== undefined && (!companionName || companionName.length > MAX_NAME_CHARS)) ||
            (args.preset !== undefined && !isAllowedPersonaPreset(args.preset))) {
            throw new ConvexError("Check your name and companion choices.");
        }
        await ctx.db.patch(user._id, {
            ...(name ? { name } : {}),
            ...((companionName || args.preset) ? { companion: {
                ...user.companion, ...(companionName ? { name: companionName } : {}),
                ...(args.preset ? { personaPreset: args.preset } : {}),
            } } : {}),
        });
    },
});
