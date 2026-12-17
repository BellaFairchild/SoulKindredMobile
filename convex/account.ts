import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, internalQuery, mutation } from "./_generated/server";
import { requireClerkId, requireUser } from "./lib/auth";

const BATCH = 75;

export const requestDeletion = mutation({
    args: {},
    handler: async (ctx) => {
        const id = await requireClerkId(ctx);
        // Validate configuration before removing access to an active account.
        if (!process.env.CLERK_SECRET_KEY) throw new ConvexError("Account deletion is not configured. Please contact support.");
        const account = await ctx.db.query("users").withIndex("by_clerkId", q => q.eq("clerkId", id)).first();
        if (!account) throw new ConvexError("Account not found.");
        if (account.deletionPending) return;
        await ctx.db.patch(account._id, { deletionPending: true });
        await ctx.scheduler.runAfter(0, internal.account.deleteClerk, { userId: id, attempt: 0 });
    },
});

export const isPending = internalQuery({
    args: { userId: v.string() },
    handler: async (ctx, args) => Boolean((await ctx.db.query("users")
        .withIndex("by_clerkId", q => q.eq("clerkId", args.userId)).first())?.deletionPending),
});

export const deleteClerk = internalAction({
    args: { userId: v.string(), attempt: v.number() },
    handler: async (ctx, { userId, attempt }) => {
        if (!await ctx.runQuery(internal.account.isPending, { userId })) return;
        let deleted = false;
        try {
            const secret = process.env.CLERK_SECRET_KEY;
            if (secret) {
                const result = await fetch("https://api.clerk.com/v1/users/" + encodeURIComponent(userId), {
                    method: "DELETE", headers: { Authorization: "Bearer " + secret },
                    signal: AbortSignal.timeout(15000),
                });
                deleted = result.ok || result.status === 404;
            }
        } catch { /* Retry without logging the user's identity or provider response. */ }
        if (deleted) {
            await ctx.scheduler.runAfter(0, internal.account.purge, { userId });
        } else {
            const delay = Math.min(60 * 60 * 1000, 30 * 1000 * 2 ** Math.min(attempt, 7));
            await ctx.scheduler.runAfter(delay, internal.account.deleteClerk, { userId, attempt: attempt + 1 });
        }
    },
});

export const purge = internalMutation({
    args: { userId: v.string() },
    handler: async (ctx, { userId }) => {
        const user = await ctx.db.query("users").withIndex("by_clerkId", q => q.eq("clerkId", userId)).first();
        if (!user?.deletionPending) return;
        const next = () => ctx.scheduler.runAfter(0, internal.account.purge, { userId });
        const conversation = await ctx.db.query("conversations").withIndex("by_userId", q => q.eq("userId", userId)).first();
        if (conversation) {
            const messages = await ctx.db.query("messages").withIndex("by_conversationId", q => q.eq("conversationId", conversation._id)).take(BATCH);
            for (const row of messages) await ctx.db.delete(row._id);
            if (messages.length < BATCH) await ctx.db.delete(conversation._id);
            await next(); return;
        }
        const tables = [
            "moods",
            "journals",
            "affirmations",
            "memories",
            "rewards",
            "vault_items",
            "subscriptions",
            "dailyCheckins",
            "userProgress",
            "userMilestones",
            "companions",
            "companionDrafts",
            "memoryTombstones",
            "memorySummaries",
            "voiceSessions",
            "voiceUsageReservations",
            "billingWebhookEvents",
            "usageLedger",
            "sparksLedger",
            "sparksWallets",
            "journeyPassport",
            "userKeepsakes",
            "boutiqueInventory",
            "coPresenceSessions",
        ] as const;
        for (const table of tables) {
            const rows = await ctx.db.query(table).withIndex("by_userId", q => q.eq("userId", userId)).take(BATCH);
            for (const row of rows) await ctx.db.delete(row._id);
            if (rows.length === BATCH) { await next(); return; }
        }
        const limits = await ctx.db.query("rate_limits").withIndex("by_user_key", q => q.eq("userId", userId)).take(BATCH);
        for (const row of limits) await ctx.db.delete(row._id);
        if (limits.length === BATCH) { await next(); return; }
        await ctx.db.delete(user._id);
    },
});

export const requestEraseMemories = mutation({
    args: {},
    handler: async (ctx) => {
        const user = await requireUser(ctx);
        await ctx.scheduler.runAfter(0, internal.account.eraseMemoryBatch, { userId: user.clerkId });
    },
});

export const eraseMemoryBatch = internalMutation({
    args: { userId: v.string() },
    handler: async (ctx, { userId }) => {
        const rows = await ctx.db.query("memories").withIndex("by_userId", q => q.eq("userId", userId)).take(BATCH);
        for (const row of rows) await ctx.db.delete(row._id);
        if (rows.length === BATCH) {
            await ctx.scheduler.runAfter(0, internal.account.eraseMemoryBatch, { userId });
            return;
        }
        const summaries = await ctx.db.query("memorySummaries").withIndex("by_userId", q => q.eq("userId", userId)).take(BATCH);
        for (const row of summaries) await ctx.db.delete(row._id);
        if (summaries.length === BATCH) {
            await ctx.scheduler.runAfter(0, internal.account.eraseMemoryBatch, { userId });
        }
    },
});
