import { v, ConvexError } from "convex/values";
import { query, internalMutation } from "./_generated/server";
import { getClerkId, getOwnedConversation } from "./lib/auth";

// Server-only: saves one chat message. The phone cannot call this directly, so nobody
// can write messages into someone else's chat. It double-checks the owner anyway.
export const save = internalMutation({
    args: {
        conversationId: v.id("conversations"),
        userId: v.string(), // Clerk user id of the chat owner
        role: v.union(v.literal("user"), v.literal("assistant")),
        content: v.string(),
        // Only a small flag. Never put the person's crisis words in here.
        metadata: v.optional(v.object({ safety: v.boolean() })),
    },
    handler: async (ctx, args) => {
        const conversation = await getOwnedConversation(ctx, args.conversationId, args.userId);
        if (!conversation) {
            throw new ConvexError("Conversation not found");
        }

        const now = Date.now();
        await ctx.db.insert("messages", {
            conversationId: args.conversationId,
            userId: conversation.userId,
            role: args.role,
            content: args.content,
            timestamp: now,
            ...(args.metadata ? { metadata: args.metadata } : {}),
        });
        await ctx.db.patch(conversation._id, { updatedAt: now });
    },
});

// The signed-in person's own messages for one of their chats.
// Not signed in, or not their chat: returns an empty list (reveals nothing).
export const list = query({
    args: { conversationId: v.id("conversations") },
    handler: async (ctx, args) => {
        const clerkId = await getClerkId(ctx);
        if (!clerkId) {
            return [];
        }
        const conversation = await getOwnedConversation(ctx, args.conversationId, clerkId);
        if (!conversation) {
            return [];
        }

        return await ctx.db
            .query("messages")
            .withIndex("by_conversationId", (q) => q.eq("conversationId", args.conversationId))
            .order("desc")
            .take(50);
    },
});
