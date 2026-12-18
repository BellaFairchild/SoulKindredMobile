import AsyncStorage from "@react-native-async-storage/async-storage";

export type QueuedCheckinEvent = {
    eventId: string;
    clientTimestamp: number;
    timeZone: string;
};

const STORAGE_PREFIX = "soulkindred:checkin_queue:v1:";
const MAX_QUEUED_EVENTS = 10;

// Serialize read/modify/write operations per account. A failed operation must
// not block later retries, and unrelated accounts must not share a lock.
const operations = new Map<string, Promise<void>>();

function storageKey(userId: string): string {
    return `${STORAGE_PREFIX}${userId}`;
}

function serialize<T>(userId: string, operation: () => Promise<T>): Promise<T> {
    const result = (operations.get(userId) ?? Promise.resolve()).then(operation);
    const tail = result.then(() => undefined, () => undefined);
    operations.set(userId, tail);
    void tail.then(() => {
        if (operations.get(userId) === tail) operations.delete(userId);
    });
    return result;
}

export function getDeviceTimeZone(): string {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch {
        return "UTC";
    }
}

function isQueuedEvent(item: unknown): item is QueuedCheckinEvent {
    if (!item || typeof item !== "object") return false;
    const event = item as Partial<QueuedCheckinEvent>;
    return typeof event.eventId === "string" && event.eventId.length > 0 &&
        typeof event.clientTimestamp === "number" && Number.isFinite(event.clientTimestamp) &&
        typeof event.timeZone === "string" && event.timeZone.length > 0;
}

async function readQueue(userId: string): Promise<QueuedCheckinEvent[]> {
    const raw = await AsyncStorage.getItem(storageKey(userId));
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    // A corrupt/unreadable queue is NOT empty. Never replace it with new data.
    if (!Array.isArray(parsed) || !parsed.every(isQueuedEvent)) {
        throw new Error("Offline check-in queue is unreadable.");
    }
    return parsed;
}

export function loadQueuedCheckins(userId: string): Promise<QueuedCheckinEvent[]> {
    return serialize(userId, () => readQueue(userId));
}

export function enqueueOfflineCheckin(
    userId: string,
    event: QueuedCheckinEvent
): Promise<QueuedCheckinEvent[]> {
    return serialize(userId, async () => {
        if (!isQueuedEvent(event)) throw new Error("Invalid offline check-in.");
        const existing = await readQueue(userId);
        if (existing.some((item) => item.eventId === event.eventId)) return existing;
        if (existing.length >= MAX_QUEUED_EVENTS) {
            throw new Error("Offline check-in queue is full. Reconnect to sync.");
        }
        const next = [...existing, event];
        // Only report a saved event after storage acknowledges the write.
        await AsyncStorage.setItem(storageKey(userId), JSON.stringify(next));
        return next;
    });
}

export function removeQueuedCheckins(
    userId: string,
    resolvedEventIds: readonly string[]
): Promise<QueuedCheckinEvent[]> {
    return serialize(userId, async () => {
        const resolved = new Set(resolvedEventIds);
        const existing = await readQueue(userId);
        const remaining = existing.filter((item) => !resolved.has(item.eventId));
        if (remaining.length === existing.length) return existing;
        if (remaining.length === 0) {
            await AsyncStorage.removeItem(storageKey(userId));
        } else {
            await AsyncStorage.setItem(storageKey(userId), JSON.stringify(remaining));
        }
        return remaining;
    });
}

type SyncResult = {
    eventId: string;
    status: "recorded" | "duplicate_event" | "already_checked_in" | "travel_cooldown" |
        "rejected_future" | "rejected_stale" | "rejected_invalid";
};

export async function syncQueuedCheckins<T extends { results: readonly SyncResult[] }>(
    userId: string,
    send: (events: QueuedCheckinEvent[]) => Promise<T>
): Promise<{ remaining: QueuedCheckinEvent[]; response: T | null; rejectedCount: number }> {
    const queued = await loadQueuedCheckins(userId);
    if (!queued.length) return { remaining: [], response: null, rejectedCount: 0 };
    const batch = queued.slice(0, MAX_QUEUED_EVENTS);
    const response = await send(batch);
    const sent = new Set(batch.map(event => event.eventId));
    const resolved = response.results.filter(result => sent.has(result.eventId));
    // Only remove the IDs acknowledged by the server for this batch. If
    // cleanup fails, the original event IDs are safe to replay.
    const remaining = await removeQueuedCheckins(userId, resolved.map(result => result.eventId));
    return {
        remaining,
        response,
        rejectedCount: resolved.filter(result => result.status.startsWith("rejected_")).length,
    };
}
