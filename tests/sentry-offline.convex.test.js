import { expect, test, vi } from "vitest";
import {
    buildPrivacySafeSentryOptions,
    dropSentryBreadcrumb,
    scrubSentryEvent,
    scrubSentryTransaction,
} from "../src/lib/sentryPrivacy";

vi.mock("@react-native-async-storage/async-storage", () => {
    const store = new Map();
    return {
        default: {
            getItem: vi.fn(async (k) => store.get(k) ?? null),
            setItem: vi.fn(async (k, v) => {
                store.set(k, v);
            }),
            removeItem: vi.fn(async (k) => {
                store.delete(k);
            }),
        },
    };
});

import {
    clearPendingChatDraft,
    isWithinOfflineSyncWindow,
    loadPendingChatDraft,
    OFFLINE_CRISIS_CONTACTS,
    OFFLINE_SYNC_MAX_WINDOW_MS,
    resolveRetryRequestId,
    savePendingChatDraft,
} from "../src/lib/offlineResilience";

test("M04 scrubSentryEvent strips PII, user text, auth headers, query params, tokens, and breadcrumbs", () => {
    const dirty = {
        user: { id: "user_123", email: "alex@example.com", ip_address: "1.2.3.4" },
        message: "My private journal entry about anxiety",
        logentry: { formatted: "Sensitive log", message: "Sensitive", params: ["a"] },
        breadcrumbs: [{ message: "User typed private message" }],
        request: {
            url: "https://api.example.com/chat?token=secret123",
            data: { content: "private text" },
            cookies: "session=abc",
            headers: { Authorization: "Bearer secret" },
            query_string: "token=secret123",
        },
        exception: {
            values: [{ type: "ConvexError", value: "Echoed user message: I feel terrible" }],
        },
        extra: { draft: "unsent journal note" },
        tags: {
            safeTag: "chat_screen",
            emailLeak: "alex@example.com",
            tokenLeak: "Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig",
        },
        contexts: {
            device: { name: "Alex's Pixel 8", model: "Pixel 8" },
        },
    };

    const scrubbed = scrubSentryEvent(dirty);
    expect(scrubbed.user).toBeUndefined();
    expect(scrubbed.breadcrumbs).toBeUndefined();
    expect(scrubbed.extra).toBeUndefined();
    expect(scrubbed.message).toBe("[removed]");
    expect(scrubbed.exception.values[0].value).toBe("[removed]");
    expect(scrubbed.exception.values[0].type).toBe("ConvexError");
    expect(scrubbed.request.data).toBeUndefined();
    expect(scrubbed.request.cookies).toBeUndefined();
    expect(scrubbed.request.headers).toBeUndefined();
    expect(scrubbed.request.query_string).toBeUndefined();
    expect(scrubbed.request.url).toBe("https://api.example.com/chat");
    expect(scrubbed.tags.safeTag).toBe("chat_screen");
    expect(scrubbed.tags.emailLeak).toBe("[redacted]");
    expect(scrubbed.tags.tokenLeak).toBe("[redacted]");
    expect(scrubbed.contexts.device.name).toBeUndefined();
    expect(scrubbed.contexts.device.model).toBe("Pixel 8");

    const serialized = JSON.stringify(scrubbed);
    expect(serialized).not.toContain("alex@example.com");
    expect(serialized).not.toContain("private journal");
    expect(serialized).not.toContain("secret123");
    expect(serialized).not.toContain("I feel terrible");

    const tx = scrubSentryTransaction({
        user: { id: "u1" },
        breadcrumbs: [{ message: "tap" }],
        extra: { text: "hello" },
        request: { url: "https://api.example.com/x?a=1", headers: { cookie: "x" } },
    });
    expect(tx.user).toBeUndefined();
    expect(tx.breadcrumbs).toBeUndefined();
    expect(tx.extra).toBeUndefined();
    expect(tx.request.url).toBe("https://api.example.com/x");
    expect(dropSentryBreadcrumb()).toBeNull();

    const opts = buildPrivacySafeSentryOptions({
        dsn: "https://public@sentry.invalid/1",
        isDev: false,
        isExpoGo: false,
        integrations: [],
    });
    expect(opts.sendDefaultPii).toBe(false);
    expect(opts.replaysSessionSampleRate).toBe(0);
    expect(opts.replaysOnErrorSampleRate).toBe(0);
    expect(opts.attachScreenshot).toBe(false);
    expect(opts.attachViewHierarchy).toBe(false);
});

test("M05 offlineResilience reuses requestId on retry, persists safe drafts, and never saves crisis text to disk", async () => {
    let counter = 0;
    const gen = () => `req-${++counter}`;

    const first = resolveRetryRequestId(null, "Hello friend", gen);
    expect(first.requestId).toBe("req-1");

    // Retrying identical message reuses exact same requestId for server deduplication
    const retry = resolveRetryRequestId(first, "Hello friend", gen);
    expect(retry.requestId).toBe("req-1");

    // Editing message mints a new requestId
    const edited = resolveRetryRequestId(retry, "Hello friend, how are you?", gen);
    expect(edited.requestId).toBe("req-2");

    // Normal draft persists and reloads cleanly
    const saved = await savePendingChatDraft("user_a", first);
    expect(saved).toBe(true);
    const loaded = await loadPendingChatDraft("user_a");
    expect(loaded?.content).toBe("Hello friend");
    expect(loaded?.requestId).toBe("req-1");

    // Crisis-flagged draft is NEVER persisted and clears any prior cached draft
    const crisisDraft = resolveRetryRequestId(null, "I want to kill myself", gen);
    const crisisSaved = await savePendingChatDraft("user_a", crisisDraft);
    expect(crisisSaved).toBe(false);
    expect(await loadPendingChatDraft("user_a")).toBeNull();

    await clearPendingChatDraft("user_a");
});

test("M05 bounded 48h offline sync window and offline crisis contacts hold", () => {
    const now = Date.UTC(2026, 11, 16, 12, 0, 0);
    expect(isWithinOfflineSyncWindow(now - 60_000, now)).toBe(true);
    expect(isWithinOfflineSyncWindow(now - OFFLINE_SYNC_MAX_WINDOW_MS, now)).toBe(true);
    expect(isWithinOfflineSyncWindow(now - OFFLINE_SYNC_MAX_WINDOW_MS - 1_000, now)).toBe(false);
    expect(isWithinOfflineSyncWindow(now + 10 * 60_000, now)).toBe(false);

    expect(OFFLINE_CRISIS_CONTACTS.some((c) => c.tel === "tel:988")).toBe(true);
    expect(OFFLINE_CRISIS_CONTACTS.some((c) => c.tel === "tel:911")).toBe(true);
});
