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

    const resetOff = useCallback((message = "") => {
        setAmbientOn(false);
        setError(message);
    }, []);

    const stopAndReset = useCallback(
        async (reason: "scene_exit" | "app_background" | "account_switch" | "sign_out" = "scene_exit") => {
            const epoch = uiEpochRef.current;
            await stopSanctuaryAmbient(reason);
            if (epoch !== uiEpochRef.current) return;
            if (getSharedSanctuaryAmbientController().getState().playing) return;
            resetOff();
        },
        [resetOff],
    );

    useEffect(() => {
        uiEpochRef.current += 1;
        resetOff();
        void stopSanctuaryAmbient("scene_exit");
    }, [sceneId, resetOff]);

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
        if (ambientOn) {
            uiEpochRef.current += 1;
            await stopSanctuaryAmbient("scene_exit");
            resetOff();
            return;
        }
        setError("");
        const epoch = ++uiEpochRef.current;
        const played = await getSharedSanctuaryAmbientController().play(
            sceneIdRef.current,
            volumeRef.current,
        );
        if (epoch !== uiEpochRef.current) return;
        const state = getSharedSanctuaryAmbientController().getState();
        if (!played) {
            if (state.playing) return;
            resetOff(state.lastError === "unavailable" ? AUDIO_UNAVAILABLE_COPY : "");
            return;
        }
        if (volumeRef.current !== state.volume) {
            await getSharedSanctuaryAmbientController().setVolume(volumeRef.current);
        }
        if (epoch !== uiEpochRef.current) return;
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
