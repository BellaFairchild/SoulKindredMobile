import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

// Memories are private. Nothing here can be called from the phone: only our own server
// code (the chat action) uses these, and it always passes the signed-in person's id.

// Fetch memories by id, but only the ones that belong to this person.
export const getMemoriesByIds = internalQuery({
    args: { ids: v.array(v.id("memories")), userId: v.string() },
    handler: async (ctx, args) => {
        const documents = [];
        for (const id of args.ids.slice(0, 20)) {
            const doc = await ctx.db.get(id);
            if (doc && doc.userId === args.userId) {
                documents.push(doc);
            }
        }
        return documents;
    },
});

// Save a memory for this person.
export const saveMemory = internalMutation({
    args: {
        userId: v.string(), // Clerk user id of the owner
        type: v.optional(v.string()),
        content: v.string(),
        embedding: v.array(v.number()),
    },
    handler: async (ctx, args) => {
        await ctx.db.insert("memories", {
            userId: args.userId,
            type: args.type ?? "fact",
            content: args.content.slice(0, 2000),
            embedding: args.embedding,
            timestamp: Date.now(),
        });
    },
});
