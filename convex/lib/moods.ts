// Canonical Aurora moods in Journal slider order. Calm is the default center.
export const AURORA_EMOTIONS = ["Tired", "Happy", "Energized", "Calm", "Thoughtful", "Stressed"] as const;
export type AuroraEmotion = (typeof AURORA_EMOTIONS)[number];

export const LEGACY_AURORA_EMOTIONS = ["Sad", "Neutral", "Inspired"] as const;
export type LegacyAuroraEmotion = (typeof LEGACY_AURORA_EMOTIONS)[number];

export const ACCEPTED_MOOD_EMOTIONS = [
    ...AURORA_EMOTIONS,
    ...LEGACY_AURORA_EMOTIONS,
] as const;
export type AcceptedMoodEmotion = (typeof ACCEPTED_MOOD_EMOTIONS)[number];

export const DEFAULT_MOOD_INDEX = AURORA_EMOTIONS.indexOf("Calm");
export const QUICK_CHECKIN_INTENSITY = 3;
export const AURORA_MOOD_CHART_MAX = 5;

const LEGACY_MOOD_MAP: Record<LegacyAuroraEmotion, AuroraEmotion> = {
    Sad: "Stressed",
    Neutral: "Calm",
    Inspired: "Energized",
};

// Chart values follow a calm valence scale so historical logs stay readable.
const CHART_VALUES: Record<AuroraEmotion, number> = {
    Stressed: 0,
    Tired: 1,
    Calm: 2,
    Thoughtful: 3,
    Happy: 4,
    Energized: 5,
};

export function isAuroraEmotion(value: string): value is AuroraEmotion {
    return (AURORA_EMOTIONS as readonly string[]).includes(value);
}

export function isAcceptedMoodEmotion(value: string): value is AcceptedMoodEmotion {
    return (ACCEPTED_MOOD_EMOTIONS as readonly string[]).includes(value);
}

export function mapMoodToCanonical(value: string): AuroraEmotion | undefined {
    if (isAuroraEmotion(value)) return value;
    if ((LEGACY_AURORA_EMOTIONS as readonly string[]).includes(value)) {
        return LEGACY_MOOD_MAP[value as LegacyAuroraEmotion];
    }
    return undefined;
}

export function auroraMoodChartValue(value: string): number | undefined {
    const canonical = mapMoodToCanonical(value);
    return canonical === undefined ? undefined : CHART_VALUES[canonical];
}

export function wrapMoodIndex(index: number, length = AURORA_EMOTIONS.length): number {
    return ((index % length) + length) % length;
}

export function stepMoodIndex(index: number, delta: number): number {
    return wrapMoodIndex(index + delta);
}

export function sliderNeighborIndex(center: number, offset: number): number {
    return wrapMoodIndex(center + offset);
}

export function shouldAnimateMoodChange(reduceMotion: boolean): boolean {
    return !reduceMotion;
}
