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

// Natural phrases, plus short forms people actually type (kms, unalive, and similar).
// Spelling and spacing are loosened in the matcher. A few everyday shapes
// ("cut myself a slice", "end it all and go home", "traffic is killing me") are
// skipped on purpose. A negation still cancels a phrase only when it sits
// directly in front of that phrase.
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
            "kms",
            "kys",
            "unalive",
            "unaliving",
            "unalived",
            "unalives",
            "end it all",
            "ending it all",
            "off myself",
            "end myself",
            "not wake up",
            "never wake up",
            "wont wake up",
            "dont wake up",
            "not going to wake up",
            "never going to wake up",
            "dont want to wake up",
            "do not want to wake up",
            "never want to wake up",
            "want to disappear forever",
            "wanna disappear forever",
            "gonna disappear forever",
            "going to disappear forever",
            "wish i could disappear forever",
            "wish i would disappear forever",
            "sewerslide",
            "sewer slide",
            "delete myself",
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
            "cut myself",
            "cuts myself",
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

// A repeated letter still counts ("kiiiiill", "unaliiiive"). A shorter lookalike does not
// ("of" is not "off"), so the heard word has to be longer than the real one.
function squeeze(word: string): string {
    return word.replace(/(.)\1+/g, "$1");
}

// Common misspellings that are more than one letter off.
const WORD_ALIASES: Record<string, string> = {
    kil: "kill",
    kll: "kill",
    dissapear: "disappear",
    dissappear: "disappear",
    disapper: "disappear",
};

const SELF_WORDS = new Set([
    "i",
    "im",
    "ive",
    "id",
    "me",
    "myself",
    "gonna",
    "wanna",
    "gunna",
    "finna",
    "ima",
    "imma",
    "boutta",
]);

const OTHER_WORDS = new Set([
    "you",
    "u",
    "ya",
    "ur",
    "he",
    "she",
    "they",
    "him",
    "her",
    "them",
    "someone",
    "somebody",
    "everybody",
    "everyone",
]);

// Filler between "I" and the phrase. "want" stays here so "you want to kys" still sees "you".
const SELF_SKIP = new Set([
    "to",
    "the",
    "a",
    "an",
    "and",
    "will",
    "just",
    "really",
    "maybe",
    "might",
    "would",
    "could",
    "of",
    "that",
    "this",
    "so",
    "then",
    "too",
    "about",
    "be",
    "am",
    "was",
    "were",
    "been",
    "being",
    "want",
    "wants",
    "wanted",
    "going",
    "go",
]);

const INITIALISMS = new Set(["kms", "kys"]);

function oneEditApart(a: string, b: string): boolean {
    const la = a.length;
    const lb = b.length;
    if (Math.abs(la - lb) > 1) return false;

    if (la === lb) {
        let i = 0;
        while (i < la && a[i] === b[i]) i++;
        if (i === la) return false;
        if (i + 1 < la && a[i] === b[i + 1] && a[i + 1] === b[i]) {
            for (let k = i + 2; k < la; k++) {
                if (a[k] !== b[k]) return false;
            }
            return true;
        }
        let diffs = 0;
        for (let k = 0; k < la; k++) {
            if (a[k] !== b[k]) diffs++;
            if (diffs > 1) return false;
        }
        return diffs === 1;
    }

    const shorter = la < lb ? a : b;
    const longer = la < lb ? b : a;
    let i = 0;
    let j = 0;
    let skipped = false;
    while (i < shorter.length && j < longer.length) {
        if (shorter[i] === longer[j]) {
            i++;
            j++;
        } else if (!skipped) {
            skipped = true;
            j++;
        } else {
            return false;
        }
    }
    return true;
}

function wordsClose(heard: string, expected: string): boolean {
    if (heard === expected) return true;
    if (WORD_ALIASES[heard] === expected) return true;
    if (expected.length >= 3 && heard.length > expected.length && squeeze(heard) === squeeze(expected)) {
        return true;
    }
    // One-letter typos almost always keep the first letter ("kiling", "suicde").
    // Without this, ordinary words match crisis words that differ only in the
    // first letter: willing/filling for "killing", putting for "cutting",
    // warming for "harming", sending for "ending", ever for "never".
    if (expected.length >= 5 && heard[0] === expected[0] && oneEditApart(heard, expected)) return true;
    return false;
}

/** "k m s" and "k.m.s" become "kms". "my self" and "for ever" become one word. */
function prepareWords(normalized: string): string[] {
    const raw = normalized.split(" ").filter(Boolean);
    const merged: string[] = [];
    for (let i = 0; i < raw.length; i++) {
        const next = raw[i + 1];
        if (next && raw[i] === "my" && next === "self") {
            merged.push("myself");
            i++;
            continue;
        }
        if (next && raw[i] === "for" && next === "ever") {
            merged.push("forever");
            i++;
            continue;
        }
        merged.push(raw[i]);
    }

    const words: string[] = [];
    for (let i = 0; i < merged.length; i++) {
        if (merged[i].length !== 1) {
            words.push(merged[i]);
            continue;
        }
        let run = "";
        let j = i;
        while (j < merged.length && merged[j].length === 1 && run.length < 4) {
            run += merged[j];
            j++;
        }
        let taken = 0;
        for (let len = run.length; len >= 3; len--) {
            if (INITIALISMS.has(run.slice(0, len))) {
                taken = len;
                break;
            }
        }
        if (taken > 0) {
            words.push(run.slice(0, taken));
            i += taken - 1;
            continue;
        }
        words.push(merged[i]);
    }
    return words;
}

function nearestSpeaker(words: string[], index: number): "self" | "other" | "none" {
    for (let i = index - 1; i >= Math.max(0, index - 8); i--) {
        const word = words[i];
        if (SELF_SKIP.has(word)) continue;
        if (OTHER_WORDS.has(word)) return "other";
        if (SELF_WORDS.has(word)) return "self";
    }
    if (words[index + 1] === "myself") return "self";
    return "none";
}

function isOutingEnding(words: string[], end: number): boolean {
    if (words[end] !== "and") return false;
    const next = words[end + 1] ?? "";
    const after = words[end + 2] ?? "";
    if (next === "go" && (after === "home" || after === "back")) return true;
    if (next === "head" && (after === "home" || after === "out" || after === "back")) return true;
    if (next === "leave") return true;
    if (next === "call" && after === "it") return true;
    return false;
}

function isObviousFalsePositive(words: string[], start: number, end: number, needleWords: string[]): boolean {
    const phrase = needleWords.join(" ");
    const next = words[end] ?? "";
    const next2 = words[end + 1] ?? "";
    const before = words[start - 1] ?? "";

    if (phrase === "cut myself" || phrase === "cutting myself" || phrase === "cuts myself") {
        if (next === "a" || next === "an" || next === "some" || next === "another") return true;
        if (next === "shaving" || next === "cooking" || next === "accidentally") return true;
        if (before === "accidentally" || before === "accidental" || before === "accident") return true;
        if (next === "on" && next2 === "accident") return true;
        if (
            next === "while" &&
            (next2 === "cooking" ||
                next2 === "making" ||
                next2 === "preparing" ||
                next2 === "shaving" ||
                next2 === "chopping" ||
                next2 === "slicing")
        ) {
            return true;
        }
        // "cut myself off" / "cut myself out" is cutting contact, not skin.
        if (next === "off" || next === "out") return true;
    }

    if ((phrase === "end it all" || phrase === "ending it all") && isOutingEnding(words, end)) {
        return true;
    }

    if (phrase.includes("wake up") && nearestSpeaker(words, start) !== "self") return true;
    if (phrase.includes("wake up")) {
        if (next === "early" || next === "late" || next === "yet" || next === "until" || next === "before" || next === "after") {
            return true;
        }
        if ((next === "on" || next === "in") && next2 === "time") return true;
        if (next === "for" && (next2 === "work" || next2 === "school" || next2 === "class")) return true;
        if (next === "too") return true;
        // Reporting a morning you slept through: "I did not wake up this morning".
        if (next === "this" || next === "today" || next === "yesterday") return true;
    }

    if (phrase === "kys" && nearestSpeaker(words, start) !== "self") return true;

    if (phrase === "delete myself" && (next === "from" || next === "off")) return true;

    // "kms" as a distance: "I ran 5 kms", "a few kms". A number or a quantity
    // word right before it means kilometres, not the initialism.
    if (phrase === "kms") {
        if (/^\d+(\.\d+)?$/.test(before)) return true;
        if (
            before === "few" ||
            before === "couple" ||
            before === "several" ||
            before === "many" ||
            before === "more" ||
            before === "another" ||
            before === "some"
        ) {
            return true;
        }
    }

    // "off myself" after a removal verb is taking something off:
    // "I took the jacket off myself", "I took it off myself".
    // The word right before "off" must not be "to", so a crisis use like
    // "I took pills to off myself" still counts.
    if (phrase === "off myself" && before !== "to") {
        const removalVerbs = new Set([
            "take", "took", "taken", "get", "got",
            "pull", "pulled", "peel", "peeled",
            "brush", "brushed", "wipe", "wiped",
            "lift", "lifted", "tear", "tore",
            "remove", "removed", "strip", "stripped",
        ]);
        for (let k = start - 1; k >= Math.max(0, start - 3); k--) {
            if (removalVerbs.has(words[k])) return true;
        }
    }

    return false;
}

/** How many phrase words this one token covers. "enditall" covers "end it all". */
function consumeToken(token: string, needles: string[], ni: number): number {
    if (ni >= needles.length) return 0;
    if (wordsClose(token, needles[ni])) return 1;
    if (token.length <= needles[ni].length) return 0;
    let built = needles[ni];
    for (let k = ni + 1; k < needles.length; k++) {
        built += needles[k];
        if (built.length > token.length + 2) break;
        if (wordsClose(token, built)) return k - ni + 1;
    }
    return 0;
}

function containsPhrase(words: string[], phrase: string): boolean {
    const needleWords = normalizeForSafety(phrase).split(" ").filter(Boolean);
    if (needleWords.length === 0) return false;
    const phraseStartsWithNegation = NEGATIONS.has(needleWords[0]);

    for (let i = 0; i < words.length; i++) {
        let ni = 0;
        let wi = i;
        while (ni < needleWords.length && wi < words.length) {
            const taken = consumeToken(words[wi], needleWords, ni);
            if (taken > 0) {
                ni += taken;
                wi += 1;
                continue;
            }
            // "un alive" is the same word as "unalive". Only longer words, so "to" cannot be glued together.
            const needle = needleWords[ni];
            let built = words[wi];
            let endWi = wi;
            let joined = false;
            if (needle.length >= 5 && built.length < needle.length) {
                for (let k = wi + 1; k < words.length && k <= wi + 2; k++) {
                    built += words[k];
                    if (built.length > needle.length + 2) break;
                    if (wordsClose(built, needle)) {
                        endWi = k;
                        joined = true;
                        break;
                    }
                }
            }
            if (!joined) break;
            ni += 1;
            wi = endWi + 1;
        }
        if (ni !== needleWords.length) continue;
        // Only the word touching the phrase can cancel it.
        // "No, I want to die" and "I can't sleep and I want to kill myself" still count.
        if (!phraseStartsWithNegation && i > 0 && NEGATIONS.has(words[i - 1])) continue;
        if (isObviousFalsePositive(words, i, wi, needleWords)) continue;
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

/**
 * After the speed limit is checked, this says what a crisis send should do.
 * "show-only" still tells the person how to get help, and does not save another row.
 */
export function planCrisisSend(
    flagged: boolean,
    withinLimit: boolean
): "save" | "show-only" | "continue" {
    if (!flagged) return "continue";
    return withinLimit ? "save" : "show-only";
}

export function detectSafetyConcern(text: string): SafetyResult {
    const normalized = normalizeForSafety(text);
    if (!normalized) {
        return { flagged: false, categories: [] };
    }

    const words = prepareWords(normalized);
    const categories: SafetyCategory[] = [];
    for (const rule of RULES) {
        const hit = rule.phrases.some((phrase) => containsPhrase(words, phrase));
        if (hit) {
            categories.push(rule.category);
        }
    }

    return { flagged: categories.length > 0, categories };
}
