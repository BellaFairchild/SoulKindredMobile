import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireBetaUser } from "./lib/auth";
import {
    ALLOWED_COPRESENCE_MINUTES,
    BOUTIQUE_CATALOG,
    computeCappedRoutineSparks,
    DAILY_ROUTINE_SPARKS_CAP,
    DISCOVERY_BONUS_SPARKS,
    getBoutiqueItem,
    isRoutineSparksActivity,
    JOURNEY_DESTINATION_IDS,
    JOURNEY_DESTINATIONS,
    JOURNEYS_RULE_VERSION,
    KEEPSAKE_CATALOG,
    KEEPSAKE_IDS,
    type JourneyDestinationId,
    type KeepsakeId,
    type SparksActivityType,
} from "./lib/journeys";
import {
    isValidEventId,
    MAX_FUTURE_SKEW_MS,
    normalizeTimeZone,
    OFFLINE_MAX_SYNC_AGE_MS,
    toLocalDate,
} from "./lib/progress";

const destinationValidator = v.union(
    v.literal("companion_cabin"),
    v.literal("reflection_lake"),
    v.literal("worry_fire"),
    v.literal("serenity_garden"),
    v.literal("resting_room")
);

async function getOrCreateWallet(ctx: { db: any }, userId: string, nowMs: number) {
    const existing = await ctx.db
        .query("sparksWallets")
        .withIndex("by_userId", (q: any) => q.eq("userId", userId))
        .first();
    if (existing) return existing;
    const id = await ctx.db.insert("sparksWallets", {
        userId,
        balance: 0,
        lifetimeEarned: 0,
        lifetimeSpent: 0,
        updatedAt: nowMs,
    });
    return (await ctx.db.get(id))!;
}

async function computeRoutineEarnedForDate(
    ctx: { db: any },
    userId: string,
    localDate: string
): Promise<number> {
    const rows = await ctx.db
        .query("sparksLedger")
        .withIndex("by_user_date", (q: any) =>
            q.eq("userId", userId).eq("localDate", localDate)
        )
        .collect();
    let total = 0;
    for (const row of rows) {
        if (row.direction === "earn" && isRoutineSparksActivity(row.activityType)) {
            total += row.amount;
        }
    }
    return total;
}

async function appendSparksEarn(
    ctx: { db: any },
    params: {
        userId: string;
        eventId: string;
        activityType: SparksActivityType;
        amount: number;
        localDate: string;
        reason: string;
        referenceId?: string;
        nowMs: number;
    }
): Promise<{ granted: number; balanceAfter: number; replayed: boolean }> {
    const existing = await ctx.db
        .query("sparksLedger")
        .withIndex("by_user_event", (q: any) =>
            q.eq("userId", params.userId).eq("eventId", params.eventId)
        )
        .first();
    if (existing) {
        return {
            granted: existing.amount,
            balanceAfter: existing.balanceAfter,
            replayed: true,
        };
    }

    const wallet = await getOrCreateWallet(ctx, params.userId, params.nowMs);
    if (params.amount <= 0) {
        return { granted: 0, balanceAfter: wallet.balance, replayed: false };
    }

    const nextBalance = wallet.balance + params.amount;
    await ctx.db.patch(wallet._id, {
        balance: nextBalance,
        lifetimeEarned: wallet.lifetimeEarned + params.amount,
        updatedAt: params.nowMs,
    });
    await ctx.db.insert("sparksLedger", {
        userId: params.userId,
        eventId: params.eventId,
        direction: "earn",
        activityType: params.activityType,
        amount: params.amount,
        signedDelta: params.amount,
        localDate: params.localDate,
        balanceAfter: nextBalance,
        reason: params.reason,
        ...(params.referenceId ? { referenceId: params.referenceId } : {}),
        ruleVersion: JOURNEYS_RULE_VERSION,
        createdAt: params.nowMs,
    });

    return { granted: params.amount, balanceAfter: nextBalance, replayed: false };
}

async function maybeAwardKeepsake(
    ctx: { db: any },
    userId: string,
    keepsakeId: KeepsakeId | undefined,
    nowMs: number
): Promise<KeepsakeId | null> {
    if (!keepsakeId) return null;
    const existing = await ctx.db
        .query("userKeepsakes")
        .withIndex("by_user_keepsake", (q: any) =>
            q.eq("userId", userId).eq("keepsakeId", keepsakeId)
        )
        .first();
    if (existing) return null;

    const def = KEEPSAKE_CATALOG[keepsakeId];
    await ctx.db.insert("userKeepsakes", {
        userId,
        keepsakeId: def.id,
        destinationId: def.destinationId,
        title: def.title,
        description: def.description,
        earnedAt: nowMs,
    });
    return def.id;
}

function resolveEffectiveTimestamp(
    nowMs: number,
    clientTimestamp?: number,
    source?: "online" | "offline_sync"
): number {
    if (clientTimestamp === undefined) return nowMs;
    if (!Number.isFinite(clientTimestamp) || clientTimestamp <= 0) {
        throw new ConvexError("Invalid timestamp.");
    }
    if (clientTimestamp > nowMs + MAX_FUTURE_SKEW_MS) {
        throw new ConvexError("Event timestamp cannot be in the future.");
    }
    if (source === "offline_sync") {
        if (nowMs - clientTimestamp > OFFLINE_MAX_SYNC_AGE_MS) {
            throw new ConvexError("Offline activity is older than the 48-hour sync window.");
        }
        return clientTimestamp;
    }
    // Online requests stay clamped within a tight window around server time.
    return Math.abs(nowMs - clientTimestamp) <= MAX_FUTURE_SKEW_MS ? clientTimestamp : nowMs;
}

/**
 * Full Phase 6 Journeys Hub, Passport, Keepsakes, Earned-Only Sparks Wallet,
 * Quiet Together state, and Kindred Boutique summary.
 */
export const getHubSummary = query({
    args: {
        timeZone: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const nowMs = Date.now();
        const tz = normalizeTimeZone(args.timeZone, "UTC");
        const todayLocalDate = toLocalDate(nowMs, tz);

        const [
            wallet,
            routineEarnedToday,
            passportRows,
            keepsakeRows,
            inventoryRows,
            coPresenceRows,
            recentLedgerRows,
            latestConversation,
        ] = await Promise.all([
            ctx.db
                .query("sparksWallets")
                .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
                .first(),
            computeRoutineEarnedForDate(ctx, user.clerkId, todayLocalDate),
            ctx.db
                .query("journeyPassport")
                .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
                .collect(),
            ctx.db
                .query("userKeepsakes")
                .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
                .collect(),
            ctx.db
                .query("boutiqueInventory")
                .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
                .collect(),
            ctx.db
                .query("coPresenceSessions")
                .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
                .collect(),
            ctx.db
                .query("sparksLedger")
                .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
                .order("desc")
                .take(12),
            ctx.db
                .query("conversations")
                .withIndex("by_userId_updatedAt", (q) => q.eq("userId", user.clerkId))
                .order("desc")
                .first(),
        ]);

        const passportMap = new Map(passportRows.map((p) => [p.destinationId, p]));
        const keepsakeMap = new Map(keepsakeRows.map((k) => [k.keepsakeId, k]));
        const inventoryMap = new Map(inventoryRows.map((i) => [i.itemId, i]));

        const destinations = JOURNEY_DESTINATION_IDS.map((id) => {
            const def = JOURNEY_DESTINATIONS[id];
            const stamp = passportMap.get(id);
            return {
                ...def,
                visited: Boolean(stamp),
                visitCount: stamp?.visitCount ?? 0,
                lastVisitedAt: stamp?.lastVisitedAt ?? null,
                discoveryBonusAwarded: stamp?.discoveryBonusAwarded ?? false,
            };
        });

        const keepsakes = KEEPSAKE_IDS.map((id) => {
            const def = KEEPSAKE_CATALOG[id];
            const earned = keepsakeMap.get(id);
            return {
                ...def,
                earned: Boolean(earned),
                earnedAt: earned?.earnedAt ?? null,
            };
        });

        const boutique = BOUTIQUE_CATALOG.map((item) => {
            const owned = inventoryMap.get(item.id);
            return {
                ...item,
                owned: Boolean(owned),
                equipped: owned?.equipped ?? false,
                acquiredAt: owned?.acquiredAt ?? null,
            };
        });

        const sortedCoPresence = [...coPresenceRows].sort((a, b) => b.startedAt - a.startedAt);
        const activeCoPresence =
            sortedCoPresence.find((s) => s.status === "active") ?? null;

        const suppressBoutiquePrompts = Boolean(
            latestConversation?.safetyFlags && latestConversation.safetyFlags.length > 0
        );

        return {
            userId: user.clerkId,
            todayLocalDate,
            timeZone: tz,
            wallet: {
                balance: wallet?.balance ?? 0,
                lifetimeEarned: wallet?.lifetimeEarned ?? 0,
                lifetimeSpent: wallet?.lifetimeSpent ?? 0,
                routineEarnedToday,
                dailyRoutineCap: DAILY_ROUTINE_SPARKS_CAP,
                remainingRoutineToday: Math.max(
                    0,
                    DAILY_ROUTINE_SPARKS_CAP - routineEarnedToday
                ),
            },
            passport: {
                visitedCount: destinations.filter((d) => d.visited).length,
                totalDestinations: destinations.length,
                destinations,
            },
            keepsakes,
            boutique,
            activeCoPresence: activeCoPresence
                ? {
                      _id: activeCoPresence._id,
                      destinationId: activeCoPresence.destinationId,
                      plannedMinutes: activeCoPresence.plannedMinutes,
                      lowPowerMode: activeCoPresence.lowPowerMode,
                      startedAt: activeCoPresence.startedAt,
                  }
                : null,
            recentCoPresenceCount: sortedCoPresence.filter((s) => s.status === "completed").length,
            recentLedger: recentLedgerRows.map((r) => ({
                _id: r._id,
                direction: r.direction,
                activityType: r.activityType,
                amount: r.amount,
                signedDelta: r.signedDelta,
                localDate: r.localDate,
                balanceAfter: r.balanceAfter,
                reason: r.reason,
                createdAt: r.createdAt,
            })),
            suppressBoutiquePrompts,
        };
    },
});

/**
 * Records a calm ritual at one of the living 2.5D sanctuaries.
 * - Strictly accepts ZERO raw worry text (Worry Fire stays 100% ephemeral on-device).
 * - Atomically stamps Journey Passport, grants one-time Discovery Bonus (+15 Sparks),
 *   grants capped routine Sparks (enforcing 40/day cap), and unlocks matching Keepsake.
 * - Fully idempotent by eventId and supports bounded 48h offline sync.
 */
export const recordJourneyRitual = mutation({
    args: {
        destinationId: destinationValidator,
        eventId: v.string(),
        timeZone: v.optional(v.string()),
        clientTimestamp: v.optional(v.number()),
        source: v.optional(v.union(v.literal("online"), v.literal("offline_sync"))),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        if (!isValidEventId(args.eventId)) {
            throw new ConvexError("Invalid ritual request ID.");
        }

        const nowMs = Date.now();
        const effectiveMs = resolveEffectiveTimestamp(
            nowMs,
            args.clientTimestamp,
            args.source
        );
        const tz = normalizeTimeZone(args.timeZone, "UTC");
        const localDate = toLocalDate(effectiveMs, tz);
        const destination = JOURNEY_DESTINATIONS[args.destinationId];

        // Strict idempotency check on the ritual's ledger eventId
        const existingRoutineLedger = await ctx.db
            .query("sparksLedger")
            .withIndex("by_user_event", (q) =>
                q.eq("userId", user.clerkId).eq("eventId", args.eventId)
            )
            .first();
        if (existingRoutineLedger) {
            const wallet = await getOrCreateWallet(ctx, user.clerkId, nowMs);
            return {
                replayed: true,
                destinationId: args.destinationId,
                localDate,
                routineSparksGranted: existingRoutineLedger.amount,
                discoverySparksGranted: 0,
                cappedToday: false,
                unlockedKeepsakeId: null,
                balance: wallet.balance,
            };
        }

        // 1. Update Journey Passport stamp & check one-time discovery bonus
        let discoverySparksGranted = 0;
        const existingStamp = await ctx.db
            .query("journeyPassport")
            .withIndex("by_user_destination", (q) =>
                q.eq("userId", user.clerkId).eq("destinationId", args.destinationId)
            )
            .first();

        if (existingStamp) {
            await ctx.db.patch(existingStamp._id, {
                visitCount: existingStamp.visitCount + 1,
                lastVisitedAt: effectiveMs,
            });
        } else {
            const awardDiscovery = destination.discoveryBonusEligible;
            await ctx.db.insert("journeyPassport", {
                userId: user.clerkId,
                destinationId: args.destinationId,
                visitCount: 1,
                firstVisitedAt: effectiveMs,
                lastVisitedAt: effectiveMs,
                discoveryBonusAwarded: awardDiscovery,
            });
            if (awardDiscovery) {
                const discoveryRes = await appendSparksEarn(ctx, {
                    userId: user.clerkId,
                    eventId: `disc_${args.destinationId}`,
                    activityType: "discover_destination",
                    amount: DISCOVERY_BONUS_SPARKS,
                    localDate,
                    reason: `Discovered ${destination.title}`,
                    referenceId: args.destinationId,
                    nowMs,
                });
                if (!discoveryRes.replayed) {
                    discoverySparksGranted = discoveryRes.granted;
                }
            }
        }

        // 2. Award capped routine Sparks (strictly capped at 40/day per localDate)
        const routineEarnedBefore = await computeRoutineEarnedForDate(
            ctx,
            user.clerkId,
            localDate
        );
        const capResult = computeCappedRoutineSparks({
            activityType: destination.activityType,
            routineEarnedToday: routineEarnedBefore,
        });

        let routineSparksGranted = 0;
        let balance = (await getOrCreateWallet(ctx, user.clerkId, nowMs)).balance;

        if (capResult.granted > 0) {
            const earnRes = await appendSparksEarn(ctx, {
                userId: user.clerkId,
                eventId: args.eventId,
                activityType: destination.activityType,
                amount: capResult.granted,
                localDate,
                reason: `${destination.ritualTitle} at ${destination.title}`,
                referenceId: args.destinationId,
                nowMs,
            });
            routineSparksGranted = earnRes.granted;
            balance = earnRes.balanceAfter;
        }

        // 3. Unlock matching symbolic Keepsake on first ritual (always free & earned)
        const unlockedKeepsakeId = await maybeAwardKeepsake(
            ctx,
            user.clerkId,
            destination.keepsakeId,
            nowMs
        );

        return {
            replayed: false,
            destinationId: args.destinationId,
            localDate,
            routineSparksGranted,
            discoverySparksGranted,
            cappedToday: capResult.capped,
            remainingRoutineToday: capResult.remainingToday,
            unlockedKeepsakeId,
            balance,
        };
    },
});

/**
 * Starts an idempotent Quiet Together / Focus Co-Presence timer session.
 */
export const startCoPresence = mutation({
    args: {
        destinationId: destinationValidator,
        plannedMinutes: v.number(),
        lowPowerMode: v.boolean(),
        eventId: v.string(),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        if (!isValidEventId(args.eventId)) {
            throw new ConvexError("Invalid co-presence session ID.");
        }
        if (!(ALLOWED_COPRESENCE_MINUTES as readonly number[]).includes(args.plannedMinutes)) {
            throw new ConvexError("Choose a 5, 15, 25, or 45 minute Quiet Together session.");
        }

        const existing = await ctx.db
            .query("coPresenceSessions")
            .withIndex("by_user_event", (q) =>
                q.eq("userId", user.clerkId).eq("eventId", args.eventId)
            )
            .first();
        if (existing) {
            return {
                sessionId: existing._id,
                status: existing.status,
                replayed: true,
            };
        }

        const nowMs = Date.now();
        const sessionId = await ctx.db.insert("coPresenceSessions", {
            userId: user.clerkId,
            eventId: args.eventId,
            destinationId: args.destinationId,
            plannedMinutes: args.plannedMinutes,
            completedSeconds: 0,
            lowPowerMode: args.lowPowerMode,
            status: "active",
            startedAt: nowMs,
        });

        return {
            sessionId,
            status: "active" as const,
            replayed: false,
        };
    },
});

/**
 * Completes (or gently ends early without guilt) a Quiet Together session.
 * Awards quiet_together Sparks if >= 60s elapsed (subject to 40/day cap) and unlocks
 * Quiet Starlight Bell keepsake on first 5+ min session.
 */
export const completeCoPresence = mutation({
    args: {
        sessionId: v.id("coPresenceSessions"),
        completedSeconds: v.number(),
        timeZone: v.optional(v.string()),
        finishEventId: v.string(),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        if (!isValidEventId(args.finishEventId)) {
            throw new ConvexError("Invalid completion event ID.");
        }

        const session = await ctx.db.get(args.sessionId);
        if (!session || session.userId !== user.clerkId) {
            throw new ConvexError("Quiet Together session not found.");
        }

        const nowMs = Date.now();
        if (session.status !== "active") {
            const wallet = await getOrCreateWallet(ctx, user.clerkId, nowMs);
            return {
                alreadyFinalized: true,
                status: session.status,
                sparksGranted: 0,
                unlockedKeepsakeId: null,
                balance: wallet.balance,
            };
        }

        const safeSeconds = Math.max(
            0,
            Math.min(session.plannedMinutes * 60 + 300, Math.round(args.completedSeconds))
        );
        const reachedGoal = safeSeconds >= session.plannedMinutes * 60;
        const nextStatus = reachedGoal ? "completed" : "ended_early";

        await ctx.db.patch(session._id, {
            completedSeconds: safeSeconds,
            status: nextStatus,
            endedAt: nowMs,
        });

        const tz = normalizeTimeZone(args.timeZone, "UTC");
        const localDate = toLocalDate(nowMs, tz);
        let sparksGranted = 0;
        let balance = (await getOrCreateWallet(ctx, user.clerkId, nowMs)).balance;

        if (safeSeconds >= 60) {
            const routineBefore = await computeRoutineEarnedForDate(
                ctx,
                user.clerkId,
                localDate
            );
            const cap = computeCappedRoutineSparks({
                activityType: "quiet_together",
                routineEarnedToday: routineBefore,
            });
            if (cap.granted > 0) {
                const earned = await appendSparksEarn(ctx, {
                    userId: user.clerkId,
                    eventId: args.finishEventId,
                    activityType: "quiet_together",
                    amount: cap.granted,
                    localDate,
                    reason: `Quiet Together (${Math.max(1, Math.round(safeSeconds / 60))} min)`,
                    referenceId: session.destinationId,
                    nowMs,
                });
                sparksGranted = earned.granted;
                balance = earned.balanceAfter;
            }
        }

        const unlockedKeepsakeId =
            safeSeconds >= 300
                ? await maybeAwardKeepsake(ctx, user.clerkId, "soft_starlight_bell", nowMs)
                : null;

        return {
            alreadyFinalized: false,
            status: nextStatus,
            sparksGranted,
            unlockedKeepsakeId,
            balance,
        };
    },
});

/**
 * Atomic earned-only Sparks spend for Kindred Boutique cosmetics.
 * - Server-derived pricing from BOUTIQUE_CATALOG (zero client-trusted costs).
 * - Strict eventId idempotency.
 * - Never allows negative balance and rejects duplicate ownership.
 */
export const redeemBoutiqueItem = mutation({
    args: {
        itemId: v.string(),
        eventId: v.string(),
        timeZone: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        if (!isValidEventId(args.eventId)) {
            throw new ConvexError("Invalid redemption request ID.");
        }

        const item = getBoutiqueItem(args.itemId);
        if (!item) {
            throw new ConvexError("That Boutique item doesn’t exist.");
        }

        const nowMs = Date.now();
        const existingLedger = await ctx.db
            .query("sparksLedger")
            .withIndex("by_user_event", (q) =>
                q.eq("userId", user.clerkId).eq("eventId", args.eventId)
            )
            .first();
        if (existingLedger) {
            return {
                replayed: true,
                itemId: item.id,
                sparksPaid: existingLedger.amount,
                balance: existingLedger.balanceAfter,
            };
        }

        const alreadyOwned = await ctx.db
            .query("boutiqueInventory")
            .withIndex("by_user_item", (q) =>
                q.eq("userId", user.clerkId).eq("itemId", item.id)
            )
            .first();
        if (alreadyOwned) {
            throw new ConvexError("You already have this cozy item in your collection.");
        }

        const wallet = await getOrCreateWallet(ctx, user.clerkId, nowMs);
        if (wallet.balance < item.sparksCost) {
            throw new ConvexError(
                `You need ${item.sparksCost} Sparks for ${item.title} (you have ${wallet.balance}). Sparks are earned naturally through calm rituals.`
            );
        }

        const nextBalance = wallet.balance - item.sparksCost;
        const tz = normalizeTimeZone(args.timeZone, "UTC");
        const localDate = toLocalDate(nowMs, tz);

        await ctx.db.patch(wallet._id, {
            balance: nextBalance,
            lifetimeSpent: wallet.lifetimeSpent + item.sparksCost,
            updatedAt: nowMs,
        });

        await ctx.db.insert("sparksLedger", {
            userId: user.clerkId,
            eventId: args.eventId,
            direction: "spend",
            activityType: "boutique_redemption",
            amount: item.sparksCost,
            signedDelta: -item.sparksCost,
            localDate,
            balanceAfter: nextBalance,
            reason: `Unlocked ${item.title}`,
            referenceId: item.id,
            ruleVersion: JOURNEYS_RULE_VERSION,
            createdAt: nowMs,
        });

        await ctx.db.insert("boutiqueInventory", {
            userId: user.clerkId,
            itemId: item.id,
            category: item.category,
            sparksPaid: item.sparksCost,
            equipped: false,
            acquiredAt: nowMs,
        });

        return {
            replayed: false,
            itemId: item.id,
            sparksPaid: item.sparksCost,
            balance: nextBalance,
        };
    },
});

/**
 * Equips or unequips an owned Boutique cosmetic item (at most one active per category).
 */
export const toggleEquipItem = mutation({
    args: {
        itemId: v.string(),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const owned = await ctx.db
            .query("boutiqueInventory")
            .withIndex("by_user_item", (q) =>
                q.eq("userId", user.clerkId).eq("itemId", args.itemId)
            )
            .first();
        if (!owned) {
            throw new ConvexError("Unlock this item with earned Sparks first.");
        }

        const nextEquipped = !owned.equipped;
        if (nextEquipped) {
            const allOwned = await ctx.db
                .query("boutiqueInventory")
                .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
                .collect();
            for (const other of allOwned) {
                if (other._id !== owned._id && other.category === owned.category && other.equipped) {
                    await ctx.db.patch(other._id, { equipped: false });
                }
            }
        }

        await ctx.db.patch(owned._id, { equipped: nextEquipped });
        return { itemId: owned.itemId, equipped: nextEquipped };
    },
});
