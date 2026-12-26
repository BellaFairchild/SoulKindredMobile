import { afterEach, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";
import {
    computeCappedRoutineSparks,
    DAILY_ROUTINE_SPARKS_CAP,
    DISCOVERY_BONUS_SPARKS,
    JOURNEY_DESTINATION_IDS,
} from "../convex/lib/journeys";
import {
    SANCTUARY_MANIFESTS,
    validateSceneManifest,
} from "../src/sanctuary/sceneManifest";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);
const tester = (t, subject) => t.withIdentity({ subject, email: subject + "@example.invalid" });

const setupUser = async (user, name = "Alex") => {
    await user.mutation(api.users.storeUser);
    await user.mutation(api.users.attestAdult);
    await user.mutation(api.companions.completeCreator, {
        userName: name,
        name: "Kindred",
        appearancePresetId: "hearthlight",
        voiceProfileId: "inworld_serenity",
        personaPreset: "Best Friend",
        memoryConsent: true,
    });
    return await user.mutation(api.conversations.getOrCreate);
};

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
});

test("all 5 SceneManifest sanctuaries validate with static fallback and routine Sparks cap works", () => {
    for (const id of JOURNEY_DESTINATION_IDS) {
        const manifest = SANCTUARY_MANIFESTS[id];
        expect(manifest).toBeTruthy();
        expect(manifest.hasStaticFallback).toBe(true);
        expect(validateSceneManifest(manifest)).toEqual({ ok: true });
    }

    expect(
        computeCappedRoutineSparks({ activityType: "journey_together", routineEarnedToday: 35 })
    ).toEqual({
        granted: 5,
        capped: true,
        remainingToday: 0,
    });
    expect(
        computeCappedRoutineSparks({ activityType: "quiet_together", routineEarnedToday: 40 })
    ).toEqual({
        granted: 0,
        capped: true,
        remainingToday: 0,
    });
});

test("earned-only Sparks ledger enforces 40/day routine cap, one-time discovery bonuses, idempotency, and 48h offline sync", async () => {
    const t = setup();
    const user = tester(t, "user_sparks_earn");
    await setupUser(user, "Sora");

    // 1. First visit to Reflection Lake: +15 discovery + 10 routine = 25 Sparks + Smooth Lake Pebble
    const r1 = await user.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "reflection_lake",
        eventId: "evt_lake_first_1",
        timeZone: "America/Toronto",
    });
    expect(r1.replayed).toBe(false);
    expect(r1.discoverySparksGranted).toBe(DISCOVERY_BONUS_SPARKS);
    expect(r1.routineSparksGranted).toBe(10);
    expect(r1.unlockedKeepsakeId).toBe("smooth_lake_pebble");
    expect(r1.balance).toBe(25);

    // Exact eventId replay is strictly idempotent (no duplicate Sparks or stamp inflation)
    const r1Replay = await user.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "reflection_lake",
        eventId: "evt_lake_first_1",
        timeZone: "America/Toronto",
    });
    expect(r1Replay.replayed).toBe(true);
    expect(r1Replay.balance).toBe(25);

    // 2. First visit to Worry Fire: +15 discovery + 10 routine (20 routine today) + Warm Hearth Ember
    const r2 = await user.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "worry_fire",
        eventId: "evt_fire_first_1",
        timeZone: "America/Toronto",
    });
    expect(r2.discoverySparksGranted).toBe(15);
    expect(r2.routineSparksGranted).toBe(10);
    expect(r2.unlockedKeepsakeId).toBe("warm_ember_ash");
    expect(r2.balance).toBe(50);

    // 3. Two more routine rituals reach exact 40/day routine cap (+10 + 10 = 40 routine today, balance 70)
    const r3 = await user.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "reflection_lake",
        eventId: "evt_lake_second_2",
        timeZone: "America/Toronto",
    });
    expect(r3.discoverySparksGranted).toBe(0); // Discovery bonus is strictly one-time
    expect(r3.routineSparksGranted).toBe(10);

    const r4 = await user.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "worry_fire",
        eventId: "evt_fire_second_2",
        timeZone: "America/Toronto",
    });
    expect(r4.routineSparksGranted).toBe(10);
    expect(r4.remainingRoutineToday).toBe(0);

    // 4. Further ritual on same day grants 0 routine Sparks (capped at 40/day),
    //    but discovering Serenity Garden still grants its one-time +15 discovery bonus and Pressed Fern Leaf keepsake!
    const r5 = await user.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "serenity_garden",
        eventId: "evt_garden_capped_1",
        timeZone: "America/Toronto",
    });
    expect(r5.routineSparksGranted).toBe(0);
    expect(r5.cappedToday).toBe(true);
    expect(r5.discoverySparksGranted).toBe(15);
    expect(r5.unlockedKeepsakeId).toBe("pressed_fern_leaf");

    // 5. Bounded 48h offline sync works for yesterday's localDate, while >48h stale sync is rejected
    const yesterdayMs = Date.now() - 26 * 60 * 60 * 1000;
    const offlineOk = await user.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "companion_cabin",
        eventId: "evt_offline_26h_ok",
        timeZone: "America/Toronto",
        clientTimestamp: yesterdayMs,
        source: "offline_sync",
    });
    expect(offlineOk.routineSparksGranted).toBe(8);

    const staleMs = Date.now() - 60 * 60 * 60 * 1000;
    await expect(
        user.mutation(api.journeys.recordJourneyRitual, {
            destinationId: "companion_cabin",
            eventId: "evt_offline_60h_fail",
            timeZone: "America/Toronto",
            clientTimestamp: staleMs,
            source: "offline_sync",
        })
    ).rejects.toThrow(/48-hour/i);

    const summary = await user.query(api.journeys.getHubSummary, {
        timeZone: "America/Toronto",
    });
    expect(summary.wallet.routineEarnedToday).toBe(DAILY_ROUTINE_SPARKS_CAP);
    expect(summary.wallet.remainingRoutineToday).toBe(0);
    expect(summary.passport.visitedCount).toBe(4);
});

test("Kindred Boutique spend is atomic, never negative, idempotent, and equips one item per category", async () => {
    const t = setup();
    const user = tester(t, "user_boutique_spend");
    await setupUser(user, "Kai");

    // Cannot spend when balance is 0 (never negative)
    await expect(
        user.mutation(api.journeys.redeemBoutiqueItem, {
            itemId: "lantern_amber",
            eventId: "evt_spend_zero_1",
        })
    ).rejects.toThrow(/need 30 Sparks/i);

    // Earn 50 Sparks via two discovery + ritual sessions (Reflection Lake + Worry Fire)
    await user.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "reflection_lake",
        eventId: "evt_b_earn_1",
        timeZone: "UTC",
    });
    await user.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "worry_fire",
        eventId: "evt_b_earn_2",
        timeZone: "UTC",
    });

    // Redeem Amber Hearth Lantern (30 Sparks) -> balance becomes 20
    const buy1 = await user.mutation(api.journeys.redeemBoutiqueItem, {
        itemId: "lantern_amber",
        eventId: "evt_buy_lantern_1",
        timeZone: "UTC",
    });
    expect(buy1.replayed).toBe(false);
    expect(buy1.sparksPaid).toBe(30);
    expect(buy1.balance).toBe(20);

    // Replay same eventId returns idempotently without charging twice
    const buy1Replay = await user.mutation(api.journeys.redeemBoutiqueItem, {
        itemId: "lantern_amber",
        eventId: "evt_buy_lantern_1",
        timeZone: "UTC",
    });
    expect(buy1Replay.replayed).toBe(true);
    expect(buy1Replay.balance).toBe(20);

    // Duplicate purchase with a new eventId is rejected
    await expect(
        user.mutation(api.journeys.redeemBoutiqueItem, {
            itemId: "lantern_amber",
            eventId: "evt_buy_lantern_dup",
            timeZone: "UTC",
        })
    ).rejects.toThrow(/already have/i);

    // Overspending remaining 20 Sparks on a 40-Spark item is rejected (never negative)
    await expect(
        user.mutation(api.journeys.redeemBoutiqueItem, {
            itemId: "tea_kettle_clay",
            eventId: "evt_buy_kettle_fail",
            timeZone: "UTC",
        })
    ).rejects.toThrow(/need 40 Sparks/i);

    // Equip lantern, earn 25 more Sparks, buy second room_decor item, equip it -> unequips first
    const eq1 = await user.mutation(api.journeys.toggleEquipItem, { itemId: "lantern_amber" });
    expect(eq1.equipped).toBe(true);

    await user.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "serenity_garden",
        eventId: "evt_b_earn_3",
        timeZone: "UTC",
    });
    await user.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "resting_room",
        eventId: "evt_b_earn_4",
        timeZone: "UTC",
    });

    await user.mutation(api.journeys.redeemBoutiqueItem, {
        itemId: "tea_kettle_clay",
        eventId: "evt_buy_kettle_ok",
        timeZone: "UTC",
    });
    await user.mutation(api.journeys.toggleEquipItem, { itemId: "tea_kettle_clay" });

    const hub = await user.query(api.journeys.getHubSummary, { timeZone: "UTC" });
    const lantern = hub.boutique.find((i) => i.id === "lantern_amber");
    const kettle = hub.boutique.find((i) => i.id === "tea_kettle_clay");
    expect(lantern?.equipped).toBe(false);
    expect(kettle?.equipped).toBe(true);
    expect(hub.wallet.balance).toBeGreaterThanOrEqual(0);
    expect(hub.wallet.lifetimeSpent).toBe(70);
});

test("Quiet Together co-presence, Keepsakes, distress guard, cross-user isolation, and account deletion purge work cleanly", async () => {
    const t = setup();
    const userA = tester(t, "user_copresence_a");
    const userB = tester(t, "user_copresence_b");
    const convA = await setupUser(userA, "Morgan");
    await setupUser(userB, "Riley");

    // Start a 15-min battery-saver Quiet Together session
    const started = await userA.mutation(api.journeys.startCoPresence, {
        destinationId: "resting_room",
        plannedMinutes: 15,
        lowPowerMode: true,
        eventId: "evt_cp_start_1",
    });
    expect(started.status).toBe("active");

    // Cross-user isolation: User B cannot complete User A's session
    await expect(
        userB.mutation(api.journeys.completeCoPresence, {
            sessionId: started.sessionId,
            completedSeconds: 900,
            timeZone: "UTC",
            finishEventId: "evt_cp_steal_1",
        })
    ).rejects.toThrow(/not found/i);

    // User A completes 15-min session -> earns +12 Sparks + Quiet Starlight Bell keepsake
    const finished = await userA.mutation(api.journeys.completeCoPresence, {
        sessionId: started.sessionId,
        completedSeconds: 900,
        timeZone: "UTC",
        finishEventId: "evt_cp_end_1",
    });
    expect(finished.status).toBe("completed");
    expect(finished.sparksGranted).toBe(12);
    expect(finished.unlockedKeepsakeId).toBe("soft_starlight_bell");

    const duplicateFinish = await userA.mutation(api.journeys.completeCoPresence, {
        sessionId: started.sessionId,
        completedSeconds: 900,
        timeZone: "UTC",
        finishEventId: "evt_cp_end_dup_1",
    });
    expect(duplicateFinish.alreadyFinalized).toBe(true);
    expect(duplicateFinish.sparksGranted).toBe(0);
    expect(duplicateFinish.unlockedKeepsakeId).toBe(null);
    const hubAfterDup = await userA.query(api.journeys.getHubSummary, { timeZone: "UTC" });
    expect(hubAfterDup.wallet.balance).toBe(finished.balance);

    // Distress guard: safetyFlags on conversation suppresses Boutique prompts
    await t.run(async (ctx) => {
        await ctx.db.patch(convA, { safetyFlags: ["self_harm"] });
    });
    const hubDistress = await userA.query(api.journeys.getHubSummary, { timeZone: "UTC" });
    expect(hubDistress.suppressBoutiquePrompts).toBe(true);

    // Seed ritual + purchase, then verify account deletion purges all 6 Phase 6 tables
    await userA.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "reflection_lake",
        eventId: "evt_purge_lake_1",
        timeZone: "UTC",
    });
    await userA.mutation(api.journeys.redeemBoutiqueItem, {
        itemId: "lantern_amber",
        eventId: "evt_purge_buy_1",
        timeZone: "UTC",
    });

    await t.run(async (ctx) => {
        const u = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", "user_copresence_a"))
            .first();
        await ctx.db.patch(u._id, { deletionPending: true });
    });
    await t.mutation(internal.account.purge, { userId: "user_copresence_a" });
    await t.mutation(internal.account.purge, { userId: "user_copresence_a" });

    const left = await t.run(async (ctx) => ({
        ledger: await ctx.db
            .query("sparksLedger")
            .withIndex("by_userId", (q) => q.eq("userId", "user_copresence_a"))
            .collect(),
        wallets: await ctx.db
            .query("sparksWallets")
            .withIndex("by_userId", (q) => q.eq("userId", "user_copresence_a"))
            .collect(),
        passport: await ctx.db
            .query("journeyPassport")
            .withIndex("by_userId", (q) => q.eq("userId", "user_copresence_a"))
            .collect(),
        keepsakes: await ctx.db
            .query("userKeepsakes")
            .withIndex("by_userId", (q) => q.eq("userId", "user_copresence_a"))
            .collect(),
        boutique: await ctx.db
            .query("boutiqueInventory")
            .withIndex("by_userId", (q) => q.eq("userId", "user_copresence_a"))
            .collect(),
        copresence: await ctx.db
            .query("coPresenceSessions")
            .withIndex("by_userId", (q) => q.eq("userId", "user_copresence_a"))
            .collect(),
    }));

    expect(left.ledger).toHaveLength(0);
    expect(left.wallets).toHaveLength(0);
    expect(left.passport).toHaveLength(0);
    expect(left.keepsakes).toHaveLength(0);
    expect(left.boutique).toHaveLength(0);
    expect(left.copresence).toHaveLength(0);
});
