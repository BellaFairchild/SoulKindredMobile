import { v, ConvexError } from "convex/values";
import { mutation, internalMutation, internalQuery } from "./_generated/server";
import { requireBetaUser, getOwnedConversation } from "./lib/auth";
import { isSafetyCategory } from "./lib/safety";

const MAX_TITLE_CHARS = 100;

// Starts a new chat for the signed-in person. The owner is taken from their sign-in,
// never from anything the phone sends.
export const create = mutation({
    args: {
        title: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);

        const title = (args.title ?? "").trim();
        if (title.length > MAX_TITLE_CHARS) {
            throw new ConvexError("That title is too long.");
        }

        return await ctx.db.insert("conversations", {
            userId: user.clerkId,
            startedAt: Date.now(),
            title: title || "New Session",
        });
    },
});

// Server-only: remember that this chat needed crisis support.
// Stores category names only, never the person's words.
export const recordSafety = internalMutation({
    args: {
        conversationId: v.id("conversations"),
        userId: v.string(),
        categories: v.array(v.string()),
    },
    handler: async (ctx, args) => {
        const conversation = await getOwnedConversation(ctx, args.conversationId, args.userId);
        if (!conversation) {
            throw new ConvexError("Conversation not found");
        }

        const incoming = args.categories.filter(isSafetyCategory);
        const existing = conversation.safetyFlags ?? [];
        const merged = [...existing];
        for (const category of incoming) {
            if (!merged.includes(category)) {
                merged.push(category);
            }
        }
        if (incoming.length === 0) {
            return;
        }
        await ctx.db.patch(conversation._id, {
            safetyFlags: merged,
            updatedAt: Date.now(),
        });
    },
});

// Server-only: checks a chat belongs to this person and returns its recent messages.
export const recentMessagesIfOwner = internalQuery({
    args: {
        conversationId: v.id("conversations"),
        userId: v.string(),
        limit: v.number(),
    },
    handler: async (ctx, args) => {
        const owner = await ctx.db.query("users").withIndex("by_clerkId", (q) => q.eq("clerkId", args.userId)).first();
        if (!owner?.adultConfirmed || !owner.onboardingComplete || owner.deletionPending) return null;
        const conversation = await ctx.db.get(args.conversationId);
        if (!conversation || conversation.userId !== args.userId) {
            return null; // not found or not theirs
        }
        const rows = await ctx.db
            .query("messages")
            .withIndex("by_conversationId", (q) => q.eq("conversationId", args.conversationId))
            .order("desc")
            .take(Math.min(Math.max(args.limit, 0), 20));
        return rows.reverse().map((m) => ({ role: m.role, content: m.content }));
    },
});

// Resume the latest chat, or create one atomically for a new beta tester.
export const getOrCreate = mutation({
    args: {},
    handler: async (ctx) => {
        const user = await requireBetaUser(ctx);
        const latest = await ctx.db.query("conversations")
            .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
            .order("desc").first();
        return latest?._id ?? await ctx.db.insert("conversations", {
            userId: user.clerkId, startedAt: Date.now(), title: "Soul Kindred",
        });
    },
});
