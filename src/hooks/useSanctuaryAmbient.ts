import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import {
    SANCTUARY_AMBIENT_DEFAULT_VOLUME,
    sanctuaryHasApprovedAmbientLoop,
} from "@/audio/sanctuaryAmbientCatalog";
import {
    getSharedSanctuaryAmbientController,
    stopSanctuaryAmbient,
} from "@/audio/sanctuaryAmbientPlayer";
import { shouldStopSanctuaryAmbientForAppState } from "@/audio/sanctuaryAmbientLifecycle";

const AUDIO_UNAVAILABLE_COPY = "Ambient sound could not start. This sanctuary stays quiet.";

export function useSanctuaryAmbient(sceneId: string) {
    const available = sanctuaryHasApprovedAmbientLoop(sceneId);
    const [ambientOn, setAmbientOn] = useState(false);
    const [volume, setVolumeState] = useState(SANCTUARY_AMBIENT_DEFAULT_VOLUME);
    const [error, setError] = useState("");
    const volumeRef = useRef(volume);
    volumeRef.current = volume;
    const sceneIdRef = useRef(sceneId);
    sceneIdRef.current = sceneId;
    const uiEpochRef = useRef(0);
    const pendingRef = useRef(false);

    const resetOff = useCallback((message = "") => {
        pendingRef.current = false;
        setAmbientOn(false);
        setError(message);
    }, []);

    const syncFromController = useCallback(() => {
        const state = getSharedSanctuaryAmbientController().getState();
        const ownsPlayback = state.playing && state.sceneId === sceneIdRef.current;
        if (ownsPlayback) return;
        if (pendingRef.current) return;
        if (state.lastError === "unavailable" && state.lastStopReason === "audio_error") {
            resetOff(AUDIO_UNAVAILABLE_COPY);
            return;
        }
        resetOff();
    }, [resetOff]);

    const stopAndReset = useCallback(
        async (reason: "scene_exit" | "app_background" | "account_switch" | "sign_out" = "scene_exit") => {
            const epoch = ++uiEpochRef.current;
            pendingRef.current = false;
            await stopSanctuaryAmbient(reason);
            if (epoch !== uiEpochRef.current) return;
            resetOff();
        },
        [resetOff],
    );

    useEffect(() => {
        uiEpochRef.current += 1;
        resetOff();
        void stopSanctuaryAmbient("scene_exit");
    }, [sceneId, resetOff]);

    useEffect(() => {
        return getSharedSanctuaryAmbientController().subscribe(syncFromController);
    }, [syncFromController]);

    useFocusEffect(
        useCallback(() => {
            return () => {
                void stopAndReset("scene_exit");
            };
        }, [stopAndReset]),
    );

    useEffect(() => {
        const sub = AppState.addEventListener("change", (nextState) => {
            if (!shouldStopSanctuaryAmbientForAppState(nextState)) return;
            void stopAndReset("app_background");
        });
        return () => {
            sub.remove();
            void stopSanctuaryAmbient("scene_exit");
        };
    }, [stopAndReset]);

    const toggleAmbient = useCallback(async () => {
        if (!available) {
            resetOff();
            return;
        }
        if (ambientOn || pendingRef.current) {
            uiEpochRef.current += 1;
            pendingRef.current = false;
            await stopSanctuaryAmbient("scene_exit");
            resetOff();
            return;
        }
        setError("");
        pendingRef.current = true;
        const epoch = ++uiEpochRef.current;
        const played = await getSharedSanctuaryAmbientController().play(
            sceneIdRef.current,
            volumeRef.current,
        );
        if (epoch !== uiEpochRef.current) return;
        const state = getSharedSanctuaryAmbientController().getState();
        if (!played || !state.playing || state.sceneId !== sceneIdRef.current) {
            pendingRef.current = false;
            if (state.playing && state.sceneId !== sceneIdRef.current) {
                resetOff();
                return;
            }
            resetOff(state.lastError === "unavailable" ? AUDIO_UNAVAILABLE_COPY : "");
            return;
        }
        if (volumeRef.current !== state.volume) {
            await getSharedSanctuaryAmbientController().setVolume(volumeRef.current);
        }
        if (epoch !== uiEpochRef.current) return;
        const latest = getSharedSanctuaryAmbientController().getState();
        pendingRef.current = false;
        if (!latest.playing || latest.sceneId !== sceneIdRef.current) {
            resetOff(latest.lastError === "unavailable" ? AUDIO_UNAVAILABLE_COPY : "");
            return;
        }
        setAmbientOn(true);
    }, [ambientOn, available, resetOff]);

    const setVolume = useCallback(async (nextVolume: number) => {
        setVolumeState(nextVolume);
        volumeRef.current = nextVolume;
        await getSharedSanctuaryAmbientController().setVolume(nextVolume);
        const state = getSharedSanctuaryAmbientController().getState();
        if (state.lastError === "unavailable" && !state.playing) {
            resetOff(AUDIO_UNAVAILABLE_COPY);
        }
    }, [resetOff]);

    return {
        available,
        ambientOn,
        volume,
        error,
        toggleAmbient,
        setVolume,
        stopAndReset,
    };
}
