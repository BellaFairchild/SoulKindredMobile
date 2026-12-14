import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireBetaUser } from "./lib/auth";
import { dateInZone, milestoneSummary, normalizeZone } from "./lib/progressDays";

const getProgress = (ctx: Pick<QueryCtx, "db">, userId: string) =>
    ctx.db.query("userProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).unique();

const getDay = (ctx: Pick<QueryCtx, "db">, userId: string, localDate: string) =>
    ctx.db.query("dailyCheckins").withIndex("by_userId", (q) =>
        q.eq("userId", userId).eq("localDate", localDate)).unique();

function initialZone(timeZone: string) {
    const zone = normalizeZone(timeZone);
    if (!zone) throw new ConvexError("A valid check-in time zone is required.");
    return zone;
}

export const status = query({
    // The minute bucket re-runs the read after midnight. It never determines the credited day.
    args: { deviceZone: v.string(), refreshMinute: v.number() },
    handler: async (ctx, { deviceZone }) => {
        const user = await requireBetaUser(ctx);
        const progress = await getProgress(ctx, user.clerkId);
        const timeZone = progress?.timeZone ?? initialZone(deviceZone);
        const localDate = dateInZone(Date.now(), timeZone);
        const day = await getDay(ctx, user.clerkId, localDate);
        const daysTogether = progress?.daysTogether ?? 0;
        return { timeZone, localDate, daysTogether, checkedIn: !!day, ...milestoneSummary(daysTogether) };
    },
});

export const sayHello = mutation({
    args: { deviceZone: v.string(), expectedDate: v.string() },
    handler: async (ctx, { deviceZone, expectedDate }) => {
        const user = await requireBetaUser(ctx);
        const userId = user.clerkId;
        const existing = await getProgress(ctx, userId);
        const timeZone = existing?.timeZone ?? initialZone(deviceZone);
        const recordedAt = Date.now();
        const localDate = dateInZone(recordedAt, timeZone);
        // Reject delayed submissions across midnight, rather than silently crediting a different day.
        if (expectedDate !== localDate) throw new ConvexError("This check-in day changed. Refresh and try again.");
        const daysTogether = existing?.daysTogether ?? 0;
        if (await getDay(ctx, userId, localDate)) return { added: false, daysTogether };
        // Convex transactions serialize the indexed lookup + inserts across devices.
        await ctx.db.insert("dailyCheckins", { userId, localDate, timeZone, recordedAt });
        if (existing) await ctx.db.patch(existing._id, { daysTogether: daysTogether + 1 });
        else await ctx.db.insert("userProgress", { userId, timeZone, daysTogether: 1 });
        return { added: true, daysTogether: daysTogether + 1 };
    },
});
