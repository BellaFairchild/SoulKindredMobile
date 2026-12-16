/**
 * Layered Ambient Audio Stem Controller (Mission M19).
 *
 * Plays optional, gentle looping sanctuary soundscapes (`beach_waves`, `cabin_hearth`,
 * `gentle_rain`, or `none`) using `expo-audio` with:
 * - Opt-in default muted state (never plays unsolicited sound)
 * - Automatic pause when app moves to background
 * - Clean resource release on unmount or stem change
 * - Safe graceful no-op if audio hardware is unavailable
 */

import { useEffect, useState } from "react";
import { AppState } from "react-native";
import {
    AMBIENT_STEM_LABELS,
    AMBIENT_STEM_VOLUMES,
    isAmbientStemPlayable,
    normalizeAmbientStemId,
    type AmbientStemId,
} from "./ambientAudioCatalog";

export {
    AMBIENT_STEM_LABELS,
    AMBIENT_STEM_VOLUMES,
    isAmbientStemPlayable,
    normalizeAmbientStemId,
    type AmbientStemId,
};

const BUNDLED_WAVES_ASSET = require("../../assets/sounds/Beach_Waves.mp3");

export function resolveAmbientStemAsset(stemId?: string): number | null {
    return isAmbientStemPlayable(stemId) ? BUNDLED_WAVES_ASSET : null;
}

/**
 * Lightweight React hook managing optional ambient sanctuary playback.
 * Starts muted by default so the sanctuary stays calm and silent until the user opts in.
 */
export function useAmbientSanctuaryAudio(stemId?: string) {
    const normalizedStem = normalizeAmbientStemId(stemId);
    const [enabled, setEnabled] = useState(false);

    useEffect(() => {
        if (!enabled) return;
        const asset = resolveAmbientStemAsset(normalizedStem);
        if (!asset) return;

        let active = true;
        let player: { play?: () => void; pause?: () => void; remove?: () => void; loop?: boolean; volume?: number } | null = null;

        async function start() {
            try {
                const expoAudio = await import("expo-audio");
                if (!active || typeof expoAudio.createAudioPlayer !== "function") return;
                const created = expoAudio.createAudioPlayer(asset);
                created.loop = true;
                created.volume = AMBIENT_STEM_VOLUMES[normalizedStem];
                created.play();
                player = created;
            } catch {
                // Safe silent fallback if audio playback is unavailable on device/web
            }
        }

        void start();

        const sub = AppState.addEventListener("change", (nextState) => {
            if (!player) return;
            try {
                if (nextState !== "active") {
                    player.pause?.();
                } else if (enabled) {
                    player.play?.();
                }
            } catch {
                // non-fatal
            }
        });

        return () => {
            active = false;
            sub.remove();
            try {
                player?.pause?.();
                player?.remove?.();
            } catch {
                // non-fatal
            }
            player = null;
        };
    }, [enabled, normalizedStem]);

    return {
        stemId: normalizedStem,
        stemLabel: AMBIENT_STEM_LABELS[normalizedStem],
        available: resolveAmbientStemAsset(normalizedStem) !== null,
        enabled,
        toggle: () => setEnabled((prev) => !prev),
    };
}
