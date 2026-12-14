import { afterEach, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";
import { dateInZone, normalizeZone } from "../convex/lib/progressDays";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);
const identity = (t, subject) => t.withIdentity({ subject, email: subject + "@example.invalid" });
async function onboard(t, subject) {
    const user = identity(t, subject);
    await user.mutation(api.users.storeUser);
    await user.mutation(api.users.attestAdult);
    await user.mutation(api.users.completeOnboarding, { name: "Tester" });
    return user;
}
const setTime = (s) => vi.setSystemTime(new Date(s));
const read = (u, deviceZone = "America/Vancouver") => u.query(api.progress.status, { deviceZone, refreshMinute: Math.floor(Date.now() / 60000) });
const say = (u, expectedDate, deviceZone = "America/Vancouver") => u.mutation(api.progress.sayHello, { deviceZone, expectedDate });

afterEach(() => vi.useRealTimers());

test("denies signed-out and not-yet-eligible users", async () => {
    const t = setup();
    await expect(read(t)).rejects.toThrow();
    const u = identity(t, "not_adult");
    await u.mutation(api.users.storeUser);
    await expect(say(u, "2026-12-14")).rejects.toThrow();
});

test("concurrent check-ins and later retries count once; totals are private and persist", async () => {
    vi.useFakeTimers();
    setTime("2026-12-14T18:01:00Z");
    const t = setup(), a = await onboard(t, "alpha"), b = await onboard(t, "bravo");
    expect(await read(a)).toMatchObject({ daysTogether: 0, checkedIn: false });
    const result = await Promise.all([say(a, "2026-12-14"), say(identity(t, "alpha"), "2026-12-14")]);
    expect(result.filter((x) => x.added)).toHaveLength(1);
    expect(await say(a, "2026-12-14")).toEqual({ daysTogether: 1, added: false });
    expect(await read(identity(t, "alpha"))).toMatchObject({ daysTogether: 1, checkedIn: true });
    expect(await read(b)).toMatchObject({ daysTogether: 0, checkedIn: false });
    await expect(a.mutation(api.progress.sayHello, { deviceZone: "UTC", expectedDate: "2026-12-14", userId: "bravo" })).rejects.toThrow();
});

test("local midnight controls credit; stale and future submissions cannot add days", async () => {
    vi.useFakeTimers();
    setTime("2026-12-15T07:59:00Z");
    const t = setup(), a = await onboard(t, "midnight");
    const zone = "America/Los_Angeles";
    expect(await say(a, "2026-12-14", zone)).toMatchObject({ daysTogether: 1 });
    setTime("2026-12-15T08:01:00Z");
    await expect(say(a, "2026-12-14", zone)).rejects.toThrow();
    await expect(say(a, "2026-12-16", zone)).rejects.toThrow();
    expect(await say(a, "2026-12-15", zone)).toMatchObject({ daysTogether: 2 });
});

test("a second device cannot change the stored time zone by travelling or resubmitting", async () => {
    vi.useFakeTimers();
    setTime("2026-12-15T02:00:00Z");
    const t = setup(), a = await onboard(t, "travel");
    await expect(say(a, "2026-12-14", "Bad/Zone")).rejects.toThrow();
    await say(a, "2026-12-14");
    expect(await read(a, "Asia/Tokyo")).toMatchObject({ timeZone: "America/Vancouver", localDate: "2026-12-14", daysTogether: 1 });
    await expect(say(a, "2026-12-15", "Asia/Tokyo")).rejects.toThrow();
});

test("local dates remain stable across skipped and repeated DST hours", () => {
    const zone = "America/Los_Angeles";
    expect(normalizeZone("+01:00")).toBeNull();
    for (const [stamp, date] of [
        ["2026-03-08T09:59:00Z", "2026-03-08"], ["2026-03-08T10:01:00Z", "2026-03-08"],
        ["2026-11-01T08:59:00Z", "2026-11-01"], ["2026-11-01T09:01:00Z", "2026-11-01"],
    ]) expect(dateInZone(Date.parse(stamp), zone)).toBe(date);
});

test("a lifetime milestone survives gaps without awarding Sparks", async () => {
    vi.useFakeTimers();
    const t = setup(), a = await onboard(t, "milestones");
    for (let i = 1; i <= 7; i++) {
        const day = "2026-12-0" + i;
        setTime(day + "T20:00:00Z");
        await say(a, day);
    }
    setTime("2026-12-20T20:00:00Z");
    expect(await read(a)).toMatchObject({
        daysTogether: 7, checkedIn: false, reachedMilestones: [{ id: "days-7-v1", days: 7 }], nextMilestone: { days: 30 },
    });
    expect(await t.run((ctx) => ctx.db.query("rewards").collect())).toEqual([]);
});

test("deletion purges progress, prevents writes while pending and leaves a control account intact", async () => {
    vi.useFakeTimers();
    setTime("2026-12-14T20:00:00Z");
    const t = setup(), a = await onboard(t, "remove"), b = await onboard(t, "keep");
    await say(a, "2026-12-14");
    await say(b, "2026-12-14");
    await t.run(async (ctx) => {
        const user = await ctx.db.query("users").withIndex("by_clerkId", q => q.eq("clerkId", "remove")).unique();
        await ctx.db.patch(user._id, { deletionPending: true });
    });
    await expect(say(a, "2026-12-14")).rejects.toThrow();
    await expect(read(a)).rejects.toThrow();
    await t.mutation(internal.account.purge, { userId: "remove" });
    const history = await t.run((ctx) => ctx.db.query("dailyCheckins").collect());
    const progress = await t.run((ctx) => ctx.db.query("userProgress").collect());
    expect(history.map((r) => r.userId)).toEqual(["keep"]);
    expect(progress.map((r) => r.userId)).toEqual(["keep"]);
    expect(await read(b)).toMatchObject({ daysTogether: 1 });
});
