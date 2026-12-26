import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useAuth } from "@clerk/clerk-expo";
import { stopSanctuaryAmbient } from "@/audio/sanctuaryAmbientPlayer";
import { shouldStopSanctuaryAmbientForAppState } from "@/audio/sanctuaryAmbientLifecycle";

/** App-wide stop rules for sanctuary ambience. Renders nothing. */
export function SanctuaryAmbientLifecycle() {
    const { userId, isLoaded } = useAuth();
    const previousUserId = useRef<string | null | undefined>(undefined);

    useEffect(() => {
        const sub = AppState.addEventListener("change", (nextState) => {
            if (!shouldStopSanctuaryAmbientForAppState(nextState)) return;
            void stopSanctuaryAmbient("app_background");
        });
        return () => sub.remove();
    }, []);

    useEffect(() => {
        if (!isLoaded) return;
        const previous = previousUserId.current;
        previousUserId.current = userId ?? null;
        if (previous === undefined) return;
        if (previous === (userId ?? null)) return;
        void stopSanctuaryAmbient(userId ? "account_switch" : "sign_out");
    }, [isLoaded, userId]);

    return null;
}
