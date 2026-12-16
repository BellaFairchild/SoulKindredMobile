/**
 * Privacy-Scrubbed Sentry & Crash Telemetry Helpers (Mission M04).
 *
 * Enforces AGENTS.md §3.4:
 * - Zero PII (sendDefaultPii: false, user stripped)
 * - Zero session replay (replaysSessionSampleRate: 0, replaysOnErrorSampleRate: 0)
 * - Zero screenshots or view hierarchies
 * - Zero breadcrumbs (beforeBreadcrumb -> null, event.breadcrumbs cleared)
 * - Zero user chat/journal/mood text or auth secrets in exception messages, tags, or requests
 */

const SENSITIVE_TAG_PATTERN =
    /(@|bearer\s+|sk-ant-|sk-proj-|sk_live_|sk_test_|eyJ[A-Za-z0-9_-]+\.)/i;

function scrubUrlQuery(url: unknown): string | undefined {
    if (typeof url !== "string") return undefined;
    const qIdx = url.indexOf("?");
    return qIdx >= 0 ? url.slice(0, qIdx) : url;
}

export function scrubSentryEvent<T extends Record<string, any>>(event: T): T {
    if (!event || typeof event !== "object") return event;

    // Never keep who the user is
    delete event.user;

    // Never keep breadcrumbs (console lines, taps, or network payloads may contain user text)
    if ("breadcrumbs" in event) {
        delete event.breadcrumbs;
    }

    // Strip request body, auth headers, cookies, and query params
    if (event.request && typeof event.request === "object") {
        delete event.request.data;
        delete event.request.cookies;
        delete event.request.headers;
        delete event.request.query_string;
        if (event.request.url) {
            event.request.url = scrubUrlQuery(event.request.url);
        }
    }

    // Error text can echo what the user typed — preserve only error type & stack frames
    if (Array.isArray(event.exception?.values)) {
        for (const ex of event.exception.values) {
            if (ex && typeof ex === "object" && ex.value) {
                ex.value = "[removed]";
            }
        }
    }

    const mutable = event as Record<string, any>;
    if (mutable.message) {
        mutable.message = "[removed]";
    }
    if (mutable.logentry && typeof mutable.logentry === "object") {
        delete mutable.logentry.formatted;
        delete mutable.logentry.message;
        delete mutable.logentry.params;
    }

    // Drop arbitrary extra blobs that could carry user-entered state
    if ("extra" in mutable) {
        delete mutable.extra;
    }

    // Scrub tags that look like email addresses or bearer/JWT/API tokens
    if (mutable.tags && typeof mutable.tags === "object") {
        for (const [key, val] of Object.entries(mutable.tags)) {
            if (typeof val === "string" && SENSITIVE_TAG_PATTERN.test(val)) {
                mutable.tags[key] = "[redacted]";
            }
        }
    }

    // Remove personalized device names (e.g., "Alex's iPhone")
    if (mutable.contexts?.device && typeof mutable.contexts.device === "object") {
        delete mutable.contexts.device.name;
    }

    return event;
}

export function scrubSentryTransaction<T extends Record<string, any>>(event: T): T {
    if (!event || typeof event !== "object") return event;
    const mutable = event as Record<string, any>;
    delete mutable.user;
    if ("breadcrumbs" in mutable) {
        delete mutable.breadcrumbs;
    }
    if ("extra" in mutable) {
        delete mutable.extra;
    }
    if (mutable.request && typeof mutable.request === "object") {
        delete mutable.request.data;
        delete mutable.request.cookies;
        delete mutable.request.headers;
        delete mutable.request.query_string;
        if (mutable.request.url) {
            mutable.request.url = scrubUrlQuery(mutable.request.url);
        }
    }
    return event;
}

export function dropSentryBreadcrumb(): null {
    return null;
}

export function buildPrivacySafeSentryOptions<TIntegration>(params: {
    dsn?: string;
    isDev: boolean;
    isExpoGo: boolean;
    integrations: TIntegration[];
}) {
    return {
        dsn: params.dsn,
        enabled: Boolean(params.dsn) && !params.isDev,
        debug: false,
        sendDefaultPii: false,
        tracesSampleRate: 0.05,
        attachScreenshot: false,
        attachViewHierarchy: false,
        replaysSessionSampleRate: 0,
        replaysOnErrorSampleRate: 0,
        integrations: params.integrations,
        beforeSend: scrubSentryEvent,
        beforeSendTransaction: scrubSentryTransaction,
        beforeBreadcrumb: dropSentryBreadcrumb,
        enableNativeFramesTracking: !params.isExpoGo,
    };
}
