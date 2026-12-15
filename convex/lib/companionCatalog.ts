/**
 * Shared Kindred Creator catalog (Look, Voice, Personality) & validators.
 *
 * Keeps Phase 2 free of paid third-party calls while preparing clean IDs for
 * Inworld + LiveKit voice (Phase 4) and 2.5D living art (Phase 2+).
 */

export const COMPANION_PRESET_VERSION = 2;
export const DEFAULT_COMPANION_NAME = "Kindred";
export const MAX_COMPANION_NAME_CHARS = 40;

export type AppearancePreset = {
    id: string;
    label: string;
    subtitle: string;
    accentColor: string;
    glowColor: string;
    badgeBg: string;
    motif: "hearth" | "meadow" | "starlight" | "shore";
};

export const APPEARANCE_PRESETS: readonly AppearancePreset[] = [
    {
        id: "hearthlight",
        label: "Hearthlight",
        subtitle: "Warm amber glow & cozy evening tones",
        accentColor: "#F59E0B",
        glowColor: "#FDE68A",
        badgeBg: "#2E1E16",
        motif: "hearth",
    },
    {
        id: "meadow_mist",
        label: "Meadow Mist",
        subtitle: "Soft sage & calm morning forest light",
        accentColor: "#2DD4BF",
        glowColor: "#99F6E4",
        badgeBg: "#122B2D",
        motif: "meadow",
    },
    {
        id: "starlight_calm",
        label: "Starlight Calm",
        subtitle: "Deep navy & gentle lavender twilight",
        accentColor: "#A78BFA",
        glowColor: "#DDD6FE",
        badgeBg: "#1E1B4B",
        motif: "starlight",
    },
    {
        id: "sunlit_shore",
        label: "Sunlit Shore",
        subtitle: "Clear coastal teal & soft horizon gold",
        accentColor: "#38BDF8",
        glowColor: "#BAE6FD",
        badgeBg: "#10283B",
        motif: "shore",
    },
] as const;

export type VoiceProfilePreset = {
    id: string;
    label: string;
    tone: string;
    sampleLine: string;
    provider: "inworld";
};

export const VOICE_PROFILES: readonly VoiceProfilePreset[] = [
    {
        id: "inworld_serenity",
        label: "Serenity",
        tone: "Warm, soft, and unhurried",
        sampleLine: "“Take a slow breath—there’s no rush here.”",
        provider: "inworld",
    },
    {
        id: "inworld_sunny",
        label: "Sunny",
        tone: "Bright, friendly, and gently upbeat",
        sampleLine: "“Good to see you today. What’s on your mind?”",
        provider: "inworld",
    },
    {
        id: "inworld_sage",
        label: "Sage",
        tone: "Grounded, steady, and reflective",
        sampleLine: "“Let’s look at one small step that feels right.”",
        provider: "inworld",
    },
    {
        id: "inworld_ember",
        label: "Ember",
        tone: "Rich, cozy, and reassuring",
        sampleLine: "“The fire’s warm—stay as long as you’d like.”",
        provider: "inworld",
    },
] as const;

export type PersonalityOption = {
    id: string;
    label: string;
    description: string;
};

export const CREATOR_PERSONALITIES: readonly PersonalityOption[] = [
    {
        id: "Best Friend",
        label: "Best Friend",
        description: "Warm, casual, listens first, supportive and encouraging.",
    },
    {
        id: "Gentle Soul",
        label: "Gentle Soul",
        description: "Calm, patient, low-energy, reflective and compassionate.",
    },
    {
        id: "Playful Spirit",
        label: "Playful Spirit",
        description: "Light humor, curious, upbeat; calm and gentle if you’re upset.",
    },
    {
        id: "Wise Guide",
        label: "Wise Guide",
        description: "Thoughtful, practical, and reflective without clinical advice.",
    },
] as const;

// Preserve compatibility with V1 beta preset names already stored in Convex.
export const LEGACY_BETA_PERSONALITIES = ["Grounded", "Curious", "Warm"] as const;

export const ALL_VALID_PERSONALITIES: readonly string[] = [
    ...CREATOR_PERSONALITIES.map((p) => p.id),
    ...LEGACY_BETA_PERSONALITIES,
];

export const DEFAULT_APPEARANCE_ID = APPEARANCE_PRESETS[0].id;
export const DEFAULT_VOICE_ID = VOICE_PROFILES[0].id;
export const DEFAULT_PERSONALITY_ID = CREATOR_PERSONALITIES[0].id;

export function isValidAppearancePreset(id: string): boolean {
    return APPEARANCE_PRESETS.some((p) => p.id === id);
}

export function isValidVoiceProfile(id: string): boolean {
    return VOICE_PROFILES.some((v) => v.id === id);
}

export function isValidPersonality(id: string): boolean {
    return ALL_VALID_PERSONALITIES.includes(id);
}

export function getAppearancePreset(id?: string): AppearancePreset {
    return APPEARANCE_PRESETS.find((p) => p.id === id) ?? APPEARANCE_PRESETS[0];
}

export function getVoiceProfile(id?: string): VoiceProfilePreset {
    return VOICE_PROFILES.find((v) => v.id === id) ?? VOICE_PROFILES[0];
}

export function normalizeLegacyPersonality(id?: string): string {
    if (!id) return DEFAULT_PERSONALITY_ID;
    if (CREATOR_PERSONALITIES.some((p) => p.id === id)) return id;
    if (id === "Warm") return "Best Friend";
    if (id === "Grounded") return "Gentle Soul";
    if (id === "Curious") return "Wise Guide";
    return DEFAULT_PERSONALITY_ID;
}
