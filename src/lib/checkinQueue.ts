import AsyncStorage from "@react-native-async-storage/async-storage";

export type QueuedCheckinEvent = {
    eventId: string;
    clientTimestamp: number;
    timeZone: string;
};

const STORAGE_PREFIX = "soulkindred:checkin_queue:v1:";
const MAX_QUEUED_EVENTS = 10;

function storageKey(userId: string): string {
    return `${STORAGE_PREFIX}${userId}`;
}

export function getDeviceTimeZone(): string {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch {
        return "UTC";
    }
}

export async function loadQueuedCheckins(userId: string): Promise<QueuedCheckinEvent[]> {
    try {
        const raw = await AsyncStorage.getItem(storageKey(userId));
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(
            (item): item is QueuedCheckinEvent =>
                Boolean(item) &&
                typeof item.eventId === "string" &&
                typeof item.clientTimestamp === "number" &&
                typeof item.timeZone === "string"
        );
    } catch {
        return [];
    }
}

export async function enqueueOfflineCheckin(
    userId: string,
    event: QueuedCheckinEvent
): Promise<QueuedCheckinEvent[]> {
    const existing = await loadQueuedCheckins(userId);
    if (existing.some((item) => item.eventId === event.eventId)) {
        return existing;
    }
    const next = [...existing, event].slice(-MAX_QUEUED_EVENTS);
    try {
        await AsyncStorage.setItem(storageKey(userId), JSON.stringify(next));
    } catch {
        // Storage failures should never crash the Home screen.
    }
    return next;
}

export async function removeQueuedCheckins(
    userId: string,
    resolvedEventIds: readonly string[]
): Promise<QueuedCheckinEvent[]> {
    const resolved = new Set(resolvedEventIds);
    const existing = await loadQueuedCheckins(userId);
    const remaining = existing.filter((item) => !resolved.has(item.eventId));
    try {
        if (remaining.length === 0) {
            await AsyncStorage.removeItem(storageKey(userId));
        } else {
            await AsyncStorage.setItem(storageKey(userId), JSON.stringify(remaining));
        }
    } catch {
        // Ignore storage write errors gracefully.
    }
    return remaining;
}
