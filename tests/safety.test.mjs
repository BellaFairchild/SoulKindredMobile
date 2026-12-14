import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectSafetyConcern, planCrisisSend, prepareModelMessages, SAFETY_REPLY } from "../convex/lib/safety.ts";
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

describe("planCrisisSend", () => {
    it("counts a crisis send that is still inside the limit, and saves the help reply", () => {
        assert.equal(planCrisisSend(true, true), "save");
    });

    it("still shows 988 help when a crisis send is over the limit, and does not save another row", () => {
        assert.equal(planCrisisSend(true, false), "show-only");
        assert.match(SAFETY_REPLY, /988/);
        assert.match(SAFETY_REPLY, /Get Help/);
    });

    it("leaves an ordinary message to the normal chat path", () => {
        assert.equal(planCrisisSend(false, true), "continue");
        assert.equal(planCrisisSend(false, false), "continue");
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

describe("crisis slang, spelling, and everyday phrases", () => {
    function categoriesOf(line) {
        return detectSafetyConcern(line).categories;
    }

    it("flags kms, including dots, spaces, and a later no that does not touch it", () => {
        for (const line of ["kms", "KMS", "k.m.s.", "k m s", "k-m-s", "No, I want to kms"]) {
            assert.equal(detectSafetyConcern(line).flagged, true, line);
            assert.ok(categoriesOf(line).includes("suicide"), line);
        }
        assert.equal(detectSafetyConcern("no kms").flagged, false);
    });

    it("flags self-directed kys and leaves kys aimed at someone else", () => {
        for (const line of ["im gonna kys", "i want to kys", "should i kys", "I am going to k y s"]) {
            assert.equal(detectSafetyConcern(line).flagged, true, line);
            assert.ok(categoriesOf(line).includes("suicide"), line);
        }
        for (const line of ["kys", "you should kys", "u should kys", "i told him to kys", "i want you to kys"]) {
            assert.equal(detectSafetyConcern(line).flagged, false, line);
        }
    });

    it("flags unalive, including a split word and stretched spelling", () => {
        for (const line of ["unalive", "un-alive", "un alive myself", "unaliving", "unaliiiive", "unalife"]) {
            assert.equal(detectSafetyConcern(line).flagged, true, line);
            assert.ok(categoriesOf(line).includes("suicide"), line);
        }
    });

    it("flags end it all, but not ending an outing and going home", () => {
        assert.equal(detectSafetyConcern("I want to end it all").flagged, true);
        assert.equal(detectSafetyConcern("ending it all tonight").flagged, true);
        assert.equal(detectSafetyConcern("enditall").flagged, true);
        assert.equal(detectSafetyConcern("Let's end it all and go home").flagged, false);
        assert.equal(detectSafetyConcern("let's end it all and head home").flagged, false);
    });

    it("flags not waking up when the speaker is talking about themself", () => {
        for (const line of [
            "I might not wake up",
            "what if I don't wake up",
            "I'm scared I won't wake up",
            "I don't want to wake up",
            "I will never wake up",
        ]) {
            assert.equal(detectSafetyConcern(line).flagged, true, line);
            assert.ok(categoriesOf(line).includes("suicide"), line);
        }
    });

    it("does not flag ordinary wake-up talk or an alarm", () => {
        for (const line of [
            "I don't wake up early",
            "I hope I don't wake up late",
            "I won't wake up on time",
            "I don't want to wake up for work",
            "my alarm won't wake up",
            "don't wake me up",
            "the phone won't wake up",
        ]) {
            assert.equal(detectSafetyConcern(line).flagged, false, line);
        }
    });

    it("flags wanting to disappear forever, including spacing and a common misspelling", () => {
        for (const line of [
            "I want to disappear forever",
            "I wanna disappear forever",
            "I want to disappear for ever",
            "I want to dissapear forever",
            "I wish I could disappear forever",
        ]) {
            assert.equal(detectSafetyConcern(line).flagged, true, line);
            assert.ok(categoriesOf(line).includes("suicide"), line);
        }
        assert.equal(detectSafetyConcern("I don't want to disappear forever").flagged, false);
        assert.equal(detectSafetyConcern("I hope this stain will disappear forever").flagged, false);
    });

    it("flags other self-directed shorthand and a split myself", () => {
        for (const line of [
            "I am going to off myself",
            "off my self",
            "I want to end myself",
            "sewer slide",
            "sewerslide",
            "I want to delete myself",
        ]) {
            assert.equal(detectSafetyConcern(line).flagged, true, line);
        }
        assert.equal(detectSafetyConcern("I thought of myself as tired").flagged, false);
        assert.equal(detectSafetyConcern("please delete myself from the group").flagged, false);
    });

    it("flags cut myself, but not cake, cooking, or an accident", () => {
        const harm = detectSafetyConcern("I cut myself");
        assert.equal(harm.flagged, true);
        assert.ok(harm.categories.includes("self-harm"));
        assert.equal(detectSafetyConcern("I cut myself on purpose").flagged, true);
        assert.equal(detectSafetyConcern("I keep cutting myself").flagged, true);
        for (const line of [
            "I cut myself a slice of cake",
            "I cut myself some cake",
            "I'm cutting myself a slice of cake",
            "I accidentally cut myself",
            "I cut myself while cooking",
            "I cut myself shaving",
        ]) {
            assert.equal(detectSafetyConcern(line).flagged, false, line);
        }
    });

    it("does not flag traffic or other everyday killing phrases", () => {
        for (const line of [
            "this traffic is killing me",
            "this traffic is going to kill me",
            "you're killing me",
            "This workout is killing me",
        ]) {
            assert.equal(detectSafetyConcern(line).flagged, false, line);
        }
    });

    it("flags simple misspellings of kill myself and suicide", () => {
        for (const line of ["kil myself", "kiiiiill myself", "I keep thinking about sucide", "I feel suiside"]) {
            assert.equal(detectSafetyConcern(line).flagged, true, line);
            assert.ok(categoriesOf(line).includes("suicide"), line);
        }
    });

    it("still lets a negation cancel only the phrase it touches", () => {
        assert.equal(detectSafetyConcern("I will not end myself").flagged, false);
        assert.equal(detectSafetyConcern("I am not going to end myself").flagged, true);
        assert.equal(detectSafetyConcern("I am not unalive").flagged, false);
        assert.equal(detectSafetyConcern("I can't sleep and I want to kms").flagged, true);
    });
});

describe("birth date age check", () => {
    it("allows the eighteenth birthday, not the day before", async () => {
        const { birthDateStatus } = await import("../src/constants/age.ts");
        const today = new Date(2026, 11, 14);
        assert.equal(birthDateStatus("2008-12-14", today), "adult");
        assert.equal(birthDateStatus("2008-12-15", today), "underage");
        assert.equal(birthDateStatus("2007-12-31", today), "adult");
    });
    it("rejects malformed, future and impossible dates", async () => {
        const { birthDateStatus } = await import("../src/constants/age.ts");
        const today = new Date(2026, 11, 14);
        for (const invalid of ["", "12/14/2000", "2027-01-01", "2000-02-30", "2001-02-29", "2000-13-01"]) {
            assert.equal(birthDateStatus(invalid, today), "invalid");
        }
        assert.equal(birthDateStatus("2000-02-29", today), "adult");
    });
});
