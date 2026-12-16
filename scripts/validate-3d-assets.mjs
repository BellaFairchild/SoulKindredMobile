#!/usr/bin/env node
/**
 * SoulKindred 3D GLB Asset Budget Validator (Mission M15).
 *
 * Enforces AGENTS.md §4 mobile 3D budgets on every .glb file:
 * - Sanctuary GLB <= 8 MB (8,388,608 bytes)
 * - Companion rig GLB <= 4 MB (4,194,304 bytes)
 * - Visible triangles <= 50,000
 * - Mesh primitive draw calls <= 60
 * - Geometry compression required (KHR_draco_mesh_compression or EXT_meshopt_compression)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const BUDGETS = {
    sanctuaryMaxBytes: 8 * 1024 * 1024,
    companionMaxBytes: 4 * 1024 * 1024,
    maxVisibleTriangles: 50_000,
    maxDrawCalls: 60,
    requiredCompressionExtensions: [
        "KHR_draco_mesh_compression",
        "EXT_meshopt_compression",
    ],
};

const GLB_MAGIC = 0x46546c67; // "glTF" little-endian
const JSON_CHUNK_TYPE = 0x4e4f534a; // "JSON" little-endian

/**
 * Parses a binary .glb buffer and validates it against SoulKindred mobile 3D budgets.
 * @param {Buffer|Uint8Array} input
 * @param {"sanctuary"|"companion"} kind
 */
export function validateGlbBuffer(input, kind = "sanctuary") {
    const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
    const errors = [];
    const maxBytes =
        kind === "companion" ? BUDGETS.companionMaxBytes : BUDGETS.sanctuaryMaxBytes;

    if (buf.byteLength < 20) {
        return {
            ok: false,
            errors: ["File too small to be a valid GLB 2.0 binary"],
            metrics: { sizeBytes: buf.byteLength, triangles: 0, drawCalls: 0, extensionsUsed: [] },
        };
    }

    const magic = buf.readUInt32LE(0);
    const version = buf.readUInt32LE(4);
    const declaredLength = buf.readUInt32LE(8);
    if (magic !== GLB_MAGIC || version !== 2) {
        return {
            ok: false,
            errors: ["Invalid GLB 2.0 header magic or version"],
            metrics: { sizeBytes: buf.byteLength, triangles: 0, drawCalls: 0, extensionsUsed: [] },
        };
    }

    const chunk0Length = buf.readUInt32LE(12);
    const chunk0Type = buf.readUInt32LE(16);
    if (chunk0Type !== JSON_CHUNK_TYPE || 20 + chunk0Length > buf.byteLength) {
        return {
            ok: false,
            errors: ["Missing or truncated GLB JSON chunk"],
            metrics: { sizeBytes: buf.byteLength, triangles: 0, drawCalls: 0, extensionsUsed: [] },
        };
    }

    let gltf;
    try {
        const jsonText = buf.subarray(20, 20 + chunk0Length).toString("utf8");
        gltf = JSON.parse(jsonText);
    } catch {
        return {
            ok: false,
            errors: ["Failed to parse GLB JSON metadata"],
            metrics: { sizeBytes: buf.byteLength, triangles: 0, drawCalls: 0, extensionsUsed: [] },
        };
    }

    const effectiveSizeBytes = Math.max(buf.byteLength, declaredLength);
    if (effectiveSizeBytes > maxBytes) {
        errors.push(
            `GLB size ${(effectiveSizeBytes / (1024 * 1024)).toFixed(2)} MB exceeds ${(maxBytes / (1024 * 1024)).toFixed(0)} MB ${kind} budget`
        );
    }

    const extensionsUsed = Array.isArray(gltf.extensionsUsed) ? gltf.extensionsUsed : [];
    const hasCompression = BUDGETS.requiredCompressionExtensions.some((ext) =>
        extensionsUsed.includes(ext)
    );
    if (!hasCompression) {
        errors.push(
            `Missing required geometry compression extension (${BUDGETS.requiredCompressionExtensions.join(" or ")})`
        );
    }

    const accessors = Array.isArray(gltf.accessors) ? gltf.accessors : [];
    const meshes = Array.isArray(gltf.meshes) ? gltf.meshes : [];
    let drawCalls = 0;
    let triangles = 0;

    for (const mesh of meshes) {
        const primitives = Array.isArray(mesh?.primitives) ? mesh.primitives : [];
        for (const prim of primitives) {
            drawCalls += 1;
            const mode = prim?.mode ?? 4; // 4 = TRIANGLES
            let count = 0;
            if (typeof prim?.indices === "number" && accessors[prim.indices]?.count) {
                count = accessors[prim.indices].count;
            } else if (
                typeof prim?.attributes?.POSITION === "number" &&
                accessors[prim.attributes.POSITION]?.count
            ) {
                count = accessors[prim.attributes.POSITION].count;
            }
            if (mode === 4) triangles += Math.floor(count / 3);
            else if (mode === 5 || mode === 6) triangles += Math.max(0, count - 2);
        }
    }

    if (triangles > BUDGETS.maxVisibleTriangles) {
        errors.push(
            `Triangle count ${triangles} exceeds ${BUDGETS.maxVisibleTriangles} mobile budget`
        );
    }
    if (drawCalls > BUDGETS.maxDrawCalls) {
        errors.push(`Draw call count ${drawCalls} exceeds ${BUDGETS.maxDrawCalls} mobile budget`);
    }

    return {
        ok: errors.length === 0,
        errors,
        metrics: {
            sizeBytes: effectiveSizeBytes,
            triangles,
            drawCalls,
            extensionsUsed,
        },
    };
}

export function validateAssetsDirectory(assetsRoot) {
    const results = [];
    if (!fs.existsSync(assetsRoot)) return { ok: true, results };

    const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (entry.isFile() && entry.name.toLowerCase().endsWith(".glb")) {
                const kind = /companion|avatar|rig/i.test(entry.name) ? "companion" : "sanctuary";
                const buf = fs.readFileSync(full);
                const verdict = validateGlbBuffer(buf, kind);
                results.push({ file: path.relative(assetsRoot, full), kind, ...verdict });
            }
        }
    };
    walk(assetsRoot);

    return {
        ok: results.every((r) => r.ok),
        results,
    };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
    const dir = path.resolve(process.cwd(), "assets/sanctuaries");
    const { ok, results } = validateAssetsDirectory(dir);
    if (!ok) {
        console.error("3D GLB asset budget check FAILED:");
        for (const r of results.filter((x) => !x.ok)) {
            console.error(`  - ${r.file} (${r.kind}): ${r.errors.join("; ")}`);
        }
        process.exit(1);
    }
    console.log(
        `3D GLB asset budget check passed (${results.length} sanctuary/companion GLB asset(s) validated).`
    );
}
