import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectSafetyConcern } from "../convex/lib/safety.ts";
import { isUnder18AgeRange } from "../src/constants/age.ts";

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

    it("does not flag ordinary sadness or figures of speech", () => {
        for (const line of [
            "I want to kill this bug in the code",
            "This workout is killing me",
            "I died laughing",
            "I want to diet",
            "hello, how are you",
            "",
            "   ",
        ]) {
            assert.equal(detectSafetyConcern(line).flagged, false, line);
        }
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
