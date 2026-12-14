// Versioned badge IDs are display-only in this slice: no ledger grants or purchases.
export const MILESTONES = [
    { id: "days-7-v1", days: 7 },
    { id: "days-30-v1", days: 30 },
] as const;

export function normalizeZone(value: string): string | null {
    // Reject fixed numeric offsets; IANA zones handle daylight saving.
    if (!/^[A-Za-z][A-Za-z0-9_+/-]{0,99}$/.test(value)) return null;
    try {
        return new Intl.DateTimeFormat("en-US", { timeZone: value }).resolvedOptions().timeZone;
    } catch {
        return null;
    }
}

export function dateInZone(now: number, timeZone: string): string {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(now);
    const part = (type: "year" | "month" | "day") =>
        parts.find((p) => p.type === type)!.value;
    return `${part("year")}-${part("month")}-${part("day")}`;
}

export function milestoneSummary(daysTogether: number) {
    return {
        reachedMilestones: MILESTONES.filter((m) => m.days <= daysTogether),
        nextMilestone: MILESTONES.find((m) => m.days > daysTogether) ?? null,
    };
}
