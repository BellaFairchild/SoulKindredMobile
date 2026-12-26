import {
    ALLOWED_COPRESENCE_MINUTES,
    type CoPresencePresetMinutes,
} from "../../convex/lib/journeys";

export type QuietTogetherPhase = "ready" | "running" | "paused";

export type QuietTogetherTimerState = {
    phase: QuietTogetherPhase;
    presetMinutes: CoPresencePresetMinutes;
    elapsedSeconds: number;
    sessionId: string | null;
    ownerUserId: string | null;
    startInFlight: boolean;
    completeInFlight: boolean;
    finishedSessionId: string | null;
};

export const DEFAULT_QUIET_TOGETHER_MINUTES: CoPresencePresetMinutes = 15;

export function createQuietTogetherTimer(
    ownerUserId: string | null = null,
): QuietTogetherTimerState {
    return {
        phase: "ready",
        presetMinutes: DEFAULT_QUIET_TOGETHER_MINUTES,
        elapsedSeconds: 0,
        sessionId: null,
        ownerUserId,
        startInFlight: false,
        completeInFlight: false,
        finishedSessionId: null,
    };
}

export function remainingSeconds(state: QuietTogetherTimerState): number {
    return Math.max(0, state.presetMinutes * 60 - state.elapsedSeconds);
}

export function formatQuietTogetherClock(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function timerCueLabel(
    phase: QuietTogetherPhase,
    remaining = 1,
): "Tap to start" | "Tap to pause" | "Tap to resume" | "Tap to finish" {
    if (phase === "running") return "Tap to pause";
    if (phase === "paused") return remaining <= 0 ? "Tap to finish" : "Tap to resume";
    return "Tap to start";
}

export function primarySessionLabel(phase: QuietTogetherPhase): "Start" | "End gently" {
    return phase === "ready" ? "Start" : "End gently";
}

export function isQuietTogetherSessionActive(state: QuietTogetherTimerState): boolean {
    return state.phase === "running" || state.phase === "paused";
}

export function isAllowedPresetMinutes(value: number): value is CoPresencePresetMinutes {
    return (ALLOWED_COPRESENCE_MINUTES as readonly number[]).includes(value);
}

export function selectPresetMinutes(
    state: QuietTogetherTimerState,
    minutes: number,
): QuietTogetherTimerState {
    if (state.phase !== "ready" || state.startInFlight || state.completeInFlight) return state;
    if (!isAllowedPresetMinutes(minutes)) return state;
    return {
        ...state,
        presetMinutes: minutes,
        elapsedSeconds: 0,
    };
}

export function requestStart(state: QuietTogetherTimerState): {
    state: QuietTogetherTimerState;
    shouldStart: boolean;
} {
    if (state.phase !== "ready" || state.startInFlight || state.completeInFlight) {
        return { state, shouldStart: false };
    }
    return {
        state: { ...state, startInFlight: true },
        shouldStart: true,
    };
}

export function confirmStart(
    state: QuietTogetherTimerState,
    sessionId: string,
    ownerUserId: string | null,
): QuietTogetherTimerState {
    if (!state.startInFlight || !sessionId) return state;
    return {
        ...state,
        phase: "running",
        elapsedSeconds: 0,
        sessionId,
        ownerUserId,
        startInFlight: false,
        completeInFlight: false,
        finishedSessionId: null,
    };
}

export function failStart(state: QuietTogetherTimerState): QuietTogetherTimerState {
    return {
        ...state,
        phase: "ready",
        elapsedSeconds: 0,
        sessionId: null,
        startInFlight: false,
    };
}

export function pauseTimer(state: QuietTogetherTimerState): QuietTogetherTimerState {
    if (state.phase !== "running" || state.completeInFlight || !state.sessionId) return state;
    return { ...state, phase: "paused" };
}

export function resumeTimer(state: QuietTogetherTimerState): QuietTogetherTimerState {
    if (state.phase !== "paused" || state.completeInFlight || !state.sessionId) return state;
    // A finished countdown must be completed explicitly. Resuming at 00:00 would
    // restart the interval and auto-retry completeCoPresence every second.
    if (remainingSeconds(state) <= 0) return state;
    return { ...state, phase: "running" };
}

export function tapTimerBox(state: QuietTogetherTimerState): {
    state: QuietTogetherTimerState;
    action: "start" | "pause" | "resume" | "none";
} {
    if (state.phase === "ready") {
        const started = requestStart(state);
        return { state: started.state, action: started.shouldStart ? "start" : "none" };
    }
    if (state.phase === "running") {
        const paused = pauseTimer(state);
        return { state: paused, action: paused.phase === "paused" ? "pause" : "none" };
    }
    if (state.phase === "paused") {
        const resumed = resumeTimer(state);
        return { state: resumed, action: resumed.phase === "running" ? "resume" : "none" };
    }
    return { state, action: "none" };
}

export function tickTimer(state: QuietTogetherTimerState): QuietTogetherTimerState {
    if (state.phase !== "running" || state.completeInFlight || !state.sessionId) return state;
    const planned = state.presetMinutes * 60;
    if (state.elapsedSeconds >= planned) return state;
    return { ...state, elapsedSeconds: state.elapsedSeconds + 1 };
}

export function shouldAutoComplete(state: QuietTogetherTimerState): boolean {
    return (
        state.phase === "running" &&
        Boolean(state.sessionId) &&
        !state.completeInFlight &&
        state.elapsedSeconds >= state.presetMinutes * 60
    );
}

export function requestComplete(state: QuietTogetherTimerState): {
    state: QuietTogetherTimerState;
    shouldComplete: boolean;
    sessionId: string | null;
    completedSeconds: number;
    previousPhase: QuietTogetherPhase;
} {
    const previousPhase = state.phase;
    if (
        !state.sessionId ||
        state.completeInFlight ||
        state.finishedSessionId === state.sessionId ||
        (state.phase !== "running" && state.phase !== "paused")
    ) {
        return {
            state,
            shouldComplete: false,
            sessionId: state.sessionId,
            completedSeconds: state.elapsedSeconds,
            previousPhase,
        };
    }
    return {
        state: { ...state, completeInFlight: true, phase: "paused" },
        shouldComplete: true,
        sessionId: state.sessionId,
        completedSeconds: state.elapsedSeconds,
        previousPhase,
    };
}

export function confirmComplete(state: QuietTogetherTimerState): QuietTogetherTimerState {
    return {
        ...createQuietTogetherTimer(state.ownerUserId),
        presetMinutes: state.presetMinutes,
        finishedSessionId: state.sessionId,
    };
}

export function failComplete(
    state: QuietTogetherTimerState,
    previousPhase: QuietTogetherPhase,
): QuietTogetherTimerState {
    if (!state.sessionId) {
        return {
            ...createQuietTogetherTimer(state.ownerUserId),
            presetMinutes: state.presetMinutes,
        };
    }
    const reachedGoal = state.elapsedSeconds >= state.presetMinutes * 60;
    // A failed finish at 00:00 must stay paused. Restoring `running` would make
    // the interval auto-retry completeCoPresence about once per second.
    const restoredPhase = reachedGoal
        ? "paused"
        : previousPhase === "running" || previousPhase === "paused"
          ? previousPhase
          : "paused";
    return {
        ...state,
        completeInFlight: false,
        phase: restoredPhase,
    };
}

export function isolateQuietTogetherAccount(
    state: QuietTogetherTimerState,
    nextUserId: string | null,
): QuietTogetherTimerState {
    if (state.ownerUserId === nextUserId) return state;
    return createQuietTogetherTimer(nextUserId);
}

export function timerResultBelongsToAccount(
    requestOwnerUserId: string | null,
    currentOwnerUserId: string | null,
): boolean {
    return Boolean(requestOwnerUserId) && requestOwnerUserId === currentOwnerUserId;
}

export function canShowCompletionRewards(params: {
    alreadyFinalized: boolean;
    sparksGranted: number;
    unlockedKeepsakeId: string | null;
}): boolean {
    if (params.alreadyFinalized) return false;
    return params.sparksGranted > 0 || Boolean(params.unlockedKeepsakeId);
}
