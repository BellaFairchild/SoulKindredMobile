import { beforeEach, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api } from "../convex/_generated/api";
const modules = import.meta.glob("../convex/**/*.{ts,js}");

const { storage, records } = vi.hoisted(() => {
    const records = new Map();
    return {
        records,
        storage: {
            getItem: vi.fn(async key => records.get(key) ?? null),
            setItem: vi.fn(async (key, value) => { records.set(key, value); }),
            removeItem: vi.fn(async key => { records.delete(key); }),
        },
    };
});
vi.mock("@react-native-async-storage/async-storage", () => ({ default: storage }));
import { enqueueOfflineCheckin, loadQueuedCheckins, removeQueuedCheckins, syncQueuedCheckins } from "../src/lib/checkinQueue";

const user = "queue-a";
const event = n => ({ eventId: "offline-event-" + n, clientTimestamp: 1000 + n, timeZone: "UTC" });
beforeEach(() => {
    records.clear();
    vi.clearAllMocks();
});

test("a failed enqueue rejects instead of promising an offline save; retry is durable", async () => {
    storage.setItem.mockRejectedValueOnce(new Error("disk full"));
    await expect(enqueueOfflineCheckin(user, event(1))).rejects.toThrow();
    expect(await loadQueuedCheckins(user)).toEqual([]);
    await expect(enqueueOfflineCheckin(user, event(1))).resolves.toEqual([event(1)]);
    expect(await loadQueuedCheckins(user)).toEqual([event(1)]);
});

test("a failed read cannot overwrite previously saved check-ins", async () => {
    await enqueueOfflineCheckin(user, event(1));
    storage.getItem.mockRejectedValueOnce(new Error("storage unavailable"));
    await expect(enqueueOfflineCheckin(user, event(2))).rejects.toThrow();
    expect(await loadQueuedCheckins(user)).toEqual([event(1)]);
});

test("failed removal preserves the original queue for idempotent retry", async () => {
    await enqueueOfflineCheckin(user, event(1));
    await enqueueOfflineCheckin(user, event(2));
    storage.setItem.mockRejectedValueOnce(new Error("write failed"));
    await expect(removeQueuedCheckins(user, [event(1).eventId])).rejects.toThrow();
    expect(await loadQueuedCheckins(user)).toEqual([event(1), event(2)]);
    storage.removeItem.mockRejectedValueOnce(new Error("delete failed"));
    await expect(removeQueuedCheckins(user, [event(1).eventId, event(2).eventId])).rejects.toThrow();
    expect(await loadQueuedCheckins(user)).toEqual([event(1), event(2)]);
    await expect(removeQueuedCheckins(user, [event(1).eventId, event(2).eventId])).resolves.toEqual([]);
    expect(await loadQueuedCheckins(user)).toEqual([]);
});

test("concurrent enqueues and cleanup cannot silently overwrite events", async () => {
    await Promise.all([enqueueOfflineCheckin(user, event(1)), enqueueOfflineCheckin(user, event(2))]);
    expect(await loadQueuedCheckins(user)).toEqual([event(1), event(2)]);
    await Promise.all([removeQueuedCheckins(user, [event(1).eventId]), enqueueOfflineCheckin(user, event(3))]);
    expect(await loadQueuedCheckins(user)).toEqual([event(2), event(3)]);
});

test("a full queue never silently evicts an older saved check-in", async () => {
    for (let i = 0; i < 10; i++) await enqueueOfflineCheckin(user, event(i));
    await expect(enqueueOfflineCheckin(user, event(10))).rejects.toThrow();
    expect(await loadQueuedCheckins(user)).toEqual(Array.from({length:10}, (_,i) => event(i)));
    await expect(enqueueOfflineCheckin(user, event(0))).resolves.toHaveLength(10);
});

test("malformed storage is not treated as empty or overwritten", async () => {
    const key = "soulkindred:checkin_queue:v1:" + user;
    records.set(key, "{broken");
    await expect(loadQueuedCheckins(user)).rejects.toThrow();
    await expect(enqueueOfflineCheckin(user, event(1))).rejects.toThrow();
    expect(records.get(key)).toBe("{broken");
    records.set(key, JSON.stringify([event(1), {eventId:"corrupt"}]));
    await expect(removeQueuedCheckins(user,[event(1).eventId])).rejects.toThrow();
    expect(records.get(key)).toBe(JSON.stringify([event(1), {eventId:"corrupt"}]));
});

test("same event ID is idempotent and account queues are isolated", async () => {
    await enqueueOfflineCheckin(user, event(1));
    await enqueueOfflineCheckin(user, event(1));
    await enqueueOfflineCheckin("queue-b", event(2));
    expect(await loadQueuedCheckins(user)).toEqual([event(1)]);
    expect(await loadQueuedCheckins("queue-b")).toEqual([event(2)]);
    await removeQueuedCheckins(user,[event(1).eventId]);
    expect(await loadQueuedCheckins("queue-b")).toEqual([event(2)]);
});

test("sync failure leaves durable events intact; retry clears only acknowledged events", async () => {
    await enqueueOfflineCheckin(user,event(1));
    await enqueueOfflineCheckin(user,event(2));
    await expect(syncQueuedCheckins(user, async () => { throw new Error("network"); })).rejects.toThrow();
    expect(await loadQueuedCheckins(user)).toEqual([event(1),event(2)]);
    const result = await syncQueuedCheckins(user, async events => {
        expect(events).toEqual([event(1),event(2)]);
        // A new event saved during sync must not be removed by this response.
        await enqueueOfflineCheckin(user,event(3));
        return {results:[{eventId:event(1).eventId,status:"recorded"},{eventId:event(3).eventId,status:"recorded"}]};
    });
    expect(result.remaining).toEqual([event(2),event(3)]);
});

test("server acknowledgement with failed local cleanup replays the same event ID", async () => {
    await enqueueOfflineCheckin(user,event(1));
    const send = vi.fn(async events => ({results:events.map(e => ({eventId:e.eventId,status:"duplicate_event"}))}));
    storage.removeItem.mockRejectedValueOnce(new Error("storage failed"));
    await expect(syncQueuedCheckins(user, send)).rejects.toThrow();
    expect(await loadQueuedCheckins(user)).toEqual([event(1)]);
    expect((await syncQueuedCheckins(user, send)).remaining).toEqual([]);
    expect(send.mock.calls).toEqual([[[event(1)]], [[event(1)]]]);
});

test("terminal rejection is surfaced, not counted as a successful check-in", async () => {
    await enqueueOfflineCheckin(user,event(1));
    const result = await syncQueuedCheckins(user, async () => ({results:[{eventId:event(1).eventId,status:"rejected_stale"}]}));
    expect(result.rejectedCount).toBe(1);
    expect(result.remaining).toEqual([]);
});

test("real Convex test mutation plus failed local cleanup counts the day only once", async () => {
    const t = convexTest(schema, modules);
    const a = t.withIdentity({subject:user, email:"queue-a@example.invalid"});
    await a.mutation(api.users.storeUser);
    await a.mutation(api.users.attestAdult);
    await a.mutation(api.users.completeOnboarding, {name:"QA",companion:{name:"Kindred"}});
    const queued = { eventId: "offline-integration-1", clientTimestamp: Date.now(), timeZone: "UTC" };
    await enqueueOfflineCheckin(user, queued);
    const b = t.withIdentity({subject:"queue-b", email:"queue-b@example.invalid"});
    await b.mutation(api.users.storeUser);
    await b.mutation(api.users.attestAdult);
    await b.mutation(api.users.completeOnboarding, {name:"QA B",companion:{name:"Kindred"}});
    await expect(syncQueuedCheckins(user, events => b.mutation(api.progress.syncOfflineCheckins, {
        events, expectedAccount:user
    }))).rejects.toThrow();
    expect(await loadQueuedCheckins(user)).toEqual([queued]);
    expect((await b.query(api.progress.getSummary,{})).lifetimeDays).toBe(0);
    const send = events => a.mutation(api.progress.syncOfflineCheckins,{events, expectedAccount:user});
    storage.removeItem.mockRejectedValueOnce(new Error("storage failed after commit"));
    await expect(syncQueuedCheckins(user,send)).rejects.toThrow();
    expect(await loadQueuedCheckins(user)).toEqual([queued]);
    expect((await a.query(api.progress.getSummary,{})).lifetimeDays).toBe(1);
    const retried = await syncQueuedCheckins(user,send);
    expect(retried.response.results[0].status).toBe("duplicate_event");
    expect(retried.remaining).toEqual([]);
    expect((await a.query(api.progress.getSummary,{})).lifetimeDays).toBe(1);
});
