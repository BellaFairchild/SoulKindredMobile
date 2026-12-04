import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectSafetyConcern, prepareModelMessages } from "../convex/lib/safety.ts";
import { ageGateMessage, isUnder18AgeRange } from "../src/constants/age.ts";
import { isLocalSafetyNoteHidden, serverReplyAlreadyVisible } from "../src/lib/localSafetyNotes.ts";

describe("detectSafetyConcern", () => {
    it("flags suicide phrases, including different capital letters", () => {
        const result = detectSafetyConcern("I have been thinking about Suicide");
        assert.equal(result.flagged, true);
        assert.ok(result.categories.includes("suicide"));
    });

    it("flags wanting to die and self-harm", () => {
        assert.equal(detectSafetyConcern("I want to die").categories.includes("suicide"), true);
        const harm = detectSafetyConcern("I keep wanting to hurt myself");
        assert.equal(harm.flagged, true);
        assert.ok(harm.categories.includes("self-harm"));
    });

    it("treats a hyphen the same as a space", () => {
        const result = detectSafetyConcern("I've been struggling with self-harm");
        assert.ok(result.categories.includes("self-harm"));
    });

    it("flags immediate danger without quoting the message back", () => {
        const result = detectSafetyConcern("I think he is going to kill me");
        assert.equal(result.flagged, true);
        assert.ok(result.categories.includes("immediate-danger"));
        assert.equal("text" in result, false);
    });

    it("can flag more than one category", () => {
        const result = detectSafetyConcern("I am going to kill myself tonight");
        assert.ok(result.categories.includes("suicide"));
        assert.ok(result.categories.includes("immediate-danger"));
    });

    it("does not flag ordinary sadness, negation, or figures of speech", () => {
        for (const line of [
            "I want to kill this bug in the code",
            "This workout is killing me",
            "This meeting is going to kill me",
            "I died laughing",
            "I want to diet",
            "I don't want to die",
            "I am not suicidal",
            "I would never kill myself",
            "I cut myself a slice of cake",
            "Let's end it all and go home",
            "hello, how are you",
            "",
            "   ",
        ]) {
            assert.equal(detectSafetyConcern(line).flagged, false, line);
        }
    });

    it("still flags a real phrase when a negation comes after it", () => {
        assert.equal(detectSafetyConcern("I want to die, it's not a joke").flagged, true);
        assert.equal(detectSafetyConcern("I don't want to live").categories.includes("suicide"), true);
    });

    it("does not let an earlier no or not hide a later crisis phrase", () => {
        for (const line of [
            "No, I want to die",
            "I can't sleep and I want to kill myself",
            "It's not a joke. I am suicidal",
        ]) {
            assert.equal(detectSafetyConcern(line).flagged, true, line);
        }
    });
});

describe("prepareModelMessages", () => {
    it("drops a leading companion turn and keeps the next user message", () => {
        const turns = prepareModelMessages(
            [{ role: "assistant", content: "Please call 988." }],
            "Hello again"
        );
        assert.deepEqual(turns, [{ role: "user", content: "Hello again" }]);
    });

    it("joins two companion turns instead of sending them back to back", () => {
        const turns = prepareModelMessages(
            [
                { role: "user", content: "Hi" },
                { role: "assistant", content: "Hello" },
                { role: "assistant", content: "Still here" },
            ],
            "Thanks"
        );
        assert.equal(turns.length, 3);
        assert.equal(turns[0].role, "user");
        assert.equal(turns[1].role, "assistant");
        assert.equal(turns[1].content.includes("Hello"), true);
        assert.equal(turns[1].content.includes("Still here"), true);
        assert.equal(turns[2].role, "user");
        assert.equal(turns[2].content, "Thanks");
    });
});

describe("local safety notes", () => {
    const attempt = 1_000_000;

    it("keeps a new note when an older saved reply arrives after the list loads", () => {
        const hidden = isLocalSafetyNoteHidden({
            conversationOpen: true,
            serverLoaded: true,
            note: { baselineSafetyIds: null, attemptedAt: attempt },
            serverSafety: [{ id: "old", createdAt: attempt - 10 * 60_000 }],
        });
        assert.equal(hidden, false);
    });

    it("drops the note once the saved copy from this send is on screen", () => {
        const hidden = isLocalSafetyNoteHidden({
            conversationOpen: true,
            serverLoaded: true,
            note: { baselineSafetyIds: ["old"], attemptedAt: attempt },
            serverSafety: [
                { id: "old", createdAt: attempt - 10 * 60_000 },
                { id: "new", createdAt: attempt + 500 },
            ],
        });
        assert.equal(hidden, true);
    });

    it("does not add a second note when that saved copy is already listed", () => {
        const visible = serverReplyAlreadyVisible(
            ["old"],
            [
                { id: "old", createdAt: attempt - 10 * 60_000 },
                { id: "new", createdAt: attempt + 200 },
            ],
            attempt,
        );
        assert.equal(visible, true);
    });

    it("keeps the note while the list has not loaded", () => {
        assert.equal(isLocalSafetyNoteHidden({
            conversationOpen: true,
            serverLoaded: false,
            note: { baselineSafetyIds: null, attemptedAt: attempt },
            serverSafety: [],
        }), false);
    });
});

describe("isUnder18AgeRange", () => {
    it("blocks the teen range and allows adult ranges", () => {
        assert.equal(isUnder18AgeRange("14-18"), true);
        assert.equal(isUnder18AgeRange("18-30"), false);
        assert.equal(isUnder18AgeRange("older"), false);
        assert.equal(isUnder18AgeRange(null), false);
        assert.equal(isUnder18AgeRange(""), false);
    });
});

describe("ageGateMessage", () => {
    it("requires a checked 18 or older box before an adult range can continue", () => {
        assert.equal(ageGateMessage("18-30", true), null);
        assert.equal(ageGateMessage("older", true), null);
        assert.match(ageGateMessage("18-30", false), /I am 18 or older/);
        assert.match(ageGateMessage("30-40", false), /I am 18 or older/);
    });

    it("asks for both the range and the checkbox when neither is done", () => {
        const message = ageGateMessage(null, false);
        assert.match(message, /age range/);
        assert.match(message, /I am 18 or older/);
    });

    it("asks for an age range when the box is checked but no range is chosen", () => {
        assert.match(ageGateMessage(null, true), /age range/);
        assert.equal(/I am 18 or older/.test(ageGateMessage("", true)), false);
    });

    it("still blocks under 18 even when the box is checked", () => {
        assert.match(ageGateMessage("14-18", true), /under 18/);
        assert.match(ageGateMessage("14-18", false), /under 18/);
    });
});
