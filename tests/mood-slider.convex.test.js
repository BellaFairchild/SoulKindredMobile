import { expect, test } from "vitest";
import { convexTest } from "convex-test";
import { readFileSync } from "node:fs";
import schema from "../convex/schema";
import { api } from "../convex/_generated/api";
import {
  AURORA_EMOTIONS,
  DEFAULT_MOOD_INDEX,
  auroraEmotionForQuickMood,
  latestMappedMood,
  latestMappedCheckinToday,
  latestMappedMoodToday,
  mapMoodToCanonical,
  recentAuroraMoodPoints,
  shouldAnimateMoodChange,
  sliderNeighborIndex,
  stepMoodIndex,
} from "../src/lib/auroraMood";
import {
  applyConfirmedMoodSave,
  beginMoodSave,
  confirmMoodSave,
  createMoodCheckinState,
  isolateMoodCheckinState,
  reconcileConfirmedMood,
  syncMoodCheckinFromHistory,
  visibleMoodNotice,
  visibleMoodReward,
} from "../src/lib/moodCheckin";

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

test("canonical slider order is the six Bella moods centered on Calm", () => {
  expect([...AURORA_EMOTIONS]).toEqual(["Tired", "Happy", "Energized", "Calm", "Thoughtful", "Stressed"]);
  expect(DEFAULT_MOOD_INDEX).toBe(3);
  expect(AURORA_EMOTIONS[DEFAULT_MOOD_INDEX]).toBe("Calm");
  expect([0, 1, 2, 3, 4, 5].map(auroraEmotionForQuickMood)).toEqual([...AURORA_EMOTIONS]);
});

test("legacy saved moods map onto the canonical six without disappearing", () => {
  expect(mapMoodToCanonical("Sad")).toBe("Stressed");
  expect(mapMoodToCanonical("Neutral")).toBe("Calm");
  expect(mapMoodToCanonical("Inspired")).toBe("Energized");
  expect(mapMoodToCanonical("Calm")).toBe("Calm");
  expect(mapMoodToCanonical("Happy")).toBe("Happy");
  expect(mapMoodToCanonical("unknown")).toBeUndefined();
  expect(recentAuroraMoodPoints([
    { emotion: "Sad", timestamp: 1 },
    { emotion: "Neutral", timestamp: 2 },
    { emotion: "Inspired", timestamp: 3 },
    { emotion: "Tired", timestamp: 4 },
  ])).toEqual([
    { timestamp: 1, value: 0 },
    { timestamp: 2, value: 2 },
    { timestamp: 3, value: 5 },
    { timestamp: 4, value: 1 },
  ]);
  expect(latestMappedMood([{ emotion: "Sad", timestamp: 9 }])).toBe("Stressed");
  const noonUtc = Date.UTC(2026, 11, 26, 12, 0, 0);
  expect(latestMappedMoodToday([{ emotion: "Calm", timestamp: noonUtc - 36 * 60 * 60 * 1000 }], "UTC", noonUtc)).toBeUndefined();
  expect(latestMappedMoodToday([{ emotion: "Happy", timestamp: noonUtc }], "UTC", noonUtc)).toBe("Happy");
  expect(latestMappedCheckinToday([{ emotion: "Calm", timestamp: noonUtc }], "UTC", noonUtc)).toBeUndefined();
  expect(latestMappedCheckinToday([{ emotion: "Calm", timestamp: noonUtc, checkinEventId: "evt-1" }], "UTC", noonUtc)).toBe("Calm");
});

test("slider arrows, dots, side capsules, and reduced motion stay deterministic", () => {
  expect(stepMoodIndex(3, -1)).toBe(2);
  expect(stepMoodIndex(3, 1)).toBe(4);
  expect(stepMoodIndex(0, -1)).toBe(5);
  expect(stepMoodIndex(5, 1)).toBe(0);
  expect(sliderNeighborIndex(3, -1)).toBe(2);
  expect(sliderNeighborIndex(3, 1)).toBe(4);
  expect(sliderNeighborIndex(3, -2)).toBe(1);
  expect(sliderNeighborIndex(3, 2)).toBe(5);
  expect(shouldAnimateMoodChange(true)).toBe(false);
  expect(shouldAnimateMoodChange(false)).toBe(true);
  const slider = readFileSync(new URL("../src/components/mood/MoodCheckInSlider.tsx", import.meta.url), "utf8");
  expect(slider).toContain("Previous mood");
  expect(slider).toContain("Next mood");
  expect(slider).toContain("Show ${mood}");
  expect(slider).toContain("chooseIndex(index)");
  expect(slider).toContain("onPress={() => chooseIndex(stepMoodIndex(center, -1))}");
  expect(slider).toContain("onPress={() => chooseIndex(stepMoodIndex(center, 1))}");
  expect(slider).toContain("const OFFSETS = [-2, -1, 0, 1, 2]");
  expect(slider).toContain("shouldAnimateMoodChange(reduceMotion)");
  expect(slider).toContain("Swipe, or tap a side mood to choose it");
  expect(slider).toContain("chooseRef.current");
  const home = readFileSync(new URL("../app/(drawer)/(tabs)/index.tsx", import.meta.url), "utf8");
  expect(home).toContain("flexWrap: 'wrap'");
  const journalLight = readFileSync(new URL("../app/(drawer)/(tabs)/journal.tsx", import.meta.url), "utf8");
  expect(journalLight).toContain("moodErrorLight");
  expect(journalLight).toContain("retryMoodTextLight");
  expect(journalLight).toContain("latestMappedCheckinToday");
  expect(journalLight).toContain("syncMoodCheckinFromHistory");
  expect(journalLight).toContain("latestMappedCheckinToday(ownedMoods, account.timeZone, Date.now())");
  expect(journalLight).toContain("moodLocalDate(Date.now(), account.timeZone)");
  const moodCheckin = readFileSync(new URL("../src/lib/moodCheckin.ts", import.meta.url), "utf8");
  expect(moodCheckin).toContain("confirmedLocalDate");
  expect(moodCheckin).toContain("pendingLocalDate");
  expect(journalLight).toContain("applyConfirmedMoodSave");
  expect(journalLight).toContain("result?.timestamp");
  expect(journalLight).toContain("moodHistoryRef.current");
  expect(journalLight).not.toContain("Promise.race");
});

test("journal layout places the slider above New Entry, Export, then search", () => {
  const journal = readFileSync(new URL("../app/(drawer)/(tabs)/journal.tsx", import.meta.url), "utf8");
  expect(journal).toContain("Your Journal");
  expect(journal.slice(journal.indexOf("headerRow"), journal.indexOf("GENTLE PROMPT"))).not.toContain("New Entry");
  const prompt = journal.indexOf("GENTLE PROMPT");
  const slider = journal.indexOf("<MoodCheckInSlider");
  const newEntry = journal.indexOf("accessibilityLabel=\"New Entry\"");
  const exportBtn = journal.indexOf("Export ${filteredEntries.length} shown");
  const search = journal.indexOf("Search past reflections...");
  const entries = journal.indexOf("entryList");
  expect(prompt).toBeGreaterThan(-1);
  expect(slider).toBeGreaterThan(prompt);
  expect(newEntry).toBeGreaterThan(slider);
  expect(exportBtn).toBeGreaterThan(newEntry);
  expect(search).toBeGreaterThan(exportBtn);
  expect(entries).toBeGreaterThan(search);
  expect(journal).toContain("JOURNAL_CTA_GRADIENT");
  expect(journal).toContain("#0878A8");
  expect(journal).toContain("minHeight: 56");
  expect(journal).toContain("result?.saved");
  expect(journal).toContain("visibleMoodNotice(moodState)");
  expect(journal).not.toContain("—");
});

test("saved notice and reward stay hidden until the write is confirmed", () => {
  let state = createMoodCheckinState("acct-a");
  const started = beginMoodSave(state, "Happy", "event-happy-1");
  expect(started.shouldWrite).toBe(true);
  expect(started.state.status).toBe("saving");
  expect(visibleMoodNotice(started.state)).toBe("");
  expect(visibleMoodReward(started.state, 65)).toBeNull();
  const failed = confirmMoodSave(started.state, false);
  expect(failed.status).toBe("error");
  expect(failed.selected).toBe("Happy");
  expect(visibleMoodNotice(failed)).toBe("");
  expect(failed.error).toMatch(/still here/);
  const retry = beginMoodSave(failed, "Happy", "event-happy-2");
  expect(retry.state.pendingEventId).toBe("event-happy-1");
  const switchedAfterFail = beginMoodSave(failed, "Calm", "event-calm-lost");
  expect(switchedAfterFail.state.pendingEventId).toBe("event-calm-lost");
  expect(reconcileConfirmedMood(failed, "Happy").confirmed).toBe("Happy");
  const keptError = syncMoodCheckinFromHistory(failed, "Calm", "Calm");
  expect(keptError.status).toBe("error");
  expect(keptError.selected).toBe("Happy");
  expect(keptError.error).toMatch(/still here/);
  const saved = confirmMoodSave(retry.state, true);
  expect(saved.status).toBe("saved");
  expect(visibleMoodNotice(saved)).toMatch(/Mood saved/);
  expect(visibleMoodReward(saved, 65)).toBe(65);
});

test("duplicate taps, reselecting the same mood, and account switches do not double-save", () => {
  let state = createMoodCheckinState("acct-a");
  const first = beginMoodSave(state, "Calm", "event-calm-1");
  const during = beginMoodSave(first.state, "Calm", "event-calm-2");
  expect(during.shouldWrite).toBe(false);
  const saved = confirmMoodSave(first.state, true);
  const again = beginMoodSave(saved, "Calm", "event-calm-3");
  expect(again.shouldWrite).toBe(false);
  const switched = isolateMoodCheckinState(saved, "acct-b");
  expect(switched.accountId).toBe("acct-b");
  expect(switched.confirmed).toBeNull();
  expect(switched.notice).toBe("");
  expect(createMoodCheckinState("acct-a", "Calm").confirmed).toBe("Calm");
  const yesterday = createMoodCheckinState("acct-a", null, "Calm");
  expect(yesterday.confirmed).toBeNull();
  expect(yesterday.selected).toBe("Calm");
  expect(beginMoodSave(yesterday, "Calm", "event-today-calm").shouldWrite).toBe(true);
  const overnight = syncMoodCheckinFromHistory(saved, null, "Calm", "2026-12-27");
  expect(overnight.confirmed).toBeNull();
  expect(overnight.status).toBe("idle");
  expect(beginMoodSave(overnight, "Calm", "event-next-day").shouldWrite).toBe(true);
});

test("midnight rollover clears yesterday's confirmed mood so today can be saved", () => {
  const saved = confirmMoodSave(beginMoodSave(createMoodCheckinState("acct-a"), "Calm", "event-calm-night").state, true, "2026-12-26");
  expect(saved.confirmed).toBe("Calm");
  expect(saved.confirmedLocalDate).toBe("2026-12-26");
  const overnight = syncMoodCheckinFromHistory(saved, null, "Calm", "2026-12-27");
  expect(overnight.confirmed).toBeNull();
  expect(overnight.confirmedLocalDate).toBeNull();
  expect(overnight.selected).toBe("Calm");
  expect(overnight.status).toBe("idle");
  expect(visibleMoodNotice(overnight)).toBe("");
  expect(beginMoodSave(overnight, "Calm", "event-calm-today").shouldWrite).toBe(true);
});

test("a clock refresh does not clear a just-saved mood before history catches up", () => {
  const saved = confirmMoodSave(beginMoodSave(createMoodCheckinState("acct-a"), "Happy", "event-happy-today").state, true, "2026-12-26");
  expect(saved.confirmed).toBe("Happy");
  expect(visibleMoodNotice(saved)).toMatch(/Mood saved/);
  const lag = syncMoodCheckinFromHistory(saved, null, "Happy", "2026-12-26");
  expect(lag.confirmed).toBe("Happy");
  expect(lag.status).toBe("saved");
  expect(visibleMoodNotice(lag)).toMatch(/Mood saved/);
  expect(beginMoodSave(lag, "Happy", "event-happy-again").shouldWrite).toBe(false);
  const caughtUp = syncMoodCheckinFromHistory(lag, "Happy", "Happy", "2026-12-26");
  expect(caughtUp.confirmed).toBe("Happy");
  expect(caughtUp.status).toBe("saved");
});

test("mood history arriving during a failed save keeps the error and retry state", () => {
  const failed = confirmMoodSave(beginMoodSave(createMoodCheckinState("acct-a"), "Happy", "event-happy-fail").state, false);
  const afterHistory = syncMoodCheckinFromHistory(failed, "Calm", "Calm");
  expect(afterHistory.status).toBe("error");
  expect(afterHistory.selected).toBe("Happy");
  expect(afterHistory.pendingEventId).toBe("event-happy-fail");
  expect(afterHistory.confirmed).toBeNull();
  expect(afterHistory.error).toMatch(/still here/);
  expect(visibleMoodNotice(afterHistory)).toBe("");
  const reconciled = syncMoodCheckinFromHistory(failed, "Happy", "Calm");
  expect(reconciled.status).toBe("saved");
  expect(reconciled.confirmed).toBe("Happy");
});

test("a next-day retry does not reuse yesterday's check-in event", () => {
  const failed = confirmMoodSave(
    beginMoodSave(createMoodCheckinState("acct-a"), "Happy", "event-happy-yesterday", "2026-12-26").state,
    false,
    "2026-12-26",
  );
  expect(failed.pendingEventId).toBe("event-happy-yesterday");
  expect(failed.pendingLocalDate).toBe("2026-12-26");
  const sameDayRetry = beginMoodSave(failed, "Happy", "event-happy-same-day", "2026-12-26");
  expect(sameDayRetry.state.pendingEventId).toBe("event-happy-yesterday");
  const nextDayRetry = beginMoodSave(failed, "Happy", "event-happy-today", "2026-12-27");
  expect(nextDayRetry.shouldWrite).toBe(true);
  expect(nextDayRetry.state.pendingEventId).toBe("event-happy-today");
  expect(nextDayRetry.state.pendingLocalDate).toBe("2026-12-27");
});

test("finishing a save reconciles mood history that arrived while the write was in flight", () => {
  const saving = beginMoodSave(createMoodCheckinState("acct-a"), "Happy", "event-happy-flight", "2026-12-26").state;
  expect(syncMoodCheckinFromHistory(saving, "Happy", "Happy", "2026-12-26")).toBe(saving);
  const failed = confirmMoodSave(saving, false, "2026-12-26");
  expect(failed.status).toBe("error");
  const reconciled = syncMoodCheckinFromHistory(failed, "Happy", "Happy", "2026-12-26");
  expect(reconciled.status).toBe("saved");
  expect(reconciled.confirmed).toBe("Happy");
  const staleMidnight = applyConfirmedMoodSave(saving, true, "2026-12-25", "2026-12-26", null, "Calm");
  expect(staleMidnight.confirmed).toBeNull();
  const caughtUp = syncMoodCheckinFromHistory(staleMidnight, "Happy", "Happy", "2026-12-26");
  expect(caughtUp.confirmed).toBe("Happy");
  expect(caughtUp.status).toBe("saved");
});

test("a midnight confirmation uses the stored check-in date, not the response clock", () => {
  const started = beginMoodSave(createMoodCheckinState("acct-a"), "Calm", "event-calm-midnight", "2026-12-26");
  const claimedToday = applyConfirmedMoodSave(started.state, true, "2026-12-26", "2026-12-27", null, "Calm");
  expect(claimedToday.confirmed).toBeNull();
  expect(claimedToday.confirmedLocalDate).toBeNull();
  expect(claimedToday.status).toBe("idle");
  expect(visibleMoodNotice(claimedToday)).toBe("");
  expect(beginMoodSave(claimedToday, "Calm", "event-calm-today", "2026-12-27").shouldWrite).toBe(true);
  const sameDay = applyConfirmedMoodSave(started.state, true, "2026-12-26", "2026-12-26", null, "Calm");
  expect(sameDay.confirmed).toBe("Calm");
  expect(sameDay.confirmedLocalDate).toBe("2026-12-26");
  expect(sameDay.status).toBe("saved");
});

test("a just-saved today check-in is not cleared by a stale yesterday clock", () => {
  const justAfterMidnight = Date.UTC(2026, 11, 27, 0, 0, 20);
  const staleYesterdayClock = Date.UTC(2026, 11, 26, 23, 59, 50);
  const rows = [{ emotion: "Happy", timestamp: justAfterMidnight, checkinEventId: "evt-today" }];
  expect(latestMappedCheckinToday(rows, "UTC", staleYesterdayClock)).toBeUndefined();
  expect(latestMappedCheckinToday(rows, "UTC", justAfterMidnight)).toBe("Happy");
  const saved = confirmMoodSave(beginMoodSave(createMoodCheckinState("acct-a"), "Happy", "evt-today").state, true, "2026-12-27");
  const kept = syncMoodCheckinFromHistory(saved, latestMappedCheckinToday(rows, "UTC", justAfterMidnight), "Happy", "2026-12-27");
  expect(kept.confirmed).toBe("Happy");
  expect(kept.status).toBe("saved");
});

test("all six moods persist, legacy writes map, and accounts stay isolated", async () => {
  const t = setup();
  const a = await onboard(t, "mood-a");
  const b = await onboard(t, "mood-b");
  for (const emotion of AURORA_EMOTIONS) {
    await a.mutation(api.reflections.logMood, { emotion, intensity: 3 });
  }
  await a.mutation(api.reflections.logMood, { emotion: "Sad", intensity: 2 });
  await a.mutation(api.progress.recordAuroraCheckin, {
    eventId: "journal-mood-1",
    timeZone: "UTC",
    emotion: "Thoughtful",
    intensity: 3,
  });
  const rows = await a.query(api.reflections.recentMoods);
  expect(rows.map(row => row.emotion).sort()).toEqual([
    "Calm", "Energized", "Happy", "Stressed", "Stressed", "Thoughtful", "Thoughtful", "Tired",
  ].sort());
  expect(await b.query(api.reflections.recentMoods)).toEqual([]);
  await expect(a.mutation(api.reflections.logMood, { emotion: "Nope", intensity: 3 })).rejects.toThrow();
  const replay = await a.mutation(api.progress.recordAuroraCheckin, {
    eventId: "journal-mood-1",
    timeZone: "UTC",
    emotion: "Thoughtful",
    intensity: 3,
  });
  expect(replay).toMatchObject({ saved: true, progressStatus: "duplicate_event" });
  expect(typeof replay.timestamp).toBe("number");
  const stored = (await a.query(api.reflections.recentMoods)).find(row => row.checkinEventId === "journal-mood-1");
  expect(replay.timestamp).toBe(stored.timestamp);
  expect((await a.query(api.reflections.recentMoods)).filter(row => row.checkinEventId === "journal-mood-1")).toHaveLength(1);
  const restarted = tester(t, "mood-a");
  expect(await restarted.query(api.reflections.recentMoods)).toHaveLength(8);
});
