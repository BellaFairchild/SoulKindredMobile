// Emotional category is distinct from intensity. The quick check-in doesn't ask
// for intensity, so it uses an explicitly disclosed midpoint default.
export {
    AURORA_EMOTIONS,
    AURORA_MOOD_CHART_MAX,
    DEFAULT_MOOD_INDEX,
    QUICK_CHECKIN_INTENSITY,
    auroraMoodChartValue,
    mapMoodToCanonical,
    shouldAnimateMoodChange,
    sliderNeighborIndex,
    stepMoodIndex,
    wrapMoodIndex,
    type AuroraEmotion,
} from "../../convex/lib/moods";

import {
    AURORA_EMOTIONS,
    auroraMoodChartValue,
    mapMoodToCanonical,
} from "../../convex/lib/moods";

export function auroraEmotionForQuickMood(index: number): (typeof AURORA_EMOTIONS)[number] | undefined {
    return AURORA_EMOTIONS[index];
}

export function recentAuroraMoodPoints(rows: readonly { emotion: string; timestamp: number }[]) {
    return [...rows]
        .map(row => {
            const value = auroraMoodChartValue(row.emotion);
            return value === undefined ? null : { timestamp: row.timestamp, value, emotion: mapMoodToCanonical(row.emotion) };
        })
        .filter((row): row is { timestamp: number; value: number; emotion: NonNullable<ReturnType<typeof mapMoodToCanonical>> } => row !== null)
        .sort((a, b) => a.timestamp - b.timestamp)
        .slice(-7)
        .map(row => ({
            timestamp: row.timestamp,
            value: row.value,
        }));
}

export function latestMappedMood(rows: readonly { emotion: string; timestamp: number }[] | undefined) {
    if (!rows?.length) return undefined;
    const latest = [...rows].sort((a, b) => b.timestamp - a.timestamp)[0];
    return latest ? mapMoodToCanonical(latest.emotion) : undefined;
}

export function moodLocalDate(timestamp: number, timeZone: string) {
    try {
        return new Intl.DateTimeFormat("en-CA", {
            timeZone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).format(new Date(timestamp));
    } catch {
        return new Date(timestamp).toISOString().slice(0, 10);
    }
}

export function latestMappedMoodToday(
    rows: readonly { emotion: string; timestamp: number }[] | undefined,
    timeZone: string,
    now = Date.now(),
) {
    if (!rows?.length) return undefined;
    const today = moodLocalDate(now, timeZone);
    const todays = rows.filter(row => moodLocalDate(row.timestamp, timeZone) === today);
    return latestMappedMood(todays);
}

export function latestMappedCheckinToday(
    rows: readonly { emotion: string; timestamp: number; checkinEventId?: string }[] | undefined,
    timeZone: string,
    now = Date.now(),
) {
    return latestMappedMoodToday(rows?.filter(row => !!row.checkinEventId), timeZone, now);
}
