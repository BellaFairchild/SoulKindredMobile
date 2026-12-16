/**
 * Pure Ambient Audio Stem Definitions (Mission M19).
 * Kept free of React Native imports so unit tests can validate stem logic directly.
 */

export type AmbientStemId = "none" | "cabin_hearth" | "gentle_rain" | "beach_waves";

export const AMBIENT_STEM_LABELS: Record<AmbientStemId, string> = {
    none: "Silence",
    cabin_hearth: "Hearth",
    gentle_rain: "Rain",
    beach_waves: "Lake",
};

export const AMBIENT_STEM_VOLUMES: Record<AmbientStemId, number> = {
    none: 0,
    cabin_hearth: 0.25,
    gentle_rain: 0.32,
    beach_waves: 0.35,
};

export function normalizeAmbientStemId(stemId?: string): AmbientStemId {
    if (
        stemId === "cabin_hearth" ||
        stemId === "gentle_rain" ||
        stemId === "beach_waves" ||
        stemId === "none"
    ) {
        return stemId;
    }
    return "none";
}

export function isAmbientStemPlayable(stemId?: string): boolean {
    return normalizeAmbientStemId(stemId) !== "none";
}
