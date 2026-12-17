import { detectSafetyConcern, SAFETY_REPLY, SAFETY_USER_NOTE, type SafetyCategory } from "./safety";

/**
 * Pure voice session rules, quota math, room naming, and LiveKit + Inworld cost estimation.
 */

export const VOICE_MODES = ["push_to_talk", "walk_with_me"] as const;
export type VoiceMode = (typeof VOICE_MODES)[number];

export const AMBIENT_SOUNDSCAPES = [
    "none",
    "cabin_hearth",
    "gentle_rain",
    "beach_waves",
] as const;
export type AmbientSoundscape = (typeof AMBIENT_SOUNDSCAPES)[number];

export const AMBIENT_SOUNDSCAPE_LABELS: Record<AmbientSoundscape, string> = {
    none: "No ambient mix",
    cabin_hearth: "Cabin Hearth",
    gentle_rain: "Gentle Rain",
    beach_waves: "Beach Waves",
};

// Monthly voice allowances (seconds of generated/active voice usage).
// Free preview allowance is small and strictly capped; Plus allowance is validated in Phase 5.
export const FREE_MONTHLY_VOICE_SECONDS = 5 * 60; // 5 min preview/demo
export const PLUS_MONTHLY_VOICE_SECONDS = 90 * 60; // 90 min hypothesis (validated in Phase 5)
export const DEFAULT_SESSION_RESERVATION_SECONDS = 5 * 60; // Reserve 5 min atomically per session start
export const MAX_SESSION_RESERVATION_SECONDS = 15 * 60;

// Reference unit rates (USD) for Phase 4-5 telemetry and unit-economics tracking.
// Actual provider invoices always govern Phase 5 go/no-go.
export const COST_RATES_USD = {
    livekitAgentPerMinute: 0.01,
    livekitWebRtcPerMinute: 0.0005,
    inworldTtsPerMillionChars: 15.0, // Midpoint between TTS-2 Flash ($10/1M) and TTS-2 On-Demand ($25/1M)
    inworldSttPerMinute: 0.004,
} as const;

export function isValidVoiceMode(value: string): value is VoiceMode {
    return (VOICE_MODES as readonly string[]).includes(value);
}

export function isValidAmbientSoundscape(value: string): value is AmbientSoundscape {
    return (AMBIENT_SOUNDSCAPES as readonly string[]).includes(value);
}

export function getMonthKey(utcMs: number): string {
    const d = new Date(utcMs);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    return `${yyyy}-${mm}`;
}

/** Opaque, PII-free room name scoped to one user session. */
export function buildOpaqueRoomName(userId: string, eventId: string): string {
    let hash = 2166136261;
    const input = `${userId}:${eventId}`;
    for (let i = 0; i < input.length; i++) {
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    const hex = (hash >>> 0).toString(16).padStart(8, "0");
    const suffix = eventId.replace(/[^a-zA-Z0-9]/g, "").slice(-8) || "session";
    return `sk_v1_${hex}_${suffix}`;
}

export function estimateVoiceSessionCostUsd(params: {
    activeSeconds: number;
    inworldTtsChars: number;
    inworldSttSeconds: number;
}): number {
    const activeMin = Math.max(0, params.activeSeconds) / 60;
    const sttMin = Math.max(0, params.inworldSttSeconds) / 60;
    const chars = Math.max(0, params.inworldTtsChars);

    const livekitCost = activeMin * (COST_RATES_USD.livekitAgentPerMinute + COST_RATES_USD.livekitWebRtcPerMinute);
    const ttsCost = (chars / 1_000_000) * COST_RATES_USD.inworldTtsPerMillionChars;
    const sttCost = sttMin * COST_RATES_USD.inworldSttPerMinute;

    return Number((livekitCost + ttsCost + sttCost).toFixed(6));
}

export function computeMonthlyQuotaLimitSeconds(planTier?: string): number {
    if (planTier === "soul_plus" || planTier === "plus") {
        return PLUS_MONTHLY_VOICE_SECONDS;
    }
    return FREE_MONTHLY_VOICE_SECONDS;
}

export type VoiceTranscriptSafetyCheck =
    | { flagged: false; content: string }
    | {
          flagged: true;
          categories: SafetyCategory[];
          safeUserPlaceholder: string;
          safeReply: string;
      };

/**
 * Ensures spoken transcripts go through the exact same crisis safety rules as text chat:
 * raw crisis speech is never persisted or embedded.
 */
export function inspectVoiceTranscript(rawTranscript: string): VoiceTranscriptSafetyCheck {
    const trimmed = rawTranscript.trim();
    const concern = detectSafetyConcern(trimmed);
    if (concern.flagged) {
        return {
            flagged: true,
            categories: concern.categories,
            safeUserPlaceholder: SAFETY_USER_NOTE,
            safeReply: SAFETY_REPLY,
        };
    }
    return { flagged: false, content: trimmed };
}
