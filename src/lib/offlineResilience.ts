/**
 * Offline Resilience & Idempotent Retry Helpers (Mission M05).
 *
 * - Reuses the same client `requestId` when retrying an identical unsent chat draft
 *   so server-side deduplication (`by_conversation_request`) never commits duplicate turns.
 * - Persists non-crisis pending drafts locally via AsyncStorage so transient offline drops
 *   or app restarts preserve unsent messages.
 * - NEVER writes crisis-flagged text to disk (AGENTS.md §3.4).
 * - Validates bounded 48-hour offline check-in sync windows cleanly.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { detectSafetyConcern } from "../../convex/lib/safety";

export const OFFLINE_SYNC_MAX_WINDOW_MS = 48 * 60 * 60 * 1000;
const DRAFT_STORAGE_PREFIX = "sk_pending_chat_draft_v1:";

export type PendingChatDraft = {
    content: string;
    requestId: string;
    savedAt: number;
};

/**
 * Deterministically reuses the previous requestId when retrying the exact same
 * trimmed message content; mints a fresh requestId whenever the content changes.
 */
export function resolveRetryRequestId(
    pending: PendingChatDraft | null,
    trimmedContent: string,
    generateId: () => string
): PendingChatDraft {
    if (pending && pending.content === trimmedContent && pending.requestId) {
        return pending;
    }
    return {
        content: trimmedContent,
        requestId: generateId(),
        savedAt: Date.now(),
    };
}

function draftStorageKey(scopeKey: string): string {
    return `${DRAFT_STORAGE_PREFIX}${scopeKey}`;
}

export async function loadPendingChatDraft(scopeKey: string): Promise<PendingChatDraft | null> {
    if (!scopeKey) return null;
    try {
        const raw = await AsyncStorage.getItem(draftStorageKey(scopeKey));
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<PendingChatDraft>;
        if (
            typeof parsed.content !== "string" ||
            !parsed.content.trim() ||
            typeof parsed.requestId !== "string" ||
            !parsed.requestId ||
            typeof parsed.savedAt !== "number"
        ) {
            return null;
        }
        // Safety boundary: never hydrate crisis text from local cache
        if (detectSafetyConcern(parsed.content).flagged) {
            await clearPendingChatDraft(scopeKey);
            return null;
        }
        return {
            content: parsed.content,
            requestId: parsed.requestId,
            savedAt: parsed.savedAt,
        };
    } catch {
        return null;
    }
}

export async function savePendingChatDraft(
    scopeKey: string,
    draft: PendingChatDraft
): Promise<boolean> {
    if (!scopeKey || !draft.content.trim()) return false;
    // Hard safety boundary: never persist raw crisis text to device storage
    if (detectSafetyConcern(draft.content).flagged) {
        await clearPendingChatDraft(scopeKey);
        return false;
    }
    try {
        await AsyncStorage.setItem(draftStorageKey(scopeKey), JSON.stringify(draft));
        return true;
    } catch {
        return false;
    }
}

export async function clearPendingChatDraft(scopeKey: string): Promise<void> {
    if (!scopeKey) return;
    try {
        await AsyncStorage.removeItem(draftStorageKey(scopeKey));
    } catch {
        // non-fatal
    }
}

/**
 * Checks whether an offline check-in timestamp falls inside the server's
 * 48-hour bounded offline sync window (Phase 1 / M05 contract).
 */
export function isWithinOfflineSyncWindow(
    capturedUtcMs: number,
    nowUtcMs: number = Date.now()
): boolean {
    if (!Number.isFinite(capturedUtcMs) || !Number.isFinite(nowUtcMs)) return false;
    const ageMs = nowUtcMs - capturedUtcMs;
    // Allow up to 5 minutes of minor client clock skew ahead, and up to 48h behind
    return ageMs >= -5 * 60 * 1000 && ageMs <= OFFLINE_SYNC_MAX_WINDOW_MS;
}

/**
 * Offline-bundled crisis helpline contacts verified to work with zero network access.
 */
export const OFFLINE_CRISIS_CONTACTS = [
    { id: "ca_us_988", label: "988 Suicide Crisis Helpline", tel: "tel:988", sms: "sms:988" },
    { id: "ca_us_911", label: "Emergency Services (911)", tel: "tel:911" },
] as const;
