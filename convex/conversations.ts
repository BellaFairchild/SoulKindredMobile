import { v, ConvexError } from "convex/values";
import { mutation, internalQuery } from "./_generated/server";
import { requireUser } from "./lib/auth";

const MAX_TITLE_CHARS = 100;

// Starts a new chat for the signed-in person. The owner is taken from their sign-in,
// never from anything the phone sends.
export const create = mutation({
    args: {
        title: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const user = await requireUser(ctx);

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

// Server-only: checks a chat belongs to this person and returns its recent messages.
export const recentMessagesIfOwner = internalQuery({
    args: {
        conversationId: v.id("conversations"),
        userId: v.string(),
        limit: v.number(),
    },
    handler: async (ctx, args) => {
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
