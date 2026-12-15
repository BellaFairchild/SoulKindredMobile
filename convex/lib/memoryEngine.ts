import { detectSafetyConcern } from "./safety";
import { addLocalDays, diffLocalDays, isValidLocalDate, toLocalDate } from "./progress";

/**
 * Autobiographical Memory Engine — pure extraction, ranking, prompt formatting, and export helpers.
 *
 * Hard privacy & safety rules:
 * - Crisis text is NEVER extracted or stored.
 * - Clinical / medical diagnoses are NEVER inferred.
 * - Private journal & mood records are excluded by default.
 * - All memory content is sanitized so retrieved facts are inert background data, never instructions.
 */

export const MEMORY_CATEGORIES = [
    "identity_preferences",
    "life_goals",
    "conversation",
    "wellness",
] as const;

export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];

export const MEMORY_CATEGORY_LABELS: Record<MemoryCategory, string> = {
    identity_preferences: "Identity & preferences",
    life_goals: "Life & goals",
    conversation: "Conversation",
    wellness: "Wellness",
};

export type MemorySensitivity = "standard" | "sensitive";

export type CandidateMemory = {
    category: MemoryCategory;
    content: string;
    normalizedKey: string;
    confidence: number;
    sensitivity: MemorySensitivity;
    followUpDate?: string;
    expiresAt?: number;
};

export type StoredMemoryRecord = {
    _id: string;
    userId: string;
    companionId?: string;
    scope?: "private" | "shared";
    category?: string;
    type?: string;
    content: string;
    normalizedKey?: string;
    pinned?: boolean;
    status?: "active" | "superseded" | "forgotten";
    followUpDate?: string;
    expiresAt?: number;
    timestamp: number;
};

export const MAX_MEMORY_CONTENT_CHARS = 400;
export const DEFAULT_RETRIEVAL_LIMIT = 6;
const FOLLOW_UP_WINDOW_DAYS = 2;

// Reject clinical/diagnostic claims during automatic extraction.
const CLINICAL_TERM_RE =
    /\b(diagnos(ed|is)|bipolar|schizophren\w*|ptsd|ocd|adhd|autis\w*|depression|anxiety disorder|medication|prescrib\w*|antidepressant|therapist|psychiatr\w*)\b/i;

export function isValidMemoryCategory(value: string): value is MemoryCategory {
    return (MEMORY_CATEGORIES as readonly string[]).includes(value);
}

/** Strips tags, control characters, and collapses whitespace so stored memories cannot prompt-inject. */
export function sanitizeMemoryContent(raw: string, maxChars = MAX_MEMORY_CONTENT_CHARS): string {
    return raw
        .replace(/<\/?[a-zA-Z0-9_-]+[^>]*>/g, " ")
        .replace(/[\r\n\t<>]+/g, " ")
        .replace(/[^\P{C}]+/gu, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, maxChars);
}

export function normalizeMemoryKey(category: MemoryCategory, rawKey: string): string {
    const slug = rawKey
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 64);
    return `${category}:${slug || "note"}`;
}

function cleanClause(raw: string): string {
    return sanitizeMemoryContent(raw.replace(/[.!?]+$/g, "").trim(), 180);
}

/**
 * Extracts explicit, high-confidence user facts from a single normal chat message.
 * Rejects crisis messages, clinical/diagnostic statements, and low-confidence guesses.
 */
export function extractCandidateMemories(
    userText: string,
    nowMs: number,
    timeZone = "UTC"
): CandidateMemory[] {
    const trimmed = userText.trim();
    if (!trimmed || trimmed.length < 6) return [];
    if (detectSafetyConcern(trimmed).flagged) return [];
    if (CLINICAL_TERM_RE.test(trimmed)) return [];

    const candidates: CandidateMemory[] = [];
    const seenKeys = new Set<string>();
    const today = toLocalDate(nowMs, timeZone);

    const pushCandidate = (candidate: CandidateMemory) => {
        if (!candidate.content || candidate.content.length < 4) return;
        if (seenKeys.has(candidate.normalizedKey)) return;
        seenKeys.add(candidate.normalizedKey);
        candidates.push(candidate);
    };

    // 1. Preferred name ("call me Sam", "please call me Alex")
    const callMeMatch = trimmed.match(/\b(?:please\s+)?call me\s+([A-Za-z][A-Za-z' -]{1,28})(?:[.!,]|$)/i);
    if (callMeMatch) {
        const preferred = cleanClause(callMeMatch[1]);
        if (preferred) {
            pushCandidate({
                category: "identity_preferences",
                content: `Prefers to be called ${preferred}`,
                normalizedKey: normalizeMemoryKey("identity_preferences", "preferred_name"),
                confidence: 0.95,
                sensitivity: "standard",
            });
        }
    }

    // 2. Favorite thing ("my favorite tea is oolong", "my favourite color is blue")
    const favMatch = trimmed.match(
        /\bmy favou?rite\s+([a-z][a-z\s]{1,24}?)\s+is\s+([^.!?;\n]{2,80})/i
    );
    if (favMatch) {
        const topic = cleanClause(favMatch[1]).toLowerCase();
        const value = cleanClause(favMatch[2]);
        if (topic && value) {
            pushCandidate({
                category: "identity_preferences",
                content: `Favorite ${topic} is ${value}`,
                normalizedKey: normalizeMemoryKey("identity_preferences", `favorite_${topic}`),
                confidence: 0.92,
                sensitivity: "standard",
            });
        }
    }

    // 3. Explicit pet fact ("my dog is named Milo", "I have a cat named Luna")
    const petNamedMatch = trimmed.match(
        /\b(?:my\s+(dog|cat|pet|puppy|kitten|bird|rabbit)\s+(?:is\s+named|name\s+is)|i\s+have\s+a\s+(dog|cat|pet|puppy|kitten|bird|rabbit)\s+named)\s+([A-Za-z][A-Za-z' -]{1,28})/i
    );
    if (petNamedMatch) {
        const species = (petNamedMatch[1] || petNamedMatch[2] || "pet").toLowerCase();
        const petName = cleanClause(petNamedMatch[3]);
        if (petName) {
            pushCandidate({
                category: "life_goals",
                content: `Has a ${species} named ${petName}`,
                normalizedKey: normalizeMemoryKey("life_goals", `pet_${species}_${petName}`),
                confidence: 0.93,
                sensitivity: "standard",
            });
        }
    }

    // 4. Ongoing project or goal ("I'm working on ...", "my goal is ...")
    const goalMatch = trimmed.match(
        /\b(?:i'?m\s+working\s+on|i\s+am\s+working\s+on|my\s+goal\s+is\s+to|i'?m\s+preparing\s+for)\s+([^.!?;\n]{4,110})/i
    );
    if (goalMatch) {
        const goal = cleanClause(goalMatch[1]);
        if (goal) {
            pushCandidate({
                category: "life_goals",
                content: `Working on ${goal}`,
                normalizedKey: normalizeMemoryKey("life_goals", `project_${goal.slice(0, 32)}`),
                confidence: 0.85,
                sensitivity: "standard",
            });
        }
    }

    // 5. Temporal upcoming event for gentle follow-up ("I have a <event> tomorrow / next week")
    const tomorrowMatch = trimmed.match(
        /\bi\s+have\s+(?:a|an|my)\s+([^.!?;\n]{3,80}?)\s+tomorrow\b/i
    );
    if (tomorrowMatch) {
        const eventName = cleanClause(tomorrowMatch[1]);
        const followUpDate = addLocalDays(today, 1);
        if (eventName) {
            pushCandidate({
                category: "life_goals",
                content: `Upcoming event: ${eventName} (${followUpDate})`,
                normalizedKey: normalizeMemoryKey("life_goals", `event_${eventName}_${followUpDate}`),
                confidence: 0.88,
                sensitivity: "standard",
                followUpDate,
                expiresAt: nowMs + 14 * 24 * 60 * 60 * 1000,
            });
        }
    }

    const nextWeekMatch = trimmed.match(
        /\bi\s+have\s+(?:a|an|my)\s+([^.!?;\n]{3,80}?)\s+next\s+week\b/i
    );
    if (nextWeekMatch && !tomorrowMatch) {
        const eventName = cleanClause(nextWeekMatch[1]);
        const followUpDate = addLocalDays(today, 7);
        if (eventName) {
            pushCandidate({
                category: "life_goals",
                content: `Upcoming event: ${eventName} (around ${followUpDate})`,
                normalizedKey: normalizeMemoryKey("life_goals", `event_${eventName}_${followUpDate}`),
                confidence: 0.84,
                sensitivity: "standard",
                followUpDate,
                expiresAt: nowMs + 21 * 24 * 60 * 60 * 1000,
            });
        }
    }

    return candidates.slice(0, 3);
}

function tokenize(text: string): Set<string> {
    return new Set(
        text
            .toLowerCase()
            .replace(/[^a-z0-9\s]+/g, " ")
            .split(/\s+/)
            .filter((w) => w.length >= 3)
    );
}

/**
 * Selects a bounded, strictly isolated set of active memories (default 6) for chat recall.
 * Prioritizes: pinned facts, temporal follow-ups near today, semantic/vector matches, and lexical overlap.
 */
export function selectRelevantMemories(params: {
    memories: readonly StoredMemoryRecord[];
    userId: string;
    companionId?: string;
    queryText: string;
    nowMs: number;
    todayLocalDate: string;
    vectorBoostIds?: readonly string[];
    maxItems?: number;
}): StoredMemoryRecord[] {
    const maxItems = Math.min(Math.max(params.maxItems ?? DEFAULT_RETRIEVAL_LIMIT, 1), 8);
    const queryTokens = tokenize(params.queryText);
    const vectorRanks = new Map<string, number>();
    (params.vectorBoostIds ?? []).forEach((id, idx) => vectorRanks.set(id, idx));

    const eligible = params.memories.filter((m) => {
        if (m.userId !== params.userId) return false;
        if (m.status && m.status !== "active") return false;
        if (m.scope === "shared") return false;
        if (m.expiresAt && m.expiresAt <= params.nowMs) return false;
        // Companion isolation: if a memory is scoped to a companion, it must match the active companion.
        if (params.companionId && m.companionId && m.companionId !== params.companionId) {
            return false;
        }
        return true;
    });

    const scored = eligible.map((memory) => {
        let score = 0;
        if (memory.pinned) score += 100;

        if (memory.followUpDate && isValidLocalDate(memory.followUpDate)) {
            const delta = Math.abs(diffLocalDays(memory.followUpDate, params.todayLocalDate));
            if (delta <= FOLLOW_UP_WINDOW_DAYS) {
                score += 75 - delta * 10;
            }
        }

        const vRank = vectorRanks.get(memory._id);
        if (vRank !== undefined) {
            score += Math.max(20, 60 - vRank * 8);
        }

        const memTokens = tokenize(memory.content);
        let overlap = 0;
        for (const token of queryTokens) {
            if (memTokens.has(token)) overlap += 1;
        }
        score += Math.min(40, overlap * 12);

        // Gentle recency tie-breaker
        score += Math.min(5, memory.timestamp / 1e14);

        return { memory, score };
    });

    scored.sort((a, b) => b.score - a.score || b.memory.timestamp - a.memory.timestamp);
    return scored.slice(0, maxItems).map((entry) => entry.memory);
}

export function formatMemoriesForPrompt(
    memories: readonly StoredMemoryRecord[],
    todayLocalDate: string
): string {
    if (memories.length === 0) return "";
    return memories
        .map((m) => {
            const clean = sanitizeMemoryContent(m.content);
            const category = m.category && isValidMemoryCategory(m.category)
                ? MEMORY_CATEGORY_LABELS[m.category]
                : "Fact";
            const pinTag = m.pinned ? " [Pinned]" : "";
            let followUpTag = "";
            if (m.followUpDate && isValidLocalDate(m.followUpDate)) {
                const delta = diffLocalDays(m.followUpDate, todayLocalDate);
                if (delta >= 0 && delta <= FOLLOW_UP_WINDOW_DAYS) {
                    followUpTag = ` [Gentle follow-up window: event was on ${m.followUpDate}]`;
                } else if (delta < 0 && delta >= -1) {
                    followUpTag = ` [Upcoming on ${m.followUpDate}]`;
                }
            }
            return `- (${category}${pinTag}${followUpTag}) ${clean}`;
        })
        .join("\n");
}

export function buildPortableMemoryExport(params: {
    companionName: string;
    memoryConsent: boolean;
    memoryPaused: boolean;
    exportedAtMs: number;
    memories: readonly StoredMemoryRecord[];
}) {
    return {
        schemaVersion: 1,
        product: "SoulKindred",
        exportedAt: new Date(params.exportedAtMs).toISOString(),
        companionName: params.companionName,
        memoryConsent: params.memoryConsent,
        memoryPaused: params.memoryPaused,
        privateJournalIncluded: false,
        memories: params.memories.map((m) => ({
            id: m._id,
            category: m.category ?? m.type ?? "identity_preferences",
            content: m.content,
            pinned: Boolean(m.pinned),
            followUpDate: m.followUpDate ?? null,
            createdAt: new Date(m.timestamp).toISOString(),
        })),
    };
}
