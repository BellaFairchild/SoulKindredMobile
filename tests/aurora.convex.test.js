import { afterEach, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api } from "../convex/_generated/api";
import { readFileSync } from "node:fs";
import { auroraEmotionForQuickMood, recentAuroraMoodPoints } from "../src/lib/auroraMood";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);
const tester = (t, subject) => t.withIdentity({ subject, email: subject + "@example.invalid" });
async function onboard(t, id) {
    const u = tester(t, id);
    await u.mutation(api.users.storeUser);
    await u.mutation(api.users.attestAdult);
    await u.mutation(api.users.completeOnboarding, { name: "QA", companion: { name: "Kindred" } });
    return u;
}
const args = { eventId: "aurora-event-1", timeZone: "UTC", emotion: "Calm", intensity: 3 };
afterEach(() => vi.useRealTimers());

test("Aurora save persists mood and daily progress atomically, without inventing Sparks", async () => {
    const t = setup();
    const a = await onboard(t, "aurora-a");
    const b = await onboard(t, "aurora-b");
    expect(await a.query(api.progress.getSummary, {})).toMatchObject({ userId: "aurora-a", lifetimeDays: 0 });
    expect(await a.query(api.journeys.getHubSummary, {})).toMatchObject({ userId: "aurora-a", wallet: { balance: 0 } });
    expect(await a.mutation(api.progress.recordAuroraCheckin, args)).toMatchObject({ saved: true, progressStatus: "recorded" });
    // Simulate the response being lost and retried concurrently, then a new session.
    await Promise.all([a.mutation(api.progress.recordAuroraCheckin, args), a.mutation(api.progress.recordAuroraCheckin, args)]);
    const reopened = tester(t, "aurora-a");
    expect(await reopened.query(api.reflections.recentMoods)).toMatchObject([{ emotion: "Calm", userId: "aurora-a", intensity: 3 }]);
    expect(await reopened.query(api.progress.getSummary, {})).toMatchObject({ lifetimeDays: 1, checkedInToday: true });
    expect(await reopened.query(api.journeys.getHubSummary, {})).toMatchObject({ wallet: { balance: 0 } });
    expect(await b.query(api.reflections.recentMoods)).toEqual([]);
    expect(await b.query(api.progress.getSummary, {})).toMatchObject({ userId: "aurora-b", lifetimeDays: 0 });
    expect(await b.query(api.journeys.getHubSummary, {})).toMatchObject({ userId: "aurora-b", wallet: { balance: 0 } });
    // The same identifier is scoped per user, not global.
    await b.mutation(api.progress.recordAuroraCheckin, args);
    expect(await b.query(api.reflections.recentMoods)).toHaveLength(1);
    expect(await reopened.query(api.reflections.recentMoods)).toHaveLength(1);
});

test("multiple intentional moods on the same day leave Days Together at one", async () => {
    const t = setup();
    const a = await onboard(t, "aurora-repeat");
    await a.mutation(api.progress.recordAuroraCheckin, args);
    await expect(a.mutation(api.progress.recordAuroraCheckin, {...args, emotion:"Sad"})).rejects.toThrow();
    expect(await a.mutation(api.progress.recordAuroraCheckin, {...args, eventId:"aurora-event-2", emotion:"Happy"})).toMatchObject({progressStatus:"already_checked_in"});
    expect(await a.query(api.reflections.recentMoods)).toHaveLength(2);
    expect(await a.query(api.progress.getSummary, {})).toMatchObject({lifetimeDays:1});
});

test("invalid and ineligible saves do not create mood or progress records", async () => {
    const t = setup();
    const a = await onboard(t, "aurora-invalid");
    await expect(a.mutation(api.progress.recordAuroraCheckin, {...args, intensity:0})).rejects.toThrow();
    await expect(t.mutation(api.progress.recordAuroraCheckin, args)).rejects.toThrow();
    const pending = tester(t, "aurora-pending");
    await pending.mutation(api.users.storeUser);
    await expect(pending.mutation(api.progress.recordAuroraCheckin, args)).rejects.toThrow();
    expect(await a.query(api.reflections.recentMoods)).toEqual([]);
    expect(await a.query(api.progress.getSummary, {})).toMatchObject({lifetimeDays:0});
});

test("opting out of gamification keeps private mood check-ins available", async () => {
    const t = setup();
    const a = await onboard(t, "aurora-opt-out");
    await a.mutation(api.progress.updatePreferences, {gamificationEnabled:false});
    expect(await a.mutation(api.progress.recordAuroraCheckin, args)).toMatchObject({saved:true, progressStatus:"disabled"});
    expect(await a.query(api.reflections.recentMoods)).toHaveLength(1);
    expect(await a.query(api.progress.getSummary, {})).toMatchObject({lifetimeDays:0, gamificationEnabled:false});
});

test("wellness chart never fabricates or pads mood records", () => {
    expect(recentAuroraMoodPoints([])).toEqual([]);
    expect(recentAuroraMoodPoints([{emotion:"Happy", timestamp:2}, {emotion:"Sad", timestamp:1}, {emotion:"unknown", timestamp:3}])).toEqual([{timestamp:1,value:0},{timestamp:2,value:4}]);
});

test("quick check-in labels map onto the validated Aurora mood API", () => {
    expect([0, 1, 2, 3, 4, 5].map(auroraEmotionForQuickMood)).toEqual(["Tired", "Happy", "Energized", "Calm", "Thoughtful", "Stressed"]);
    expect(auroraEmotionForQuickMood(6)).toBeUndefined();
});

test("Home and Wellness read account data and never seed demo Sparks or Days Together", () => {
    const home = readFileSync(new URL("../app/(drawer)/(tabs)/index.tsx", import.meta.url), "utf8");
    const wellness = readFileSync(new URL("../app/(drawer)/(tabs)/wellness.tsx", import.meta.url), "utf8");
    expect(home).toContain("useAuroraAccountData");
    expect(home).toContain("recordAuroraCheckin");
    expect(home).toContain("result?.saved");
    expect(home).not.toContain("completeDailyCheckIn");
    expect(home).not.toMatch(/sparks:\s*120|daysTogether:\s*7/);
    expect(wellness).toContain("useAuroraAccountData");
    expect(wellness).toContain("recentMoods");
    expect(wellness).toContain("key={userId");
    expect(wellness).not.toContain("useAppStore");
});

test("failed Aurora writes leave a new account at zero and do not leak across users", async () => {
    const t = setup();
    const a = await onboard(t, "aurora-fail-a");
    const b = await onboard(t, "aurora-fail-b");
    await expect(a.mutation(api.progress.recordAuroraCheckin, {...args, emotion:"Nope"})).rejects.toThrow();
    expect(await a.query(api.progress.getSummary, {})).toMatchObject({ userId: "aurora-fail-a", lifetimeDays: 0 });
    expect(await a.query(api.journeys.getHubSummary, {})).toMatchObject({ userId: "aurora-fail-a", wallet: { balance: 0 } });
    expect(await a.query(api.reflections.recentMoods)).toEqual([]);
    await a.mutation(api.progress.recordAuroraCheckin, args);
    expect(await b.query(api.reflections.recentMoods)).toEqual([]);
    expect(await b.query(api.progress.getSummary, {})).toMatchObject({ lifetimeDays: 0 });
    expect(await b.query(api.journeys.getHubSummary, {})).toMatchObject({ wallet: { balance: 0 } });
});

test("profile changes persist, remain account-specific, and invalid edits preserve saved name", async () => {
    const t = setup();
    const a = await onboard(t, "profile-a");
    const b = await onboard(t, "profile-b");
    await a.mutation(api.users.updateProfile, { name: "  Alex  " });
    expect(await tester(t, "profile-a").query(api.users.getUser)).toMatchObject({ name: "Alex", clerkId: "profile-a" });
    expect(await b.query(api.users.getUser)).toMatchObject({ name: "QA", clerkId: "profile-b" });
    await expect(a.mutation(api.users.updateProfile, { name: " " })).rejects.toThrow();
    await expect(t.mutation(api.users.updateProfile, { name: "Intruder" })).rejects.toThrow();
    expect(await a.query(api.users.getUser)).toMatchObject({ name: "Alex" });
});

test("active account screens no longer read prototype progress, profile, companion or vault state", () => {
    const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
    for (const path of ["src/components/nav/SoulDrawerContent.tsx", "app/(drawer)/profile.tsx", "app/(drawer)/companion.tsx", "app/(drawer)/vault.tsx"]) {
        const screen = read(path);
        expect(screen).toContain("useAuroraAccountData");
        expect(screen).not.toMatch(/useAppStore|useSoulKindred/);
    }
    expect(read("app/(drawer)/_layout.tsx")).toContain("profile.clerkId !== userId");
    expect(read("app/(drawer)/profile.tsx")).toContain("key={account.userId}");
    expect(read("app/(drawer)/profile.tsx")).toContain("await updateProfile");
    expect(read("src/components/beta/ProfileEditor.tsx")).toContain("result?.userId === account.userId");
    expect(read("app/(drawer)/vault.tsx")).not.toMatch(/paywall|slice\(0, 7\)/);
    expect(read("app/(drawer)/management.tsx")).toContain("if (!VOICE_ENABLED) return");
    for (const route of ["identity","personality","voice"]) {
        expect(read("app/settings/" + route + ".tsx")).toContain("<ProfileEditor companion");
    }
});
