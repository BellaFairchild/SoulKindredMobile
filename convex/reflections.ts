import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { requireBetaUser } from "./lib/auth";
import { isAcceptedMoodEmotion, mapMoodToCanonical } from "./lib/moods";
const journalFields = { text: v.string() };
function entry(text: string) {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > 6000) throw new ConvexError("Write between 1 and 6,000 characters.");
    return trimmed;
}
export const journal = query({
    args: {},
    handler: async (ctx) => {
        const user = await requireBetaUser(ctx);
        return await ctx.db.query("journals").withIndex("by_userId", q => q.eq("userId", user.clerkId)).order("desc").take(50);
    },
});
export const createEntry = mutation({
    args: journalFields,
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        return await ctx.db.insert("journals", { userId: user.clerkId, text: entry(args.text), timestamp: Date.now() });
    },
});
export const editEntry = mutation({
    args: { id: v.id("journals"), ...journalFields },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const row = await ctx.db.get(args.id);
        if (!row || row.userId !== user.clerkId) throw new ConvexError("Entry not found.");
        await ctx.db.patch(row._id, { text: entry(args.text) });
    },
});
export const deleteEntry = mutation({
    args: { id: v.id("journals") },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const row = await ctx.db.get(args.id);
        if (!row || row.userId !== user.clerkId) throw new ConvexError("Entry not found.");
        await ctx.db.delete(row._id);
    },
});
export const recentMoods = query({
    args: {},
    handler: async (ctx) => {
        const user = await requireBetaUser(ctx);
        return await ctx.db.query("moods").withIndex("by_userId_timestamp", q => q.eq("userId", user.clerkId)).order("desc").take(100);
    },
});
export const logMood = mutation({
    args: { emotion: v.string(), intensity: v.number(), note: v.optional(v.string()) },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const emotion = mapMoodToCanonical(args.emotion);
        if (!emotion || !isAcceptedMoodEmotion(args.emotion) || !Number.isInteger(args.intensity) ||
            args.intensity < 1 || args.intensity > 5 || (args.note?.length ?? 0) > 500) {
            throw new ConvexError("Choose a mood and an intensity from 1 to 5.");
        }
        await ctx.db.insert("moods", { emotion, intensity: args.intensity, note: args.note?.trim() || undefined, userId: user.clerkId, timestamp: Date.now() });
    },
});
