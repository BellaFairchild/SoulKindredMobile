import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BUDGETS, validateGlbBuffer } from "../scripts/validate-3d-assets.mjs";

function buildSyntheticGlb(gltfJson, declaredByteLengthOverride) {
    const rawJson = Buffer.from(JSON.stringify(gltfJson), "utf8");
    const padLen = (4 - (rawJson.length % 4)) % 4;
    const paddedJson = Buffer.concat([rawJson, Buffer.alloc(padLen, 0x20)]);
    const totalLength = 20 + paddedJson.length;
    const header = Buffer.alloc(20);
    header.writeUInt32LE(0x46546c67, 0); // glTF
    header.writeUInt32LE(2, 4); // version 2
    header.writeUInt32LE(declaredByteLengthOverride ?? totalLength, 8);
    header.writeUInt32LE(paddedJson.length, 12);
    header.writeUInt32LE(0x4e4f534a, 16); // JSON
    return Buffer.concat([header, paddedJson]);
}

describe("M15 3D GLB asset budget validator", () => {
    it("accepts a Draco-compressed sanctuary GLB within all mobile budgets", () => {
        const buf = buildSyntheticGlb(
            {
                asset: { version: "2.0" },
                extensionsUsed: ["KHR_draco_mesh_compression"],
                accessors: [{ count: 36_000 }], // 12,000 triangles
                meshes: [{ primitives: [{ indices: 0, mode: 4 }] }],
            },
            3 * 1024 * 1024 // 3 MB
        );

        const res = validateGlbBuffer(buf, "sanctuary");
        assert.equal(res.ok, true);
        assert.equal(res.metrics.triangles, 12_000);
        assert.equal(res.metrics.drawCalls, 1);
    });

    it("rejects uncompressed GLBs", () => {
        const buf = buildSyntheticGlb({
            asset: { version: "2.0" },
            accessors: [{ count: 300 }],
            meshes: [{ primitives: [{ indices: 0, mode: 4 }] }],
        });
        const res = validateGlbBuffer(buf, "sanctuary");
        assert.equal(res.ok, false);
        assert.ok(res.errors.some((e) => e.includes("compression")));
    });

    it("rejects oversized sanctuary (>8 MB) and companion (>4 MB) GLBs", () => {
        const gltf = {
            asset: { version: "2.0" },
            extensionsUsed: ["EXT_meshopt_compression"],
            accessors: [{ count: 300 }],
            meshes: [{ primitives: [{ indices: 0, mode: 4 }] }],
        };
        const bigSanctuary = buildSyntheticGlb(gltf, BUDGETS.sanctuaryMaxBytes + 1024);
        assert.equal(validateGlbBuffer(bigSanctuary, "sanctuary").ok, false);

        const bigCompanion = buildSyntheticGlb(gltf, BUDGETS.companionMaxBytes + 1024);
        assert.equal(validateGlbBuffer(bigCompanion, "companion").ok, false);
    });

    it("rejects GLBs exceeding 50,000 triangles or 60 draw calls", () => {
        const hiTri = buildSyntheticGlb({
            asset: { version: "2.0" },
            extensionsUsed: ["KHR_draco_mesh_compression"],
            accessors: [{ count: 180_000 }], // 60,000 tris
            meshes: [{ primitives: [{ indices: 0, mode: 4 }] }],
        });
        assert.equal(validateGlbBuffer(hiTri, "sanctuary").ok, false);

        const hiDraw = buildSyntheticGlb({
            asset: { version: "2.0" },
            extensionsUsed: ["KHR_draco_mesh_compression"],
            accessors: [{ count: 30 }],
            meshes: [
                {
                    primitives: Array.from({ length: 65 }, () => ({ indices: 0, mode: 4 })),
                },
            ],
        });
        assert.equal(validateGlbBuffer(hiDraw, "sanctuary").ok, false);
    });

    it("rejects corrupted non-GLB buffers cleanly", () => {
        const res = validateGlbBuffer(Buffer.from("not a glb file at all"), "sanctuary");
        assert.equal(res.ok, false);
    });
});
