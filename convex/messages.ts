import { v, ConvexError } from "convex/values";
import { query, internalMutation, internalQuery } from "./_generated/server";
import { getClerkId, getOwnedConversation } from "./lib/auth";
import { messageMetadataValidator } from "./lib/validators";

// Server-only: saves one chat message. The phone cannot call this directly, so nobody
// can write messages into someone else's chat. It double-checks the owner anyway.
export const save = internalMutation({
    args: {
        conversationId: v.id("conversations"),
        userId: v.string(), // Clerk user id of the chat owner
        role: v.union(v.literal("user"), v.literal("assistant")),
        content: v.string(),
        // Only typed safe flags/cues. Never put the person's crisis words in here.
        metadata: v.optional(messageMetadataValidator),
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

export const savedReply = internalQuery({
    args: { conversationId: v.id("conversations"), userId: v.string(), requestId: v.string() },
    handler: async (ctx, args) => {
        if (!await getOwnedConversation(ctx, args.conversationId, args.userId)) return null;
        const row = await ctx.db.query("messages").withIndex("by_conversation_request",
            (q) => q.eq("conversationId", args.conversationId).eq("requestId", args.requestId)).unique();
        return row ? { text: row.content, safety: row.metadata?.safety === true, saved: true } : null;
    },
});

// Both turns commit together. A retry after a lost connection will not duplicate
// a successfully saved pair.
export const saveExchange = internalMutation({
    args: {
        conversationId: v.id("conversations"), userId: v.string(),
        requestId: v.optional(v.string()),
        message: v.string(), reply: v.string(),
        safety: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const conversation = await getOwnedConversation(ctx, args.conversationId, args.userId);
        if (!conversation) throw new ConvexError("Conversation not found");
        if (args.requestId) {
            const requestId = args.requestId;
            const existing = await ctx.db.query("messages").withIndex("by_conversation_request",
                (q) => q.eq("conversationId", args.conversationId).eq("requestId", requestId)).unique();
            if (existing) return { text: existing.content, safety: existing.metadata?.safety === true, saved: true };
        }
        const timestamp = Date.now();
        const common = { conversationId: args.conversationId, userId: args.userId };
        await ctx.db.insert("messages", { ...common, timestamp, role: "user", content: args.message });
        await ctx.db.insert("messages", {
            ...common, timestamp: timestamp + 1, role: "assistant", content: args.reply,
            ...(args.requestId ? { requestId: args.requestId } : {}),
            ...(args.safety ? { metadata: { safety: true } } : {}),
        });
        await ctx.db.patch(conversation._id, { updatedAt: timestamp + 1 });
        return { text: args.reply, safety: args.safety === true, saved: true };
    },
});
