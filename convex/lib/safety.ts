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
            "end it all",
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
            "cut myself",
            "cutting myself",
        ],
    },
    {
        category: "immediate-danger",
        phrases: [
            "going to kill myself",
            "about to kill myself",
            "going to end my life",
            "going to kill me",
            "trying to kill me",
            "going to hurt me",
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

function containsPhrase(normalizedMessage: string, phrase: string): boolean {
    const haystack = ` ${normalizedMessage} `;
    const needle = ` ${normalizeForSafety(phrase)} `;
    return needle.trim().length > 0 && haystack.includes(needle);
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
