import { ConvexError, v } from "convex/values";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireBetaUser } from "./lib/auth";
import {
    computeProgressProjection,
    DEFAULT_WEEKLY_GOAL,
    isTimezoneHopCooldown,
    isValidEventId,
    isValidIanaTimeZone,
    mergeRestPeriods,
    MILESTONE_REGISTRY,
    normalizeTimeZone,
    PROGRESS_RULE_VERSION,
    toLocalDate,
    validateCheckinTimestamp,
    type MilestoneDefinition,
    type RestPeriod,
} from "./lib/progress";
import { getDormantEntitlementSnapshot, prepareDormantRewardHook } from "./lib/rewardsContracts";
import { isAcceptedMoodEmotion, mapMoodToCanonical } from "./lib/moods";

const MAX_OFFLINE_SYNC_BATCH = 10;

type UnlockedMilestoneSummary = {
    milestoneId: string;
    daysRequired: number;
    title: string;
    unlockLabel: string;
    unlockedAt: number;
    triggerLocalDate: string;
};

async function buildSummary(
    ctx: Pick<QueryCtx, "db"> | Pick<MutationCtx, "db">,
    userId: string,
    requestedTimeZone?: string
) {
    const [progressRow, checkins, unlockedRows] = await Promise.all([
        ctx.db.query("userProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).first(),
        ctx.db.query("dailyCheckins").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("userMilestones").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
    ]);

    const timeZone = normalizeTimeZone(requestedTimeZone, progressRow?.timeZone ?? "UTC");
    const todayLocalDate = toLocalDate(Date.now(), timeZone);
    const restPeriods: RestPeriod[] = progressRow?.restPeriods ?? [];
    const projection = computeProgressProjection({
        checkinDates: checkins.map((c) => c.localDate),
        restPeriods,
        todayLocalDate,
    });

    const unlockedMilestones: UnlockedMilestoneSummary[] = unlockedRows
        .sort((a, b) => a.daysRequired - b.daysRequired)
        .map((m) => ({
            milestoneId: m.milestoneId,
            daysRequired: m.daysRequired,
            title: m.title,
            unlockLabel: m.unlockLabel,
            unlockedAt: m.unlockedAt,
            triggerLocalDate: m.triggerLocalDate,
        }));

    return {
        ...projection,
        userId,
        timeZone,
        restModeActive: progressRow?.restModeActive ?? false,
        showStreak: progressRow?.showStreak ?? true,
        gamificationEnabled: progressRow?.gamificationEnabled ?? true,
        weeklyGoal: progressRow?.weeklyGoal ?? DEFAULT_WEEKLY_GOAL,
        unlockedMilestones,
        entitlements: getDormantEntitlementSnapshot(),
    };
}

async function recomputeAndPersistProgress(
    ctx: MutationCtx,
    userId: string,
    options: {
        timeZone: string;
        nowMs: number;
        triggerLocalDate: string;
        restModeActive?: boolean;
        restPeriods?: RestPeriod[];
        showStreak?: boolean;
        gamificationEnabled?: boolean;
        weeklyGoal?: number;
    }
): Promise<{ newlyUnlocked: UnlockedMilestoneSummary[] }> {
    const [existing, checkins, existingMilestones] = await Promise.all([
        ctx.db.query("userProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).first(),
        ctx.db.query("dailyCheckins").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("userMilestones").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
    ]);

    const restPeriods = mergeRestPeriods(options.restPeriods ?? existing?.restPeriods ?? []);
    const restModeActive = options.restModeActive ?? existing?.restModeActive ?? false;
    const showStreak = options.showStreak ?? existing?.showStreak ?? true;
    const gamificationEnabled = options.gamificationEnabled ?? existing?.gamificationEnabled ?? true;
    const weeklyGoal = options.weeklyGoal ?? existing?.weeklyGoal ?? DEFAULT_WEEKLY_GOAL;
    const todayLocalDate = toLocalDate(options.nowMs, options.timeZone);

    const projection = computeProgressProjection({
        checkinDates: checkins.map((c) => c.localDate),
        restPeriods,
        todayLocalDate,
    });

    const latestCheckin = checkins.reduce<(typeof checkins)[number] | null>((best, row) => {
        if (!best) return row;
        if (row.localDate > best.localDate) return row;
        if (row.localDate === best.localDate && row.utcTimestamp > best.utcTimestamp) return row;
        return best;
    }, null);

    const nextProgress = {
        userId,
        timeZone: options.timeZone,
        lifetimeDays: projection.lifetimeDays,
        currentStreak: projection.currentStreak,
        bestStreak: projection.bestStreak,
        ...(latestCheckin
            ? {
                  lastCheckinDate: latestCheckin.localDate,
                  lastCheckinUtc: latestCheckin.utcTimestamp,
                  lastCheckinTimeZone: latestCheckin.timeZone,
              }
            : {}),
        restModeActive,
        restPeriods,
        showStreak,
        gamificationEnabled,
        weeklyGoal,
        updatedAt: options.nowMs,
    };

    if (existing) {
        await ctx.db.patch(existing._id, nextProgress);
    } else {
        await ctx.db.insert("userProgress", nextProgress);
    }

    const alreadyUnlockedIds = new Set(existingMilestones.map((m) => m.milestoneId));
    const newlyUnlocked: UnlockedMilestoneSummary[] = [];

    for (const milestone of projection.eligibleMilestones) {
        if (alreadyUnlockedIds.has(milestone.id)) continue;
        await ctx.db.insert("userMilestones", {
            userId,
            milestoneId: milestone.id,
            daysRequired: milestone.days,
            title: milestone.title,
            unlockLabel: milestone.unlockLabel,
            ruleVersion: PROGRESS_RULE_VERSION,
            unlockedAt: options.nowMs,
            triggerLocalDate: options.triggerLocalDate,
        });
        prepareDormantRewardHook({
            userId,
            activityId: "milestone_grant",
            localDate: options.triggerLocalDate,
            eventId: `milestone:${milestone.id}`,
            signedSparks: 0,
            reason: milestone.title,
            ruleVersion: PROGRESS_RULE_VERSION,
        });
        newlyUnlocked.push({
            milestoneId: milestone.id,
            daysRequired: milestone.days,
            title: milestone.title,
            unlockLabel: milestone.unlockLabel,
            unlockedAt: options.nowMs,
            triggerLocalDate: options.triggerLocalDate,
        });
    }

    return { newlyUnlocked };
}

export const getSummary = query({
    args: {
        timeZone: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        return await buildSummary(ctx, user.clerkId, args.timeZone);
    },
});

export const listMilestones = query({
    args: {},
    handler: async (ctx) => {
        const user = await requireBetaUser(ctx);
        const unlockedRows = await ctx.db
            .query("userMilestones")
            .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
            .collect();
        const byId = new Map(unlockedRows.map((row) => [row.milestoneId, row]));

        return MILESTONE_REGISTRY.map((def: MilestoneDefinition) => {
            const unlocked = byId.get(def.id);
            return {
                id: def.id,
                days: def.days,
                title: def.title,
                unlockLabel: def.unlockLabel,
                unlocked: Boolean(unlocked),
                unlockedAt: unlocked?.unlockedAt,
                triggerLocalDate: unlocked?.triggerLocalDate,
            };
        });
    },
});

async function recordCheckinForUser(
    ctx: MutationCtx,
    userId: string,
    args: { eventId: string; timeZone?: string; clientTimestamp?: number; offline?: boolean }
) {
    if (!isValidEventId(args.eventId)) {
        throw new ConvexError("Invalid check-in request. Please try again.");
    }

    const existingEvent = await ctx.db
        .query("dailyCheckins")
        .withIndex("by_user_event", (q) => q.eq("userId", userId).eq("eventId", args.eventId))
        .first();
    if (existingEvent) {
        return {
            status: "duplicate_event" as const,
            localDate: existingEvent.localDate,
            newlyUnlocked: [] as UnlockedMilestoneSummary[],
            summary: await buildSummary(ctx, userId, existingEvent.timeZone),
        };
    }

    const nowMs = Date.now();
    const tsCheck = validateCheckinTimestamp({
        nowMs,
        clientTimestamp: args.clientTimestamp,
    });
    if (!tsCheck.ok) {
        if (tsCheck.reason === "future_timestamp") {
            throw new ConvexError("Check-in time cannot be in the future.");
        }
        if (tsCheck.reason === "stale_offline") {
            throw new ConvexError("Offline check-ins can only be synced within 48 hours.");
        }
        throw new ConvexError("Invalid check-in timestamp.");
    }

    const existingProgress = await ctx.db
        .query("userProgress")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .first();
    if (existingProgress?.gamificationEnabled === false) {
        throw new ConvexError("Days Together is turned off.");
    }
    const timeZone = normalizeTimeZone(args.timeZone, existingProgress?.timeZone ?? "UTC");
    const localDate = toLocalDate(tsCheck.effectiveUtcMs, timeZone);

    const existingDay = await ctx.db
        .query("dailyCheckins")
        .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("localDate", localDate))
        .first();
    if (existingDay) {
        return {
            status: "already_checked_in" as const,
            localDate,
            newlyUnlocked: [] as UnlockedMilestoneSummary[],
            summary: await buildSummary(ctx, userId, timeZone),
        };
    }

    if (
        isTimezoneHopCooldown({
            previousLocalDate: existingProgress?.lastCheckinDate,
            previousUtcMs: existingProgress?.lastCheckinUtc,
            previousTimeZone: existingProgress?.lastCheckinTimeZone,
            nextLocalDate: localDate,
            nextUtcMs: tsCheck.effectiveUtcMs,
            nextTimeZone: timeZone,
        })
    ) {
        return {
            status: "travel_cooldown" as const,
            localDate,
            newlyUnlocked: [] as UnlockedMilestoneSummary[],
            summary: await buildSummary(ctx, userId, timeZone),
        };
    }

    await ctx.db.insert("dailyCheckins", {
        userId,
        localDate,
        timeZone,
        utcTimestamp: tsCheck.effectiveUtcMs,
        recordedAt: nowMs,
        eventId: args.eventId,
        source: args.offline ? "offline_sync" : "online",
        ruleVersion: PROGRESS_RULE_VERSION,
    });

    prepareDormantRewardHook({
        userId,
        activityId: "daily_checkin",
        localDate,
        eventId: args.eventId,
        signedSparks: 0,
        reason: "Say Hello / check-in",
        ruleVersion: PROGRESS_RULE_VERSION,
    });

    const { newlyUnlocked } = await recomputeAndPersistProgress(ctx, userId, {
        timeZone,
        nowMs,
        triggerLocalDate: localDate,
    });

    return {
        status: "recorded" as const,
        localDate,
        newlyUnlocked,
        summary: await buildSummary(ctx, userId, timeZone),
    };
}

export const recordCheckin = mutation({
    args: {
        eventId: v.string(),
        timeZone: v.optional(v.string()),
        clientTimestamp: v.optional(v.number()),
        offline: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        return await recordCheckinForUser(ctx, user.clerkId, args);
    },
});

// Aurora's mood and optional progress are one transaction; a failed write rolls both back.
export const recordAuroraCheckin = mutation({
    args: {
        eventId: v.string(),
        timeZone: v.optional(v.string()),
        emotion: v.union(
            v.literal("Tired"), v.literal("Happy"), v.literal("Energized"), v.literal("Calm"),
            v.literal("Thoughtful"), v.literal("Stressed"),
            v.literal("Sad"), v.literal("Neutral"), v.literal("Inspired"),
        ),
        intensity: v.number(),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const userId = user.clerkId;
        const emotion = mapMoodToCanonical(args.emotion);
        if (!emotion || !isAcceptedMoodEmotion(args.emotion) || !isValidEventId(args.eventId) || !Number.isInteger(args.intensity) || args.intensity < 1 || args.intensity > 5) {
            throw new ConvexError("Choose a valid mood and intensity.");
        }
        const prior = await ctx.db.query("moods").withIndex("by_user_checkin_event", q =>
            q.eq("userId", userId).eq("checkinEventId", args.eventId)).first();
        if (prior) {
            if (mapMoodToCanonical(prior.emotion) !== emotion || prior.intensity !== args.intensity) {
                throw new ConvexError("This check-in was already saved with a different mood.");
            }
            return { saved: true, progressStatus: "duplicate_event" as const, timestamp: prior.timestamp };
        }
        const progress = await ctx.db.query("userProgress").withIndex("by_userId", q => q.eq("userId", userId)).first();
        const result = progress?.gamificationEnabled === false
            ? null
            : await recordCheckinForUser(ctx, userId, { eventId: args.eventId, timeZone: args.timeZone });
        const timestamp = Date.now();
        await ctx.db.insert("moods", {
            userId, emotion, intensity: args.intensity,
            timestamp, checkinEventId: args.eventId,
        });
        // No Sparks are awarded by the daily check-in contract. Journey rewards are separate.
        return { saved: true, progressStatus: result?.status ?? "disabled" as const, timestamp };
    },
});

export const syncOfflineCheckins = mutation({
    args: {
        // Required assertion: ownership always comes from authenticated Clerk identity.
        // A queued mutation replayed after an account switch must fail closed.
        expectedAccount: v.string(),
        events: v.array(
            v.object({
                eventId: v.string(),
                clientTimestamp: v.number(),
                timeZone: v.optional(v.string()),
            })
        ),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const userId = user.clerkId;

        if (args.expectedAccount !== userId) {
            throw new ConvexError("The check-in queue belongs to a different account.");
        }

        if (args.events.length > MAX_OFFLINE_SYNC_BATCH) {
            throw new ConvexError(`Too many queued check-ins. Sync at most ${MAX_OFFLINE_SYNC_BATCH} at once.`);
        }

        const nowMs = Date.now();
        const existingProgress = await ctx.db
            .query("userProgress")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();

        if (existingProgress?.gamificationEnabled === false) {
            throw new ConvexError("Days Together is turned off.");
        }

        let latestLocalDate = existingProgress?.lastCheckinDate;
        let latestUtcMs = existingProgress?.lastCheckinUtc;
        let latestTimeZone = existingProgress?.lastCheckinTimeZone;
        let lastValidTimeZone = existingProgress?.timeZone ?? "UTC";
        let lastRecordedDate = toLocalDate(nowMs, lastValidTimeZone);
        let anyRecorded = false;

        const sorted = [...args.events].sort((a, b) => a.clientTimestamp - b.clientTimestamp);
        const results: Array<{
            eventId: string;
            status:
                | "recorded"
                | "duplicate_event"
                | "already_checked_in"
                | "travel_cooldown"
                | "rejected_future"
                | "rejected_stale"
                | "rejected_invalid";
            localDate?: string;
        }> = [];

        for (const item of sorted) {
            if (!isValidEventId(item.eventId)) {
                results.push({ eventId: item.eventId, status: "rejected_invalid" });
                continue;
            }

            const existingEvent = await ctx.db
                .query("dailyCheckins")
                .withIndex("by_user_event", (q) => q.eq("userId", userId).eq("eventId", item.eventId))
                .first();
            if (existingEvent) {
                results.push({
                    eventId: item.eventId,
                    status: "duplicate_event",
                    localDate: existingEvent.localDate,
                });
                continue;
            }

            const tsCheck = validateCheckinTimestamp({
                nowMs,
                clientTimestamp: item.clientTimestamp,
            });
            if (!tsCheck.ok) {
                results.push({
                    eventId: item.eventId,
                    status:
                        tsCheck.reason === "future_timestamp"
                            ? "rejected_future"
                            : tsCheck.reason === "stale_offline"
                                ? "rejected_stale"
                                : "rejected_invalid",
                });
                continue;
            }

            const timeZone = normalizeTimeZone(item.timeZone, lastValidTimeZone);
            const localDate = toLocalDate(tsCheck.effectiveUtcMs, timeZone);

            const existingDay = await ctx.db
                .query("dailyCheckins")
                .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("localDate", localDate))
                .first();
            if (existingDay) {
                results.push({
                    eventId: item.eventId,
                    status: "already_checked_in",
                    localDate,
                });
                continue;
            }

            if (
                isTimezoneHopCooldown({
                    previousLocalDate: latestLocalDate,
                    previousUtcMs: latestUtcMs,
                    previousTimeZone: latestTimeZone,
                    nextLocalDate: localDate,
                    nextUtcMs: tsCheck.effectiveUtcMs,
                    nextTimeZone: timeZone,
                })
            ) {
                results.push({
                    eventId: item.eventId,
                    status: "travel_cooldown",
                    localDate,
                });
                continue;
            }

            await ctx.db.insert("dailyCheckins", {
                userId,
                localDate,
                timeZone,
                utcTimestamp: tsCheck.effectiveUtcMs,
                recordedAt: nowMs,
                eventId: item.eventId,
                source: "offline_sync",
                ruleVersion: PROGRESS_RULE_VERSION,
            });

            if (!latestLocalDate || localDate >= latestLocalDate) {
                latestLocalDate = localDate;
                latestUtcMs = tsCheck.effectiveUtcMs;
                latestTimeZone = timeZone;
            }
            lastValidTimeZone = timeZone;
            lastRecordedDate = localDate;
            anyRecorded = true;
            results.push({ eventId: item.eventId, status: "recorded", localDate });
        }

        let newlyUnlocked: UnlockedMilestoneSummary[] = [];
        if (anyRecorded) {
            const persisted = await recomputeAndPersistProgress(ctx, userId, {
                timeZone: lastValidTimeZone,
                nowMs,
                triggerLocalDate: lastRecordedDate,
            });
            newlyUnlocked = persisted.newlyUnlocked;
        }

        return {
            results,
            newlyUnlocked,
            summary: await buildSummary(ctx, userId, lastValidTimeZone),
        };
    },
});

export const setRestMode = mutation({
    args: {
        active: v.boolean(),
        timeZone: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const userId = user.clerkId;
        const nowMs = Date.now();

        const existing = await ctx.db
            .query("userProgress")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();

        const timeZone = normalizeTimeZone(args.timeZone, existing?.timeZone ?? "UTC");
        const todayLocalDate = toLocalDate(nowMs, timeZone);
        const currentPeriods: RestPeriod[] = (existing?.restPeriods ?? []).map((p) => ({
            startLocalDate: p.startLocalDate,
            ...(p.endLocalDate ? { endLocalDate: p.endLocalDate } : {}),
        }));

        let nextPeriods = currentPeriods;
        if (args.active) {
            const hasOpen = currentPeriods.some((p) => !p.endLocalDate);
            if (!hasOpen) {
                nextPeriods = [...currentPeriods, { startLocalDate: todayLocalDate }];
            }
        } else {
            nextPeriods = currentPeriods.map((p) =>
                p.endLocalDate ? p : { startLocalDate: p.startLocalDate, endLocalDate: todayLocalDate }
            );
        }

        await recomputeAndPersistProgress(ctx, userId, {
            timeZone,
            nowMs,
            triggerLocalDate: todayLocalDate,
            restModeActive: args.active,
            restPeriods: mergeRestPeriods(nextPeriods),
        });

        return await buildSummary(ctx, userId, timeZone);
    },
});

export const updatePreferences = mutation({
    args: {
        showStreak: v.optional(v.boolean()),
        gamificationEnabled: v.optional(v.boolean()),
        weeklyGoal: v.optional(v.number()),
        timeZone: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const userId = user.clerkId;

        if (
            args.weeklyGoal !== undefined &&
            (!Number.isInteger(args.weeklyGoal) || args.weeklyGoal < 1 || args.weeklyGoal > 7)
        ) {
            throw new ConvexError("Weekly goal must be a whole number between 1 and 7.");
        }
        if (args.timeZone !== undefined && !isValidIanaTimeZone(args.timeZone.trim())) {
            throw new ConvexError("Please provide a valid timezone.");
        }

        const existing = await ctx.db
            .query("userProgress")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();
        const nowMs = Date.now();
        const timeZone = normalizeTimeZone(args.timeZone, existing?.timeZone ?? "UTC");
        const todayLocalDate = toLocalDate(nowMs, timeZone);

        await recomputeAndPersistProgress(ctx, userId, {
            timeZone,
            nowMs,
            triggerLocalDate: todayLocalDate,
            ...(args.showStreak !== undefined ? { showStreak: args.showStreak } : {}),
            ...(args.gamificationEnabled !== undefined ? { gamificationEnabled: args.gamificationEnabled } : {}),
            ...(args.weeklyGoal !== undefined ? { weeklyGoal: args.weeklyGoal } : {}),
        });

        return await buildSummary(ctx, userId, timeZone);
    },
});
