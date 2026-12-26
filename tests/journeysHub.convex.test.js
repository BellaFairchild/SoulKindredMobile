import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";
import { JOURNEY_DESTINATION_IDS } from "../convex/lib/journeys";
import {
    CHECK_BADGE_BG,
    DARK_PILL_OUTLINE,
    DARK_TIMER_BORDER,
    LIVING_SANCTUARY_LIST_A11Y,
    LIVING_SANCTUARY_ORDER,
    SELECTED_PILL_GRADIENT,
    durationRadioA11y,
    livingSanctuaryPalette,
    sanctuaryRadioA11y,
    sanctuaryTitle,
} from "../src/lib/livingSanctuariesUi";
import {
    canShowCompletionRewards,
    confirmComplete,
    confirmStart,
    createQuietTogetherTimer,
    failComplete,
    formatQuietTogetherClock,
    isolateQuietTogetherAccount,
    pauseTimer,
    primarySessionLabel,
    remainingSeconds,
    requestComplete,
    requestStart,
    resumeTimer,
    selectPresetMinutes,
    shouldAutoComplete,
    tickTimer,
    timerCueLabel,
    timerResultBelongsToAccount,
} from "../src/lib/quietTogetherTimer";

const hubSource = readFileSync(resolve("src/components/journeys/JourneysHubScreen.tsx"), "utf8");
const pillsSource = readFileSync(resolve("src/components/journeys/LivingSanctuaryPills.tsx"), "utf8");
const widgetSource = readFileSync(resolve("src/components/journeys/QuietTogetherWidget.tsx"), "utf8");
const ambientControlsSource = readFileSync(resolve("src/components/journeys/SanctuaryAmbientControls.tsx"), "utf8");

function startSession(userId = "user_a", sessionId = "session_1") {
    let state = createQuietTogetherTimer(userId);
    const started = requestStart(state);
    expect(started.shouldStart).toBe(true);
    state = confirmStart(started.state, sessionId, userId);
    return state;
}

test("Living Sanctuaries keep the five mockup destinations in vertical order", () => {
    expect([...LIVING_SANCTUARY_ORDER]).toEqual([...JOURNEY_DESTINATION_IDS]);
    expect(LIVING_SANCTUARY_ORDER.map(sanctuaryTitle)).toEqual([
        "Companion Cabin",
        "Reflection Lake",
        "Worry Fire",
        "Serenity Garden",
        "Resting Room",
    ]);
    expect(hubSource).toContain("LivingSanctuaryPills");
    expect(hubSource).not.toContain("styles.chipRow");
    expect(pillsSource).toContain("flexDirection: \"column\"");
    expect(pillsSource).toContain("gap: 12");
    expect(pillsSource).toContain("minHeight: 56");
});

test("Living Sanctuaries expose radio-group selection metadata and selected pill chrome", () => {
    expect(LIVING_SANCTUARY_LIST_A11Y).toEqual({
        accessibilityRole: "radiogroup",
        accessibilityLabel: "Living Sanctuaries",
    });
    expect(sanctuaryRadioA11y("worry_fire", "worry_fire")).toMatchObject({
        accessibilityRole: "radio",
        accessibilityState: { checked: true },
        accessibilityLabel: "Worry Fire",
        checked: true,
    });
    expect(sanctuaryRadioA11y("worry_fire", "reflection_lake")).toMatchObject({
        accessibilityRole: "radio",
        accessibilityState: { checked: false },
        checked: false,
    });
    expect(pillsSource).toContain("accessibilityRole={LIVING_SANCTUARY_LIST_A11Y.accessibilityRole}");
    expect(pillsSource).toContain("accessibilityRole={a11y.accessibilityRole}");
    expect(pillsSource).toContain("accessibilityState={a11y.accessibilityState}");
    expect(SELECTED_PILL_GRADIENT).toEqual(["#0878A8", "#2563EB", "#6D28D9"]);
    expect(CHECK_BADGE_BG).toBe("rgba(3,9,33,0.28)");
    expect(livingSanctuaryPalette(false).unselectedSurface).toBe("#FFFFFF");
    expect(livingSanctuaryPalette(true).unselectedSurface).toBe("#1E2F55");
    expect(DARK_PILL_OUTLINE).toEqual(["#38BDF8", "#8B5CF6", "#A78BFA"]);
    expect(pillsSource).toContain("borderWidth: 2");
    expect(pillsSource).toContain("CHECK_BADGE_BG");
});

test("Quiet Together widget shows the countdown, pause cues, duration radios, and slim switches", () => {
    expect(widgetSource).toContain("TIMER");
    expect(widgetSource).toContain("tabular-nums");
    expect(widgetSource).toContain("Battery saver (30 fps)");
    expect(ambientControlsSource).toContain("Ambient sound");
    expect(widgetSource).toContain("SanctuaryAmbientControls");
    expect(widgetSource).toContain("accessibilityRole=\"radiogroup\"");
    expect(widgetSource).toContain("accessibilityRole=\"switch\"");
    expect(widgetSource).toContain("borderRadius: 30");
    expect(DARK_TIMER_BORDER).toEqual(["#38BDF8", "#8B5CF6", "#A78BFA"]);
    expect(durationRadioA11y(15, 15)).toMatchObject({
        accessibilityRole: "radio",
        accessibilityState: { checked: true },
        accessibilityLabel: "15 min",
    });
    expect(hubSource).toContain("QuietTogetherWidget");
    expect(widgetSource).toContain("timerCueLabel");
    expect(timerCueLabel("ready")).toBe("Tap to start");
    expect(timerCueLabel("running")).toBe("Tap to pause");
    expect(timerCueLabel("paused")).toBe("Tap to resume");
    expect(timerCueLabel("paused", 0)).toBe("Tap to finish");
    expect(primarySessionLabel("ready")).toBe("Start");
    expect(primarySessionLabel("running")).toBe("End gently");
    expect(primarySessionLabel("paused")).toBe("End gently");
    expect(formatQuietTogetherClock(15 * 60)).toBe("15:00");
});

test("Quiet Together timer moves ready to running to paused to resumed to completed", () => {
    let state = createQuietTogetherTimer("user_a");
    expect(state.phase).toBe("ready");
    expect(remainingSeconds(state)).toBe(900);
    expect(timerCueLabel(state.phase)).toBe("Tap to start");

    state = startSession();
    expect(state.phase).toBe("running");
    expect(state.sessionId).toBe("session_1");
    expect(timerCueLabel(state.phase)).toBe("Tap to pause");

    state = tickTimer(state);
    state = tickTimer(state);
    expect(state.elapsedSeconds).toBe(2);
    expect(remainingSeconds(state)).toBe(898);

    state = pauseTimer(state);
    expect(state.phase).toBe("paused");
    expect(timerCueLabel(state.phase)).toBe("Tap to resume");
    expect(primarySessionLabel(state.phase)).toBe("End gently");

    const pausedElapsed = state.elapsedSeconds;
    state = tickTimer(state);
    expect(state.elapsedSeconds).toBe(pausedElapsed);
    expect(shouldAutoComplete(state)).toBe(false);

    state = resumeTimer(state);
    expect(state.phase).toBe("running");
    state = tickTimer(state);
    expect(state.elapsedSeconds).toBe(pausedElapsed + 1);

    const finishing = requestComplete(state);
    expect(finishing.shouldComplete).toBe(true);
    expect(finishing.completedSeconds).toBe(pausedElapsed + 1);
    state = confirmComplete(finishing.state);
    expect(state.phase).toBe("ready");
    expect(state.sessionId).toBe(null);
    expect(state.finishedSessionId).toBe("session_1");
});

test("duration selection updates the ready clock and stays locked during a session", () => {
    let state = createQuietTogetherTimer("user_a");
    state = selectPresetMinutes(state, 5);
    expect(state.presetMinutes).toBe(5);
    expect(formatQuietTogetherClock(remainingSeconds(state))).toBe("05:00");
    state = selectPresetMinutes(state, 45);
    expect(remainingSeconds(state)).toBe(2700);
    state = selectPresetMinutes(state, 12);
    expect(state.presetMinutes).toBe(45);

    state = startSession();
    const locked = selectPresetMinutes(state, 25);
    expect(locked.presetMinutes).toBe(15);
    state = pauseTimer(state);
    expect(selectPresetMinutes(state, 5).presetMinutes).toBe(15);
});

test("pause never auto-completes, and duplicate completion cannot credit twice", () => {
    let state = startSession();
    for (let i = 0; i < 15 * 60 - 1; i += 1) state = tickTimer(state);
    expect(remainingSeconds(state)).toBe(1);
    state = pauseTimer(state);
    expect(shouldAutoComplete(state)).toBe(false);
    expect(tickTimer(state).elapsedSeconds).toBe(15 * 60 - 1);

    state = resumeTimer(state);
    state = tickTimer(state);
    expect(shouldAutoComplete(state)).toBe(true);

    const first = requestComplete(state);
    expect(first.shouldComplete).toBe(true);
    const duplicate = requestComplete(first.state);
    expect(duplicate.shouldComplete).toBe(false);

    state = confirmComplete(first.state);
    const afterFinish = requestComplete({
        ...state,
        phase: "paused",
        sessionId: "session_1",
        elapsedSeconds: 900,
    });
    expect(afterFinish.shouldComplete).toBe(false);
    expect(
        canShowCompletionRewards({
            alreadyFinalized: true,
            sparksGranted: 12,
            unlockedKeepsakeId: "soft_starlight_bell",
        }),
    ).toBe(false);
    expect(
        canShowCompletionRewards({
            alreadyFinalized: false,
            sparksGranted: 12,
            unlockedKeepsakeId: "soft_starlight_bell",
        }),
    ).toBe(true);
});

test("restart after ending creates a fresh session without reusing the finished timer", () => {
    let state = startSession("user_a", "session_1");
    state = tickTimer(state);
    const ended = requestComplete(pauseTimer(state));
    state = confirmComplete(ended.state);
    expect(state.phase).toBe("ready");
    expect(remainingSeconds(state)).toBe(900);

    const restarted = requestStart(state);
    expect(restarted.shouldStart).toBe(true);
    state = confirmStart(restarted.state, "session_2", "user_a");
    expect(state.sessionId).toBe("session_2");
    expect(state.elapsedSeconds).toBe(0);
    expect(state.finishedSessionId).toBe(null);

    const replayStart = requestStart(state);
    expect(replayStart.shouldStart).toBe(false);
});

test("account switch isolates Quiet Together timer state and drops the previous session", () => {
    let state = startSession("user_a", "session_a");
    state = tickTimer(state);
    state = pauseTimer(state);
    expect(state.ownerUserId).toBe("user_a");
    expect(state.elapsedSeconds).toBe(1);

    const switched = isolateQuietTogetherAccount(state, "user_b");
    expect(switched.ownerUserId).toBe("user_b");
    expect(switched.phase).toBe("ready");
    expect(switched.sessionId).toBe(null);
    expect(switched.elapsedSeconds).toBe(0);
    expect(switched.finishedSessionId).toBe(null);

    const sameAccount = isolateQuietTogetherAccount(state, "user_a");
    expect(sameAccount).toBe(state);

    expect(hubSource).toContain("isolateQuietTogetherAccount");
    expect(hubSource).toContain("account.userId");
});

test("failed completion restores the previous pause or running phase without crediting", () => {
    let running = startSession();
    running = tickTimer(running);
    const finishRunning = requestComplete(running);
    const restoredRunning = failComplete(finishRunning.state, finishRunning.previousPhase);
    expect(restoredRunning.phase).toBe("running");
    expect(restoredRunning.completeInFlight).toBe(false);
    expect(restoredRunning.elapsedSeconds).toBe(1);

    let paused = pauseTimer(running);
    const finishPaused = requestComplete(paused);
    const restoredPaused = failComplete(finishPaused.state, finishPaused.previousPhase);
    expect(restoredPaused.phase).toBe("paused");
    expect(remainingSeconds(restoredPaused)).toBe(899);
});

test("failed completion at the planned duration stays paused and does not auto-retry", () => {
    let state = startSession();
    for (let i = 0; i < 15 * 60; i += 1) state = tickTimer(state);
    expect(shouldAutoComplete(state)).toBe(true);

    const finishing = requestComplete(state);
    expect(finishing.shouldComplete).toBe(true);
    const restored = failComplete(finishing.state, finishing.previousPhase);
    expect(restored.phase).toBe("paused");
    expect(restored.completeInFlight).toBe(false);
    expect(restored.elapsedSeconds).toBe(15 * 60);
    expect(remainingSeconds(restored)).toBe(0);
    expect(timerCueLabel(restored.phase, remainingSeconds(restored))).toBe("Tap to finish");
    expect(shouldAutoComplete(restored)).toBe(false);
    expect(tickTimer(restored).elapsedSeconds).toBe(15 * 60);

    const retry = requestComplete(restored);
    expect(retry.shouldComplete).toBe(true);
    expect(retry.completedSeconds).toBe(15 * 60);

    const resumedAtGoal = resumeTimer(restored);
    expect(resumedAtGoal.phase).toBe("paused");
    expect(shouldAutoComplete(resumedAtGoal)).toBe(false);
});

test("account switch ignores late Quiet Together results and does not stick the next timer", () => {
    expect(timerResultBelongsToAccount("user_a", "user_a")).toBe(true);
    expect(timerResultBelongsToAccount("user_a", "user_b")).toBe(false);
    expect(timerResultBelongsToAccount(null, "user_b")).toBe(false);

    let state = startSession("user_a", "session_a");
    state = tickTimer(state);
    const finishing = requestComplete(state);
    const switched = isolateQuietTogetherAccount(finishing.state, "user_b");
    expect(switched.ownerUserId).toBe("user_b");
    expect(switched.phase).toBe("ready");
    expect(switched.sessionId).toBe(null);

    const stuck = failComplete(switched, finishing.previousPhase);
    expect(stuck.phase).toBe("ready");
    expect(stuck.sessionId).toBe(null);
    expect(stuck.ownerUserId).toBe("user_b");
    expect(requestStart(stuck).shouldStart).toBe(true);
});

test("Journeys hub copy stays free of em-dashes and keeps account-backed sanctuary wiring", () => {
    const sources = [hubSource, pillsSource, widgetSource].join("\n");
    expect(sources).not.toMatch(/—/);
    expect(hubSource).toContain("useAuroraAccountData");
    expect(hubSource).toContain("account.hub?.keepsakes");
    expect(hubSource).toContain("signedInUserId={account.userId}");
    expect(hubSource).toContain("canShowCompletionRewards");
    expect(hubSource).toContain("timerResultBelongsToAccount");
    const ambient = readFileSync(resolve("src/services/voice/livekitTransport.ts"), "utf8");
    expect(ambient).toContain("playGeneration");
    expect(ambient).toContain("const generation = ++this.playGeneration");
    expect(ambient).toContain("unloadCurrentSound");
});
