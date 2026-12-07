import { v, ConvexError } from "convex/values";
import { internalMutation } from "./_generated/server";

// A simple per-person speed limit: a fixed number of uses in a window of time.
// Two limits apply to chat: a short one (stops fast spam) and a daily one (stops big bills).
const WINDOWS = {
    minute: { ms: 60 * 1000, max: 10 },
    day: { ms: 24 * 60 * 60 * 1000, max: 300 },
} as const;

/**
 * Counts one use for this person and throws a friendly error if they went over.
 * Internal only: it is called by our own server code, never by the phone.
 */
export const consume = internalMutation({
    args: { userId: v.string(), action: v.string() },
    handler: async (ctx, args) => {
        const now = Date.now();
        for (const [kind, rule] of Object.entries(WINDOWS)) {
            const key = `${args.action}:${kind}`;
            const row = await ctx.db
                .query("rate_limits")
                .withIndex("by_user_key", (q) => q.eq("userId", args.userId).eq("key", key))
                .first();

            if (!row || now - row.windowStart >= rule.ms) {
                // New window.
                if (row) {
                    await ctx.db.patch(row._id, { windowStart: now, count: 1 });
                } else {
                    await ctx.db.insert("rate_limits", {
                        userId: args.userId,
                        key,
                        windowStart: now,
                        count: 1,
                    });
                }
                continue;
            }

            if (row.count >= rule.max) {
                throw new ConvexError(
                    kind === "minute"
                        ? "You're sending messages very quickly. Please wait a minute and try again."
                        : "You've reached today's message limit. Please come back tomorrow."
                );
            }
            await ctx.db.patch(row._id, { count: row.count + 1 });
        }
    },
});
