import { mapMoodToCanonical, type AuroraEmotion } from "./auroraMood";

export type MoodSaveStatus = "idle" | "saving" | "saved" | "error";

export type MoodCheckinState = {
    accountId: string;
    selected: AuroraEmotion | null;
    confirmed: AuroraEmotion | null;
    confirmedLocalDate: string | null;
    pendingEventId: string | null;
    pendingMood: AuroraEmotion | null;
    pendingLocalDate: string | null;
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
    localDate?: string | null,
): MoodCheckinState {
    const confirmed = restoredToday ? mapMoodToCanonical(restoredToday) ?? null : null;
    const selected = confirmed ?? (lastMood ? mapMoodToCanonical(lastMood) ?? null : null);
    return {
        accountId,
        selected,
        confirmed,
        confirmedLocalDate: confirmed ? localDate ?? null : null,
        pendingEventId: null,
        pendingMood: null,
        pendingLocalDate: null,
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
    localDate?: string | null,
): MoodCheckinState {
    if (state.accountId === accountId) return state;
    return createMoodCheckinState(accountId, restoredToday, lastMood, localDate);
}

export function beginMoodSave(
    state: MoodCheckinState,
    mood: string,
    eventId: string,
    localDate?: string | null,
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
    // Reuse the unresolved event only when retrying the same mood on the same
    // local day. A new day or a different mood gets a new event.
    const sameLocalDay = !localDate || !state.pendingLocalDate || state.pendingLocalDate === localDate;
    const reusePending = state.status === "error" && !!state.pendingEventId && state.pendingMood === canonical && sameLocalDay;
    return {
        shouldWrite: true,
        state: {
            ...state,
            selected: canonical,
            pendingMood: canonical,
            pendingEventId: reusePending ? state.pendingEventId : eventId,
            pendingLocalDate: localDate ?? state.pendingLocalDate,
            status: "saving",
            notice: "",
            error: "",
        },
    };
}

export function reconcileConfirmedMood(state: MoodCheckinState, todayMood?: string | null, localDate?: string | null): MoodCheckinState {
    const confirmed = todayMood ? mapMoodToCanonical(todayMood) ?? null : null;
    if (!confirmed || state.status === "saving") return state;
    if (state.confirmed === confirmed && state.status === "saved") return state;
    return {
        ...state,
        selected: state.selected ?? confirmed,
        confirmed,
        confirmedLocalDate: localDate ?? state.confirmedLocalDate,
        pendingEventId: null,
        pendingMood: null,
        pendingLocalDate: null,
        status: "saved",
        notice: state.status === "error" ? MOOD_SAVED_NOTICE : state.notice,
        error: "",
    };
}

export function confirmMoodSave(state: MoodCheckinState, saved: boolean, localDate?: string | null): MoodCheckinState {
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
        confirmedLocalDate: localDate ?? state.confirmedLocalDate,
        pendingEventId: null,
        pendingMood: null,
        pendingLocalDate: null,
        status: "saved",
        notice: MOOD_SAVED_NOTICE,
        error: "",
    };
}

export function applyConfirmedMoodSave(
    state: MoodCheckinState,
    saved: boolean,
    savedLocalDate?: string | null,
    currentLocalDate?: string | null,
    restoredToday?: string | null,
    lastMood?: string | null,
): MoodCheckinState {
    const next = confirmMoodSave(state, saved, savedLocalDate);
    if (!saved || next.status !== "saved") return next;
    if (savedLocalDate && currentLocalDate && savedLocalDate !== currentLocalDate) {
        return syncMoodCheckinFromHistory(next, restoredToday, lastMood, currentLocalDate);
    }
    return next;
}

export function syncMoodCheckinFromHistory(
    state: MoodCheckinState,
    restoredToday?: string | null,
    lastMood?: string | null,
    currentLocalDate?: string | null,
): MoodCheckinState {
    if (state.status === "saving") return state;
    const today = restoredToday ? mapMoodToCanonical(restoredToday) ?? null : null;
    const previous = lastMood ? mapMoodToCanonical(lastMood) ?? null : null;
    if (state.status === "error") {
        if (today && (today === state.pendingMood || today === state.selected)) {
            return reconcileConfirmedMood(state, today, currentLocalDate);
        }
        return state;
    }
    if (!today) {
        if (state.confirmed && currentLocalDate && state.confirmedLocalDate === currentLocalDate) {
            return state;
        }
        if (!state.confirmed && (state.selected || !previous)) return state;
        return {
            ...state,
            selected: state.selected ?? previous,
            confirmed: null,
            confirmedLocalDate: null,
            pendingEventId: null,
            pendingMood: null,
            pendingLocalDate: null,
            status: "idle",
            notice: "",
            error: "",
        };
    }
    if (state.confirmed === today && state.status === "saved") return state;
    if (state.confirmed) return state;
    return createMoodCheckinState(state.accountId, today, previous, currentLocalDate);
}

export function visibleMoodNotice(state: MoodCheckinState): string {
    return state.status === "saved" ? state.notice : "";
}

export function visibleMoodReward(state: MoodCheckinState, confirmedBalance: number | null): number | null {
    if (state.status !== "saved") return null;
    return confirmedBalance;
}
