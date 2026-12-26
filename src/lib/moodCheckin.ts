import { mapMoodToCanonical, type AuroraEmotion } from "./auroraMood";

export type MoodSaveStatus = "idle" | "saving" | "saved" | "error";

export type MoodCheckinState = {
    accountId: string;
    selected: AuroraEmotion | null;
    confirmed: AuroraEmotion | null;
    pendingEventId: string | null;
    pendingMood: AuroraEmotion | null;
    status: MoodSaveStatus;
    notice: string;
    error: string;
};

export const MOOD_SAVED_NOTICE = "Mood saved. Thanks for checking in with yourself.";
export const MOOD_SAVE_ERROR = "Could not save your mood. Your selection is still here. Try again when you are ready.";

export function createMoodCheckinState(
    accountId: string,
    restoredToday?: string | null,
    lastMood?: string | null,
): MoodCheckinState {
    const confirmed = restoredToday ? mapMoodToCanonical(restoredToday) ?? null : null;
    const selected = confirmed ?? (lastMood ? mapMoodToCanonical(lastMood) ?? null : null);
    return {
        accountId,
        selected,
        confirmed,
        pendingEventId: null,
        pendingMood: null,
        status: confirmed ? "saved" : "idle",
        notice: "",
        error: "",
    };
}

export function isolateMoodCheckinState(
    state: MoodCheckinState,
    accountId: string,
    restoredToday?: string | null,
    lastMood?: string | null,
): MoodCheckinState {
    if (state.accountId === accountId) return state;
    return createMoodCheckinState(accountId, restoredToday, lastMood);
}

export function beginMoodSave(
    state: MoodCheckinState,
    mood: string,
    eventId: string,
): { state: MoodCheckinState; shouldWrite: boolean } {
    const canonical = mapMoodToCanonical(mood);
    if (!canonical) {
        return {
            shouldWrite: false,
            state: {
                ...state,
                error: "Choose one of the six moods.",
                notice: "",
                status: "error",
            },
        };
    }
    if (state.status === "saving") {
        return { state, shouldWrite: false };
    }
    if (state.confirmed === canonical && state.status === "saved") {
        return {
            shouldWrite: false,
            state: {
                ...state,
                selected: canonical,
                notice: "",
                error: "",
            },
        };
    }
    // Keep the unresolved event id after a failed save so a lost response cannot
    // create a second mood row if the first write already landed.
    const reusePending = state.status === "error" && !!state.pendingEventId;
    return {
        shouldWrite: true,
        state: {
            ...state,
            selected: canonical,
            pendingMood: canonical,
            pendingEventId: reusePending ? state.pendingEventId : eventId,
            status: "saving",
            notice: "",
            error: "",
        },
    };
}

export function reconcileConfirmedMood(state: MoodCheckinState, todayMood?: string | null): MoodCheckinState {
    const confirmed = todayMood ? mapMoodToCanonical(todayMood) ?? null : null;
    if (!confirmed || state.status === "saving") return state;
    if (state.confirmed === confirmed && state.status === "saved") return state;
    return {
        ...state,
        selected: state.selected ?? confirmed,
        confirmed,
        pendingEventId: null,
        pendingMood: null,
        status: "saved",
        notice: state.status === "error" ? MOOD_SAVED_NOTICE : state.notice,
        error: "",
    };
}

export function confirmMoodSave(state: MoodCheckinState, saved: boolean): MoodCheckinState {
    if (state.status !== "saving" || !state.pendingMood) return state;
    if (!saved) {
        return {
            ...state,
            status: "error",
            notice: "",
            error: MOOD_SAVE_ERROR,
        };
    }
    return {
        ...state,
        selected: state.pendingMood,
        confirmed: state.pendingMood,
        pendingEventId: null,
        pendingMood: null,
        status: "saved",
        notice: MOOD_SAVED_NOTICE,
        error: "",
    };
}

export function visibleMoodNotice(state: MoodCheckinState): string {
    return state.status === "saved" ? state.notice : "";
}

export function visibleMoodReward(state: MoodCheckinState, confirmedBalance: number | null): number | null {
    if (state.status !== "saved") return null;
    return confirmedBalance;
}
