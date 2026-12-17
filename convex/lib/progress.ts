/**
 * Pure, deterministic Days Together, optional streak, Rest Mode, and milestone engine.
 *
 * Rules:
 * - One unique local check-in day (YYYY-MM-DD) per account.
 * - Lifetime Days Together never resets for inactivity; paused/rest days never count as lifetime days.
 * - Consecutive streaks are optional and freeze cleanly across Rest Mode periods without paid repairs.
 * - Bounded offline sync accepts events up to 48 hours old and rejects implausible future timestamps.
 */

export const PROGRESS_RULE_VERSION = 1;
export const OFFLINE_MAX_SYNC_AGE_MS = 48 * 60 * 60 * 1000;
export const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000;
export const TRAVEL_COOLDOWN_MS = 12 * 60 * 60 * 1000;
export const DEFAULT_WEEKLY_GOAL = 3;

export type MilestoneDefinition = {
    id: string;
    days: number;
    title: string;
    unlockLabel: string;
};

export const MILESTONE_REGISTRY: readonly MilestoneDefinition[] = [
    { id: "days_1", days: 1, title: "A New Beginning", unlockLabel: "Welcome collectible" },
    { id: "days_3", days: 3, title: "Finding Your Calm", unlockLabel: "Ambient sound" },
    { id: "days_7", days: 7, title: "Little Moments", unlockLabel: "Postcard keepsake" },
    { id: "days_14", days: 14, title: "Peaceful Path", unlockLabel: "Cabin detail" },
    { id: "days_30", days: 30, title: "Golden Moments", unlockLabel: "Sunset postcard" },
    { id: "days_60", days: 60, title: "Journey Explorer", unlockLabel: "Scene variation" },
    { id: "days_90", days: 90, title: "Kindred Keepsakes", unlockLabel: "Commemorative collection" },
    { id: "days_180", days: 180, title: "Seasons Together", unlockLabel: "Seasonal theme" },
    { id: "days_365", days: 365, title: "A Year of Moments", unlockLabel: "Anniversary keepsake" },
] as const;

export type RestPeriod = {
    startLocalDate: string;
    endLocalDate?: string;
};

export type WeekDaySlot = {
    date: string;
    label: string;
    checkedIn: boolean;
    paused: boolean;
    isToday: boolean;
};

export type ProgressProjection = {
    todayLocalDate: string;
    lifetimeDays: number;
    currentStreak: number;
    bestStreak: number;
    checkedInToday: boolean;
    daysThisWeek: number;
    weekSlots: WeekDaySlot[];
    nextMilestone: MilestoneDefinition | null;
    eligibleMilestones: MilestoneDefinition[];
};

const EVENT_ID_RE = /^[a-zA-Z0-9_-]{8,80}$/;
const LOCAL_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"] as const;

export function isValidEventId(eventId: string): boolean {
    return EVENT_ID_RE.test(eventId);
}

export function isValidLocalDate(date: string): boolean {
    if (!LOCAL_DATE_RE.test(date)) return false;
    const [y, m, d] = date.split("-").map(Number);
    const parsed = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return (
        parsed.getUTCFullYear() === y &&
        parsed.getUTCMonth() === m - 1 &&
        parsed.getUTCDate() === d
    );
}

export function isValidIanaTimeZone(timeZone: string): boolean {
    if (!timeZone || timeZone.length > 80) return false;
    try {
        new Intl.DateTimeFormat("en-CA", { timeZone }).format(0);
        return true;
    } catch {
        return false;
    }
}

export function normalizeTimeZone(candidate: string | undefined, fallback = "UTC"): string {
    const trimmed = candidate?.trim();
    if (trimmed && isValidIanaTimeZone(trimmed)) return trimmed;
    if (isValidIanaTimeZone(fallback)) return fallback;
    return "UTC";
}

/**
 * Formats a UTC millisecond timestamp into YYYY-MM-DD in the given IANA timezone.
 * Handles DST transitions and midnight crossings cleanly.
 */
export function toLocalDate(utcMs: number, timeZone: string): string {
    const safeTz = normalizeTimeZone(timeZone, "UTC");
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: safeTz,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date(utcMs));
    const year = parts.find((p) => p.type === "year")?.value ?? "1970";
    const month = parts.find((p) => p.type === "month")?.value ?? "01";
    const day = parts.find((p) => p.type === "day")?.value ?? "01";
    return `${year}-${month}-${day}`;
}

/** Pure calendar-day arithmetic on YYYY-MM-DD using UTC noon to avoid DST drift. */
export function addLocalDays(localDate: string, deltaDays: number): string {
    const [y, m, d] = localDate.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
    const yyyy = String(dt.getUTCFullYear()).padStart(4, "0");
    const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(dt.getUTCDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

export function diffLocalDays(startLocalDate: string, endLocalDate: string): number {
    const [sy, sm, sd] = startLocalDate.split("-").map(Number);
    const [ey, em, ed] = endLocalDate.split("-").map(Number);
    const a = Date.UTC(sy, sm - 1, sd, 12, 0, 0);
    const b = Date.UTC(ey, em - 1, ed, 12, 0, 0);
    return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

/** Returns the 7 YYYY-MM-DD dates for the Monday–Sunday local week containing `localDate`. */
export function getLocalWeekDates(localDate: string): string[] {
    const [y, m, d] = localDate.split("-").map(Number);
    const utcDay = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay(); // 0=Sun..6=Sat
    const daysSinceMonday = (utcDay + 6) % 7;
    const monday = addLocalDays(localDate, -daysSinceMonday);
    return Array.from({ length: 7 }, (_, idx) => addLocalDays(monday, idx));
}

export function mergeRestPeriods(periods: readonly RestPeriod[]): RestPeriod[] {
    const valid = periods
        .filter((p) => isValidLocalDate(p.startLocalDate) && (!p.endLocalDate || isValidLocalDate(p.endLocalDate)))
        .map((p) => ({
            startLocalDate: p.startLocalDate,
            ...(p.endLocalDate ? { endLocalDate: p.endLocalDate < p.startLocalDate ? p.startLocalDate : p.endLocalDate } : {}),
        }))
        .sort((a, b) => a.startLocalDate.localeCompare(b.startLocalDate));

    const merged: RestPeriod[] = [];
    for (const current of valid) {
        const last = merged[merged.length - 1];
        if (!last) {
            merged.push(current);
            continue;
        }
        // If previous period is still open, it already subsumes any later start date.
        if (!last.endLocalDate) {
            continue;
        }
        const dayAfterLast = addLocalDays(last.endLocalDate, 1);
        if (current.startLocalDate <= dayAfterLast) {
            if (!current.endLocalDate) {
                delete last.endLocalDate;
            } else if (current.endLocalDate > last.endLocalDate) {
                last.endLocalDate = current.endLocalDate;
            }
        } else {
            merged.push(current);
        }
    }
    return merged;
}

export function isDatePaused(
    localDate: string,
    restPeriods: readonly RestPeriod[],
    openEndLocalDate: string
): boolean {
    for (const period of restPeriods) {
        const end = period.endLocalDate ?? openEndLocalDate;
        if (localDate >= period.startLocalDate && localDate <= end) {
            return true;
        }
    }
    return false;
}

export function computeProgressProjection(params: {
    checkinDates: readonly string[];
    restPeriods: readonly RestPeriod[];
    todayLocalDate: string;
}): ProgressProjection {
    const uniqueSorted = Array.from(
        new Set(params.checkinDates.filter(isValidLocalDate))
    ).sort();
    const checkinSet = new Set(uniqueSorted);
    const mergedRest = mergeRestPeriods(params.restPeriods);
    const today = params.todayLocalDate;

    const lifetimeDays = uniqueSorted.length;
    const checkedInToday = checkinSet.has(today);

    // Consecutive streak: if today isn't checked in yet, evaluate from yesterday so an
    // in-progress day doesn't prematurely zero out an active streak.
    let currentStreak = 0;
    if (uniqueSorted.length > 0) {
        const earliest = uniqueSorted[0];
        const openEnd = today;
        let cursor = checkedInToday ? today : addLocalDays(today, -1);
        // Guard upper bound against pathological spans while supporting multi-decade history.
        let guard = 0;
        while (cursor >= earliest && guard < 20000) {
            guard += 1;
            if (checkinSet.has(cursor)) {
                currentStreak += 1;
                cursor = addLocalDays(cursor, -1);
                continue;
            }
            if (isDatePaused(cursor, mergedRest, openEnd)) {
                cursor = addLocalDays(cursor, -1);
                continue;
            }
            break;
        }
    }

    // Best streak: walk forward across the user's check-in history, freezing on rest days.
    let bestStreak = 0;
    if (uniqueSorted.length > 0) {
        const first = uniqueSorted[0];
        const last = uniqueSorted[uniqueSorted.length - 1];
        const openEnd = last > today ? last : today;
        let run = 0;
        let cursor = first;
        let guard = 0;
        while (cursor <= last && guard < 20000) {
            guard += 1;
            if (checkinSet.has(cursor)) {
                run += 1;
                if (run > bestStreak) bestStreak = run;
            } else if (!isDatePaused(cursor, mergedRest, openEnd)) {
                run = 0;
            }
            cursor = addLocalDays(cursor, 1);
        }
    }
    if (currentStreak > bestStreak) bestStreak = currentStreak;

    const weekDates = getLocalWeekDates(today);
    const weekSlots: WeekDaySlot[] = weekDates.map((date, idx) => {
        const checkedIn = checkinSet.has(date);
        return {
            date,
            label: WEEKDAY_LABELS[idx],
            checkedIn,
            paused: !checkedIn && isDatePaused(date, mergedRest, today),
            isToday: date === today,
        };
    });
    const daysThisWeek = weekSlots.filter((s) => s.checkedIn).length;

    const eligibleMilestones = MILESTONE_REGISTRY.filter((m) => lifetimeDays >= m.days);
    const nextMilestone = MILESTONE_REGISTRY.find((m) => lifetimeDays < m.days) ?? null;

    return {
        todayLocalDate: today,
        lifetimeDays,
        currentStreak,
        bestStreak,
        checkedInToday,
        daysThisWeek,
        weekSlots,
        nextMilestone,
        eligibleMilestones,
    };
}

export type TimestampValidationResult =
    | { ok: true; effectiveUtcMs: number }
    | { ok: false; reason: "future_timestamp" | "stale_offline" | "invalid_timestamp" };

export function validateCheckinTimestamp(params: {
    nowMs: number;
    clientTimestamp?: number;
}): TimestampValidationResult {
    if (params.clientTimestamp === undefined) {
        return { ok: true, effectiveUtcMs: params.nowMs };
    }
    if (!Number.isFinite(params.clientTimestamp) || params.clientTimestamp <= 0) {
        return { ok: false, reason: "invalid_timestamp" };
    }
    if (params.clientTimestamp > params.nowMs + MAX_FUTURE_SKEW_MS) {
        return { ok: false, reason: "future_timestamp" };
    }
    if (params.nowMs - params.clientTimestamp > OFFLINE_MAX_SYNC_AGE_MS) {
        return { ok: false, reason: "stale_offline" };
    }
    return { ok: true, effectiveUtcMs: Math.round(params.clientTimestamp) };
}

/**
 * Prevents double-awarding via rapid forward timezone hopping while preserving
 * legitimate same-timezone midnight crossings and normal cross-timezone travel.
 */
export function isTimezoneHopCooldown(params: {
    previousLocalDate?: string;
    previousUtcMs?: number;
    previousTimeZone?: string;
    nextLocalDate: string;
    nextUtcMs: number;
    nextTimeZone: string;
}): boolean {
    if (!params.previousLocalDate || !params.previousUtcMs || !params.previousTimeZone) {
        return false;
    }
    if (params.previousTimeZone === params.nextTimeZone) {
        return false;
    }
    if (params.nextLocalDate <= params.previousLocalDate) {
        return false;
    }
    const elapsedMs = params.nextUtcMs - params.previousUtcMs;
    return elapsedMs >= 0 && elapsedMs < TRAVEL_COOLDOWN_MS;
}
