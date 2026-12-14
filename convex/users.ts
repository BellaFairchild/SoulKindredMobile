import { v, ConvexError } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireClerkId, requireUser } from "./lib/auth";

const MAX_NAME_CHARS = 100;
const MAX_SMALL_TEXT_CHARS = 50;
const MAX_JSON_CHARS = 5000;

function tooBig(value: unknown): boolean {
    return value !== undefined && JSON.stringify(value).length > MAX_JSON_CHARS;
}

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

        if (user !== null) {
            return user._id;
        }

        return await ctx.db.insert("users", {
            name: identity.name,
            email: identity.email ?? "",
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
        companion: v.optional(v.any()),
        preferences: v.optional(v.any()),
    },
    handler: async (ctx, args) => {
        const user = await requireUser(ctx);
        if (!user.adultConfirmed) throw new ConvexError("Complete the age check first.");

        if (
            (args.name !== undefined && args.name.length > MAX_NAME_CHARS) ||
            (args.language !== undefined && args.language.length > MAX_SMALL_TEXT_CHARS) ||
            tooBig(args.companion) ||
            tooBig(args.preferences)
        ) {
            throw new ConvexError("Some of that information is too long.");
        }
        if (args.preferences !== undefined && (typeof args.preferences !== "object" || args.preferences === null || Array.isArray(args.preferences))) {
            throw new ConvexError("Those settings are not valid.");
        }

        await ctx.db.patch(user._id, {
            name: args.name || user.name,
            ageRange: undefined,
            language: args.language,
            onboardingComplete: true,
            companion: args.companion,
            preferences: { ...user.preferences, ...args.preferences },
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
        if ((args.name !== undefined && (!name || name.length > 40)) ||
            (args.companionName !== undefined && (!companionName || companionName.length > 40)) ||
            (args.preset !== undefined && !["Grounded", "Curious", "Warm"].includes(args.preset))) {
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
