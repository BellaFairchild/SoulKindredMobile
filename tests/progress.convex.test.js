import { afterEach, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api } from "../convex/_generated/api";
import { toLocalDate } from "../convex/lib/progress";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);
const tester = (t, subject) => t.withIdentity({ subject, email: subject + "@example.invalid" });

const onboard = async (user, name = "Tester") => {
    await user.mutation(api.users.storeUser);
    await user.mutation(api.users.attestAdult);
    await user.mutation(api.users.completeOnboarding, {
        name,
        companion: { name: "Kindred", personaPreset: "Warm" },
    });
};

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
});

test("progress endpoints require verified onboarded user and isolate accounts", async () => {
    const t = setup();
    const unonboarded = tester(t, "user_unonboarded");
    await unonboarded.mutation(api.users.storeUser);
    await expect(unonboarded.query(api.progress.getSummary, {})).rejects.toThrow();
    await expect(
        unonboarded.mutation(api.progress.recordCheckin, { eventId: "evt_unonboarded_1" })
    ).rejects.toThrow();

    const userA = tester(t, "user_prog_a");
    const userB = tester(t, "user_prog_b");
    await onboard(userA, "Alice");
    await onboard(userB, "Bob");

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-01T18:00:00Z"));
    const resA = await userA.mutation(api.progress.recordCheckin, {
        eventId: "evt_alice_day1",
        timeZone: "America/Vancouver",
    });
    expect(resA.status).toBe("recorded");
    expect(resA.summary.lifetimeDays).toBe(1);
    expect(resA.summary.entitlements).toMatchObject({
        tier: "free",
        active: false,
        entitlementsEnabled: false,
        sparksEnabled: false,
    });

    const summaryB = await userB.query(api.progress.getSummary, { timeZone: "America/Vancouver" });
    expect(summaryB.lifetimeDays).toBe(0);
    expect(summaryB.checkedInToday).toBe(false);
    expect(summaryB.unlockedMilestones).toEqual([]);
});

test("duplicate eventId and multi-device same-day check-ins are deduplicated", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-05T20:00:00Z"));

    const t = setup();
    const user = tester(t, "user_dedupe");
    await onboard(user);

    const first = await user.mutation(api.progress.recordCheckin, {
        eventId: "evt_device1_day1",
        timeZone: "America/Toronto",
    });
    expect(first.status).toBe("recorded");
    expect(first.summary.lifetimeDays).toBe(1);
    expect(first.newlyUnlocked.map((m) => m.milestoneId)).toEqual(["days_1"]);

    // Replay same eventId (retry)
    const replay = await user.mutation(api.progress.recordCheckin, {
        eventId: "evt_device1_day1",
        timeZone: "America/Toronto",
    });
    expect(replay.status).toBe("duplicate_event");
    expect(replay.summary.lifetimeDays).toBe(1);
    expect(replay.newlyUnlocked).toEqual([]);

    // Second device on the same local day
    const secondDevice = await user.mutation(api.progress.recordCheckin, {
        eventId: "evt_device2_day1",
        timeZone: "America/Toronto",
    });
    expect(secondDevice.status).toBe("already_checked_in");
    expect(secondDevice.summary.lifetimeDays).toBe(1);
    expect(secondDevice.newlyUnlocked).toEqual([]);

    const milestones = await user.query(api.progress.listMilestones, {});
    expect(milestones.filter((m) => m.unlocked).map((m) => m.id)).toEqual(["days_1"]);
});

test("midnight crossing and DST transitions in IANA timezone advance days accurately", async () => {
    vi.useFakeTimers();
    const tz = "America/Vancouver";
    const t = setup();
    const user = tester(t, "user_dst");
    await onboard(user);

    // 2026-03-07 23:55 PST (UTC-8) -> 2026-03-08 07:55 UTC
    vi.setSystemTime(new Date("2026-03-08T07:55:00Z"));
    expect(toLocalDate(Date.now(), tz)).toBe("2026-03-07");
    const day1 = await user.mutation(api.progress.recordCheckin, {
        eventId: "evt_dst_pre_midnight",
        timeZone: tz,
    });
    expect(day1.localDate).toBe("2026-03-07");

    // 10 minutes later: 2026-03-08 00:05 PST (same tz, DST spring-forward morning)
    vi.setSystemTime(new Date("2026-03-08T08:05:00Z"));
    expect(toLocalDate(Date.now(), tz)).toBe("2026-03-08");
    const day2 = await user.mutation(api.progress.recordCheckin, {
        eventId: "evt_dst_post_midnight",
        timeZone: tz,
    });
    expect(day2.status).toBe("recorded");
    expect(day2.localDate).toBe("2026-03-08");
    expect(day2.summary.lifetimeDays).toBe(2);
    expect(day2.summary.currentStreak).toBe(2);

    // Next morning after spring-forward (UTC-7): 2026-03-09 09:00 PDT -> 16:00 UTC
    vi.setSystemTime(new Date("2026-03-09T16:00:00Z"));
    const day3 = await user.mutation(api.progress.recordCheckin, {
        eventId: "evt_dst_day3",
        timeZone: tz,
    });
    expect(day3.status).toBe("recorded");
    expect(day3.localDate).toBe("2026-03-09");
    expect(day3.summary.lifetimeDays).toBe(3);
    expect(day3.summary.currentStreak).toBe(3);
    expect(day3.newlyUnlocked.map((m) => m.milestoneId)).toEqual(["days_3"]);
});

test("Rest Mode freezes streak without counting rest days as lifetime days, and missed unpaused day resets only current streak", async () => {
    vi.useFakeTimers();
    const tz = "America/Vancouver";
    const t = setup();
    const user = tester(t, "user_rest");
    await onboard(user);

    // Day 1 (Mar 1) & Day 2 (Mar 2)
    vi.setSystemTime(new Date("2026-03-01T19:00:00Z"));
    await user.mutation(api.progress.recordCheckin, { eventId: "evt_rest_d1", timeZone: tz });

    vi.setSystemTime(new Date("2026-03-02T19:00:00Z"));
    await user.mutation(api.progress.recordCheckin, { eventId: "evt_rest_d2", timeZone: tz });

    // Enable free Rest Mode on Day 2 evening
    const restOn = await user.mutation(api.progress.setRestMode, { active: true, timeZone: tz });
    expect(restOn.restModeActive).toBe(true);

    // Skip Day 3 (Mar 3) and Day 4 (Mar 4). Check status on Mar 4:
    // lifetimeDays stays 2 (rest days never count as lifetime days), streak stays frozen at 2!
    vi.setSystemTime(new Date("2026-03-04T19:00:00Z"));
    const duringRest = await user.query(api.progress.getSummary, { timeZone: tz });
    expect(duringRest.lifetimeDays).toBe(2);
    expect(duringRest.currentStreak).toBe(2);
    expect(duringRest.restModeActive).toBe(true);

    // Return on Day 5 (Mar 5), leave Rest Mode, and check in: streak continues to 3!
    vi.setSystemTime(new Date("2026-03-05T19:00:00Z"));
    const restOff = await user.mutation(api.progress.setRestMode, { active: false, timeZone: tz });
    expect(restOff.restModeActive).toBe(false);

    const day5 = await user.mutation(api.progress.recordCheckin, { eventId: "evt_rest_d5", timeZone: tz });
    expect(day5.summary.lifetimeDays).toBe(3);
    expect(day5.summary.currentStreak).toBe(3);
    expect(day5.summary.bestStreak).toBe(3);
    expect(day5.newlyUnlocked.map((m) => m.milestoneId)).toEqual(["days_3"]);

    // Skip Day 6 (Mar 6) WITHOUT Rest Mode, return Day 7 (Mar 7):
    // Lifetime days keeps growing (4), currentStreak resets to 1, bestStreak stays 3.
    vi.setSystemTime(new Date("2026-03-07T19:00:00Z"));
    const day7 = await user.mutation(api.progress.recordCheckin, { eventId: "evt_rest_d7", timeZone: tz });
    expect(day7.summary.lifetimeDays).toBe(4);
    expect(day7.summary.currentStreak).toBe(1);
    expect(day7.summary.bestStreak).toBe(3);
});

test("timezone change cooldown prevents rapid forward-hopping double award while preserving legitimate travel", async () => {
    vi.useFakeTimers();
    const t = setup();
    const user = tester(t, "user_travel");
    await onboard(user);

    // Check in at 2026-03-10 14:00 UTC -> 2026-03-10 07:00 in America/Los_Angeles
    vi.setSystemTime(new Date("2026-03-10T14:00:00Z"));
    const first = await user.mutation(api.progress.recordCheckin, {
        eventId: "evt_travel_la",
        timeZone: "America/Los_Angeles",
    });
    expect(first.status).toBe("recorded");
    expect(first.localDate).toBe("2026-03-10");

    // 10 minutes later, hop to Pacific/Kiritimati (UTC+14 -> 2026-03-11 04:10) -> blocked by travel cooldown
    vi.setSystemTime(new Date("2026-03-10T14:10:00Z"));
    const hop = await user.mutation(api.progress.recordCheckin, {
        eventId: "evt_travel_hop",
        timeZone: "Pacific/Kiritimati",
    });
    expect(hop.status).toBe("travel_cooldown");
    expect(hop.summary.lifetimeDays).toBe(1);

    // 14 hours later (legitimate flight/day progression), checking in succeeds cleanly
    vi.setSystemTime(new Date("2026-03-11T04:00:00Z"));
    const arrived = await user.mutation(api.progress.recordCheckin, {
        eventId: "evt_travel_arrived",
        timeZone: "Pacific/Kiritimati",
    });
    expect(arrived.status).toBe("recorded");
    expect(arrived.summary.lifetimeDays).toBe(2);
});

test("offline sync accepts bounded 48h history, rejects future/stale events, and stays idempotent", async () => {
    vi.useFakeTimers();
    const tz = "America/Toronto";
    const now = new Date("2026-03-15T18:00:00Z").getTime();
    vi.setSystemTime(now);

    const t = setup();
    const user = tester(t, "user_offline");
    await onboard(user);

    const events = [
        { eventId: "evt_off_stale_1", clientTimestamp: now - 50 * 60 * 60 * 1000, timeZone: tz }, // >48h stale
        { eventId: "evt_off_valid_1", clientTimestamp: now - 30 * 60 * 60 * 1000, timeZone: tz }, // Mar 14
        { eventId: "evt_off_valid_2", clientTimestamp: now - 2 * 60 * 60 * 1000, timeZone: tz },  // Mar 15
        { eventId: "evt_off_future1", clientTimestamp: now + 15 * 60 * 1000, timeZone: tz },      // future
    ];

    const synced = await user.mutation(api.progress.syncOfflineCheckins, { events, expectedAccount: "user_offline" });
    expect(synced.results).toEqual([
        { eventId: "evt_off_stale_1", status: "rejected_stale" },
        { eventId: "evt_off_valid_1", status: "recorded", localDate: "2026-03-14" },
        { eventId: "evt_off_valid_2", status: "recorded", localDate: "2026-03-15" },
        { eventId: "evt_off_future1", status: "rejected_future" },
    ]);
    expect(synced.summary.lifetimeDays).toBe(2);
    expect(synced.summary.currentStreak).toBe(2);
    expect(synced.newlyUnlocked.map((m) => m.milestoneId)).toEqual(["days_1"]);

    // Replay same offline batch: no double counts
    const replay = await user.mutation(api.progress.syncOfflineCheckins, { events, expectedAccount: "user_offline" });
    expect(replay.results.find((r) => r.eventId === "evt_off_valid_1")?.status).toBe("duplicate_event");
    expect(replay.summary.lifetimeDays).toBe(2);
});

test("preferences validate bounds and account deletion purges all progress tables", async () => {
    vi.useFakeTimers();
    vi.stubEnv("CLERK_SECRET_KEY", "test-only");
    const clerk = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", clerk);
    vi.setSystemTime(new Date("2026-03-20T18:00:00Z"));

    const t = setup();
    const doomed = tester(t, "user_prog_delete");
    const keeper = tester(t, "user_prog_keep");
    await onboard(doomed, "Doomed");
    await onboard(keeper, "Keeper");

    await doomed.mutation(api.progress.recordCheckin, { eventId: "evt_del_day1", timeZone: "UTC" });
    await keeper.mutation(api.progress.recordCheckin, { eventId: "evt_keep_day1", timeZone: "UTC" });

    const updated = await doomed.mutation(api.progress.updatePreferences, {
        showStreak: false,
        gamificationEnabled: false,
        weeklyGoal: 5,
    });
    expect(updated.showStreak).toBe(false);
    expect(updated.gamificationEnabled).toBe(false);
    expect(updated.weeklyGoal).toBe(5);
    await expect(doomed.mutation(api.progress.updatePreferences, { weeklyGoal: 0 })).rejects.toThrow();
    await expect(doomed.mutation(api.progress.updatePreferences, { weeklyGoal: 8 })).rejects.toThrow();
    await expect(
        doomed.mutation(api.progress.updatePreferences, { timeZone: "Not/A_Zone" })
    ).rejects.toThrow();

    await doomed.mutation(api.account.requestDeletion);
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const remainingCheckins = await t.run(async (ctx) => await ctx.db.query("dailyCheckins").collect());
    const remainingProgress = await t.run(async (ctx) => await ctx.db.query("userProgress").collect());
    const remainingMilestones = await t.run(async (ctx) => await ctx.db.query("userMilestones").collect());

    expect(remainingCheckins.map((r) => r.userId)).toEqual(["user_prog_keep"]);
    expect(remainingProgress.map((r) => r.userId)).toEqual(["user_prog_keep"]);
    expect(remainingMilestones.map((r) => r.userId)).toEqual(["user_prog_keep"]);
});

test("offline sync and new direct check-ins respect a server-side gamification opt-out", async () => {
    const t = setup();
    const user = tester(t, "user_offline_disabled");
    await onboard(user);
    await user.mutation(api.progress.updatePreferences, { gamificationEnabled: false });
    await expect(user.mutation(api.progress.syncOfflineCheckins, { events: [
        { eventId: "evt_disabled_offline", clientTimestamp: Date.now(), timeZone: "UTC" }
    ], expectedAccount: "user_offline_disabled" })).rejects.toThrow();
    await expect(user.mutation(api.progress.recordCheckin, {
        eventId: "evt_disabled_online", timeZone: "UTC"
    })).rejects.toThrow();
    expect((await user.query(api.progress.getSummary, {})).lifetimeDays).toBe(0);
});
