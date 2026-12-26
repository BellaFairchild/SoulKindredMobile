import { Audio } from "expo-av";
import { VOICE_ENABLED } from "@/constants/features";
import type { AmbientSoundscape, VoiceMode } from "../../../convex/lib/voiceSession";

const BEACH_WAVES_AUDIO = require("../../../assets/sounds/Beach_Waves.mp3");

export type VoiceConnectionState =
    | "idle"
    | "preview_locked"
    | "requesting_mic"
    | "connecting"
    | "connected"
    | "muted"
    | "interrupted"
    | "error";

export type LiveKitSessionGrant = {
    sessionId: string;
    roomName: string;
    livekitUrl: string;
    token: string;
    expiresAt: number;
    voiceProfileId: string;
    mode: VoiceMode;
    ambientSoundscape: AmbientSoundscape;
    reservedSeconds: number;
};

/**
 * Requests microphone permission strictly on explicit user opt-in.
 * Denial returns cleanly without throwing so the user can return to text chat.
 */
export async function requestVoiceMicrophonePermission(): Promise<"granted" | "denied"> {
    try {
        const result = await Audio.requestPermissionsAsync();
        return result.granted ? "granted" : "denied";
    } catch {
        return "denied";
    }
}

/**
 * Lightweight ambient soundscape controller for Walk-With-Me & quiet presence.
 * Currently plays the bundled Beach Waves loop locally with zero network/API cost.
 */
export class AmbientSoundscapePlayer {
    private sound: Audio.Sound | null = null;
    private activeTrack: AmbientSoundscape = "none";
    private playGeneration = 0;

    async play(track: AmbientSoundscape, volume = 0.25): Promise<boolean> {
        const generation = ++this.playGeneration;
        await this.unloadCurrentSound();
        if (generation !== this.playGeneration) return false;
        this.activeTrack = track;
        if (track === "none") return true;
        if (track !== "beach_waves") {
            // Cabin Hearth and Gentle Rain stems plug in here once licensed stems are bundled.
            return false;
        }
        try {
            const { sound } = await Audio.Sound.createAsync(BEACH_WAVES_AUDIO, {
                isLooping: true,
                volume,
                shouldPlay: true,
            });
            if (generation !== this.playGeneration) {
                try {
                    await sound.stopAsync();
                    await sound.unloadAsync();
                } catch {
                    // Ignore cleanup if stop raced with sound creation.
                }
                return false;
            }
            this.sound = sound;
            return true;
        } catch {
            return false;
        }
    }

    async stop(): Promise<void> {
        this.playGeneration += 1;
        this.activeTrack = "none";
        await this.unloadCurrentSound();
    }

    private async unloadCurrentSound(): Promise<void> {
        if (!this.sound) return;
        const current = this.sound;
        this.sound = null;
        try {
            await current.stopAsync();
            await current.unloadAsync();
        } catch {
            // Ignore cleanup errors on unmount.
        }
    }

    getCurrentTrack(): AmbientSoundscape {
        return this.activeTrack;
    }
}

export type LiveKitTransportConnectResult =
    | { ok: true; disconnect: () => Promise<void> }
    | { ok: false; reason: "feature_disabled" | "native_sdk_unavailable" | "connection_failed"; message: string };

/**
 * LiveKit room transport adapter.
 * Keeps VOICE_ENABLED = false strictly enforced until Phase 4 dev-build QA & owner sign-off,
 * and avoids hard-requiring native WebRTC binaries in Expo Go or offline web exports.
 */
export async function connectLiveKitVoiceRoom(
    grant: LiveKitSessionGrant
): Promise<LiveKitTransportConnectResult> {
    if (!VOICE_ENABLED) {
        return {
            ok: false,
            reason: "feature_disabled",
            message: "Voice sessions are currently off while Phase 4 is gated. Text chat is ready anytime.",
        };
    }

    if (!grant.livekitUrl || !grant.token) {
        return {
            ok: false,
            reason: "connection_failed",
            message: "Voice connection details are missing. Returning to text chat.",
        };
    }

    // Native @livekit/react-native integration connects here in Expo dev builds once enabled.
    return {
        ok: false,
        reason: "native_sdk_unavailable",
        message: "Live voice requires an Expo development build with LiveKit enabled. Text chat remains available.",
    };
}
