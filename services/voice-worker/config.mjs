/**
 * Server-side LiveKit Agents + Inworld TTS/STT worker configuration.
 *
 * Deployed separately from the Expo mobile bundle. Never bundle this directory
 * into the phone app, and never store API keys in source control.
 *
 * Required server environment variables (only when owner approves Phase 4 activation):
 * - LIVEKIT_URL
 * - LIVEKIT_API_KEY
 * - LIVEKIT_API_SECRET
 * - INWORLD_API_KEY (or use LiveKit Cloud Inference with Inworld TTS/STT)
 * - ANTHROPIC_API_KEY
 */

export const INWORLD_VOICE_MAP = {
    inworld_serenity: {
        label: "Serenity",
        inworldVoiceId: process.env.INWORLD_VOICE_SERENITY || "serenity_default",
        model: process.env.INWORLD_TTS_MODEL || "inworld-tts-2-flash",
        speakingRate: 0.94,
    },
    inworld_sunny: {
        label: "Sunny",
        inworldVoiceId: process.env.INWORLD_VOICE_SUNNY || "sunny_default",
        model: process.env.INWORLD_TTS_MODEL || "inworld-tts-2-flash",
        speakingRate: 1.02,
    },
    inworld_sage: {
        label: "Sage",
        inworldVoiceId: process.env.INWORLD_VOICE_SAGE || "sage_default",
        model: process.env.INWORLD_TTS_MODEL || "inworld-tts-2-flash",
        speakingRate: 0.96,
    },
    inworld_ember: {
        label: "Ember",
        inworldVoiceId: process.env.INWORLD_VOICE_EMBER || "ember_default",
        model: process.env.INWORLD_TTS_MODEL || "inworld-tts-2-flash",
        speakingRate: 0.95,
    },
};

/**
 * Turn-detection & silence tolerance presets:
 * - push_to_talk: responds strictly when the user releases the mic button.
 * - walk_with_me: generous silence window so comfortable pauses on a walk never trigger nagging prompts.
 */
export const TURN_DETECTION_PROFILES = {
    push_to_talk: {
        allowInterruptions: true,
        minEndpointingDelayMs: 450,
        maxSilenceBeforeIdleMs: 120000,
        nudgeOnSilence: false,
    },
    walk_with_me: {
        allowInterruptions: true,
        minEndpointingDelayMs: 1400,
        maxSilenceBeforeIdleMs: 300000,
        nudgeOnSilence: false,
    },
};

export function resolveWorkerVoiceConfig(voiceProfileId) {
    return INWORLD_VOICE_MAP[voiceProfileId] || INWORLD_VOICE_MAP.inworld_serenity;
}

export function resolveTurnDetectionProfile(mode) {
    return TURN_DETECTION_PROFILES[mode] || TURN_DETECTION_PROFILES.push_to_talk;
}
