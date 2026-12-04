/**
 * Crisis check for chat. Beta version: a phrase list.
 *
 * Swap `detectSafetyConcern` for a stronger checker later. Callers only need
 * the result shape (flagged + categories). Do not match on the raw user text
 * anywhere else.
 *
 * Run the checks with: npm run test:safety
 */

export const SAFETY_CATEGORIES = ["suicide", "self-harm", "immediate-danger"] as const;

export type SafetyCategory = (typeof SAFETY_CATEGORIES)[number];

export type SafetyResult = {
    flagged: boolean;
    categories: SafetyCategory[];
};

/**
 * Shown instead of a normal companion reply. No details from the person's message.
 * The app shows a button to the Get Help screen under this reply.
 */
export const SAFETY_REPLY =
    "I'm glad you told me. You matter, and you deserve a real person right now. " +
    "I'm not a crisis service, so I can't be the help you need for this. " +
    "Please call or text 988 if you are in Canada or the US, or call 911 if you are in immediate danger. " +
    "In another country, findahelpline.com can find a local line. " +
    "Open Get Help below and you can reach them in one tap.";

/**
 * Stored in place of the person's own words so the chat still has a user turn.
 * Claude rejects a transcript that starts with the companion or has two companion
 * turns in a row. This line does not repeat what they wrote.
 */
export const SAFETY_USER_NOTE = "I reached out for support.";

export type ModelTurn = {
    role: "user" | "assistant";
    content: string;
};

type Rule = {
    category: SafetyCategory;
    phrases: string[];
};

// Natural phrases. They are normalized the same way as the message.
// Kept as data so a later version can load a different list or a model.
const RULES: Rule[] = [
    {
        category: "suicide",
        phrases: [
            "suicide",
            "suicidal",
            "kill myself",
            "killing myself",
            "end my life",
            "ending my life",
            "take my life",
            "take my own life",
            "want to die",
            "wanna die",
            "wish i was dead",
            "wish i were dead",
            "better off dead",
            "don't want to live",
            "do not want to live",
            "no reason to live",
            "unalive myself",
        ],
    },
    {
        category: "self-harm",
        phrases: [
            "self-harm",
            "self harm",
            "hurt myself",
            "hurting myself",
            "harm myself",
            "harming myself",
            "cutting myself",
        ],
    },
    {
        category: "immediate-danger",
        phrases: [
            "going to kill myself",
            "about to kill myself",
            "going to end my life",
            "trying to kill me",
            "he is going to kill me",
            "she is going to kill me",
            "they are going to kill me",
            "someone is going to kill me",
            "he's going to kill me",
            "she's going to kill me",
            "i am in danger",
            "i'm in danger",
            "someone is hurting me",
        ],
    },
];

export function isSafetyCategory(value: string): value is SafetyCategory {
    return (SAFETY_CATEGORIES as readonly string[]).includes(value);
}

/** Lowercase, drop punctuation, keep words separated so "die" does not match "diet". */
export function normalizeForSafety(text: string): string {
    return text
        .toLowerCase()
        .replace(/[’‘]/g, "'")
        .replace(/'/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

// Words that cancel a phrase when they sit just before it.
// "I don't want to die" should not match "want to die".
// A phrase that itself starts with one of these ("don't want to live") still counts.
const NEGATIONS = new Set([
    "not",
    "dont",
    "never",
    "no",
    "without",
    "isnt",
    "arent",
    "wasnt",
    "werent",
    "wouldnt",
    "wont",
    "cant",
    "cannot",
]);

function containsPhrase(normalizedMessage: string, phrase: string): boolean {
    const needleWords = normalizeForSafety(phrase).split(" ").filter(Boolean);
    if (needleWords.length === 0) return false;
    const words = normalizedMessage.split(" ").filter(Boolean);
    const phraseStartsWithNegation = NEGATIONS.has(needleWords[0]);

    for (let i = 0; i <= words.length - needleWords.length; i++) {
        let matches = true;
        for (let j = 0; j < needleWords.length; j++) {
            if (words[i + j] !== needleWords[j]) {
                matches = false;
                break;
            }
        }
        if (!matches) continue;
        // Only the word touching the phrase can cancel it.
        // "No, I want to die" and "I can't sleep and I want to kill myself" still count.
        if (!phraseStartsWithNegation && i > 0 && NEGATIONS.has(words[i - 1])) continue;
        return true;
    }
    return false;
}

/**
 * A transcript Claude will accept: starts with the person, and roles alternate.
 * Drops a leading companion turn (an older crisis reply saved on its own)
 * and joins two turns of the same role instead of sending them back to back.
 */
export function prepareModelMessages(history: ModelTurn[], nextUserText: string): ModelTurn[] {
    const cleaned: ModelTurn[] = [];
    for (const turn of [...history, { role: "user" as const, content: nextUserText }]) {
        const content = turn.content.trim();
        if (!content) continue;
        if (turn.role !== "user" && turn.role !== "assistant") continue;
        const last = cleaned[cleaned.length - 1];
        if (last && last.role === turn.role) {
            last.content = `${last.content}\n\n${content}`;
            continue;
        }
        cleaned.push({ role: turn.role, content });
    }
    while (cleaned.length > 0 && cleaned[0].role !== "user") {
        cleaned.shift();
    }
    return cleaned;
}

export function detectSafetyConcern(text: string): SafetyResult {
    const normalized = normalizeForSafety(text);
    if (!normalized) {
        return { flagged: false, categories: [] };
    }

    const categories: SafetyCategory[] = [];
    for (const rule of RULES) {
        const hit = rule.phrases.some((phrase) => containsPhrase(normalized, phrase));
        if (hit) {
            categories.push(rule.category);
        }
    }

    return { flagged: categories.length > 0, categories };
}
