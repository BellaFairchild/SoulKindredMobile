import AsyncStorage from "@react-native-async-storage/async-storage";

export type QueuedCheckinEvent = {
    eventId: string;
    clientTimestamp: number;
    timeZone: string;
};

export type CheckinQueueErrorCode =
    | "invalid_account"
    | "invalid_event"
    | "storage_read"
    | "storage_write"
    | "unreadable"
    | "full"
    | "sync_incomplete";

export class CheckinQueueError extends Error {
    readonly code: CheckinQueueErrorCode;

    constructor(code: CheckinQueueErrorCode, message: string) {
        super(message);
        this.name = "CheckinQueueError";
        this.code = code;
    }
}

const STORAGE_PREFIX = "soulkindred:checkin_queue:v1:";
export const MAX_QUEUED_EVENTS = 10;

// Serialize read/modify/write operations per account. A failed operation must
// not block later retries, and unrelated accounts must not share a lock.
const operations = new Map<string, Promise<void>>();

function storageKey(userId: string): string {
    return `${STORAGE_PREFIX}${userId}`;
}

function requireAccountId(userId: string): string {
    if (typeof userId !== "string" || userId.trim().length === 0) {
        throw new CheckinQueueError("invalid_account", "Offline check-ins need a signed-in account.");
    }
    return userId;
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

async function readRawQueue(userId: string): Promise<string | null> {
    try {
        return await AsyncStorage.getItem(storageKey(userId));
    } catch {
        throw new CheckinQueueError("storage_read", "Could not read offline check-ins.");
    }
}

async function readQueue(userId: string): Promise<QueuedCheckinEvent[]> {
    const raw = await readRawQueue(userId);
    if (raw === null) return [];
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        throw new CheckinQueueError("unreadable", "Offline check-in queue is unreadable.");
    }
    // A corrupt/unreadable queue is NOT empty. Never replace it with new data.
    if (!Array.isArray(parsed) || !parsed.every(isQueuedEvent)) {
        throw new CheckinQueueError("unreadable", "Offline check-in queue is unreadable.");
    }
    return parsed;
}

async function confirmStoredQueue(userId: string, expected: string | null): Promise<void> {
    const confirmed = await readRawQueue(userId);
    if (confirmed !== expected) {
        throw new CheckinQueueError("storage_write", "Could not confirm offline check-in storage.");
    }
}

async function writeQueue(userId: string, events: QueuedCheckinEvent[]): Promise<void> {
    const payload = events.length === 0 ? null : JSON.stringify(events);
    try {
        if (payload === null) {
            await AsyncStorage.removeItem(storageKey(userId));
        } else {
            await AsyncStorage.setItem(storageKey(userId), payload);
        }
    } catch {
        throw new CheckinQueueError("storage_write", "Could not save offline check-ins.");
    }
    // Only report success after a matching read-back of the same account key.
    await confirmStoredQueue(userId, payload);
}

export function loadQueuedCheckins(userId: string): Promise<QueuedCheckinEvent[]> {
    return serialize(typeof userId === "string" ? userId : "", async () => {
        const accountId = requireAccountId(userId);
        return await readQueue(accountId);
    });
}

export function enqueueOfflineCheckin(
    userId: string,
    event: QueuedCheckinEvent
): Promise<QueuedCheckinEvent[]> {
    return serialize(typeof userId === "string" ? userId : "", async () => {
        const accountId = requireAccountId(userId);
        if (!isQueuedEvent(event)) {
            throw new CheckinQueueError("invalid_event", "Invalid offline check-in.");
        }
        const existing = await readQueue(accountId);
        if (existing.some((item) => item.eventId === event.eventId)) return existing;
        if (existing.length >= MAX_QUEUED_EVENTS) {
            throw new CheckinQueueError("full", "Offline check-in queue is full. Reconnect to sync.");
        }
        const next = [...existing, event];
        await writeQueue(accountId, next);
        return next;
    });
}

export function removeQueuedCheckins(
    userId: string,
    resolvedEventIds: readonly string[]
): Promise<QueuedCheckinEvent[]> {
    return serialize(typeof userId === "string" ? userId : "", async () => {
        const accountId = requireAccountId(userId);
        const resolved = new Set(resolvedEventIds);
        const existing = await readQueue(accountId);
        const remaining = existing.filter((item) => !resolved.has(item.eventId));
        if (remaining.length === existing.length) return existing;
        await writeQueue(accountId, remaining);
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
): Promise<{
    remaining: QueuedCheckinEvent[];
    response: T | null;
    rejectedCount: number;
    unacknowledgedCount: number;
}> {
    const accountId = requireAccountId(userId);
    const queued = await loadQueuedCheckins(accountId);
    if (!queued.length) {
        return { remaining: [], response: null, rejectedCount: 0, unacknowledgedCount: 0 };
    }
    const batch = queued.slice(0, MAX_QUEUED_EVENTS);
    const response = await send(batch);
    if (!response || !Array.isArray(response.results)) {
        throw new CheckinQueueError("sync_incomplete", "Offline check-in sync was not confirmed.");
    }
    const sent = new Set(batch.map(event => event.eventId));
    const resolved = response.results.filter(result => sent.has(result.eventId));
    const acknowledged = new Set(resolved.map(result => result.eventId));
    const unacknowledgedCount = batch.filter(event => !acknowledged.has(event.eventId)).length;
    // Only remove the IDs acknowledged by the server for this batch. If
    // cleanup fails, the original event IDs are safe to replay.
    const remaining = await removeQueuedCheckins(accountId, [...acknowledged]);
    return {
        remaining,
        response,
        rejectedCount: resolved.filter(result => result.status.startsWith("rejected_")).length,
        unacknowledgedCount,
    };
}
