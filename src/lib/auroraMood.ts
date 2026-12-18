// Emotional category is distinct from intensity. The quick check-in doesn't ask
// for intensity, so it uses an explicitly disclosed midpoint default.
export const AURORA_EMOTIONS = ["Sad", "Neutral", "Calm", "Happy", "Inspired"] as const;
export const QUICK_CHECKIN_INTENSITY = 3;

export function auroraEmotionForQuickMood(index: number): (typeof AURORA_EMOTIONS)[number] | undefined {
    return AURORA_EMOTIONS[index];
}

export function recentAuroraMoodPoints(rows: readonly { emotion: string; timestamp: number }[]) {
    return [...rows]
        .filter(row => AURORA_EMOTIONS.some(emotion => emotion === row.emotion))
        .sort((a, b) => a.timestamp - b.timestamp)
        .slice(-7)
        .map(row => ({
            timestamp: row.timestamp,
            value: AURORA_EMOTIONS.findIndex(emotion => emotion === row.emotion),
        }));
}
