import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

const files = resolve("assets/images/sanctuaries/artwork");
const source = readFileSync(resolve("src/sanctuary/sanctuaryArtwork.ts"), "utf8");
const scenes = [
    "companion-cabin", "worry-fire", "reflection-lake", "moonflower-nook",
    "rainlight-study", "beach-bungalow", "lake-cabin",
];

test("each illustrated scene has three local image variants within the artwork budget", () => {
    const expected = scenes.flatMap((id) =>
        ["hero", "desktop", "mobile"].map((variant) => `${id}-${variant}.jpg`)
    );
    expect(readdirSync(files).sort()).toEqual(expected.sort());

    let bytes = 0;
    for (const name of expected) {
        const data = readFileSync(resolve(files, name));
        expect(data.subarray(0, 3).toString("hex")).toBe("ffd8ff");
        expect(data.subarray(-2).toString("hex")).toBe("ffd9");
        expect(source).toContain(`require("../../assets/images/sanctuaries/artwork/${name}")`);
        bytes += data.byteLength;
    }
    expect(bytes).toBeLessThanOrEqual(2.5 * 1024 * 1024);
});
