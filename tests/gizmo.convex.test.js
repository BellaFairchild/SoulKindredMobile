import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "vitest";
import * as THREE from "three";
import {
    BOUTIQUE_CATALOG,
    DAILY_ROUTINE_SPARKS_CAP,
    KEEPSAKE_IDS,
} from "../convex/lib/journeys";
import { VOICE_ENABLED, BETA_PAYMENTS_ENABLED } from "../src/constants/features";
import {
    PRIVATE_LOCAL_ASSET_DIR,
    PRIVATE_LOCAL_GIZMO_FILE,
    PRIVATE_LOCAL_GIZMO_REQUEST,
    probePrivateLocalAsset,
    resolvePrivateLocalMetroRequest,
} from "../src/sanctuary/privateLocalAssetOverlay";
import {
    CABIN_RUG_BOUNDS,
    COZY_PET_PIP,
    GIZMO_DEFAULT_VISIBLE,
    GIZMO_SPLOOT_SCALE,
    GIZMO_CABIN_PLACEMENT,
    isGizmoCabinPreviewScene,
    resolveGizmoCabinPreview,
    shouldRenderGizmoInCabin,
    toggleGizmoVisibility,
} from "../src/sanctuary/gizmoCabinPreview";
import {
    GIZMO_WARM_UNLIT_LIFT,
    calibrateGizmoMaterialsForUnlitCabin,
    disposeGizmoRuntime,
} from "../src/sanctuary/gizmoMaterials";
import { COMPANION_CABIN_MANIFEST, WORRY_FIRE_MANIFEST } from "../src/sanctuary/sceneManifest";

function readGlbJson(glbPath) {
    const data = readFileSync(glbPath);
    expect(data.subarray(0, 4).toString("utf8")).toBe("glTF");
    let offset = 12;
    while (offset + 8 <= data.length) {
        const chunkLength = data.readUInt32LE(offset);
        const chunkType = data.subarray(offset + 4, offset + 8).toString("utf8");
        offset += 8;
        const chunk = data.subarray(offset, offset + chunkLength);
        offset += chunkLength;
        if (chunkType === "JSON") {
            return JSON.parse(chunk.toString("utf8"));
        }
    }
    throw new Error(`No JSON chunk in ${glbPath}`);
}

test("private local asset overlay stays unavailable and never throws when the Gizmo GLB is missing", () => {
    const missing = probePrivateLocalAsset({
        rootDir: process.cwd(),
        fileExists: () => false,
    });
    expect(missing.available).toBe(false);
    expect(missing.assetId).toBe("gizmo");
    expect(missing.reason).toBe("missing");
    expect(missing.localFileName).toBe(PRIVATE_LOCAL_GIZMO_FILE);
    expect(missing.relativePath).toBe(`${PRIVATE_LOCAL_ASSET_DIR}/${PRIVATE_LOCAL_GIZMO_FILE}`);

    const liveProbe = probePrivateLocalAsset({ rootDir: process.cwd() });
    expect(liveProbe.available).toBe(
        existsSync(resolve(PRIVATE_LOCAL_ASSET_DIR, PRIVATE_LOCAL_GIZMO_FILE))
    );
    if (!liveProbe.available) {
        expect(liveProbe.reason).toBe("missing");
    }

    const metroMissing = resolvePrivateLocalMetroRequest({
        moduleName: PRIVATE_LOCAL_GIZMO_REQUEST,
        rootDir: process.cwd(),
        fileExists: () => false,
    });
    expect(metroMissing).toEqual({
        handled: true,
        available: false,
        type: "sourceFile",
        filePath: resolve("src/sanctuary/privateGizmoUnavailable.js"),
    });
});

test("Metro overlay resolves the private Gizmo GLB only when the local file is present", () => {
    const fixtureRoot = mkdtempSync(join(tmpdir(), "sk-private-gizmo-"));
    try {
        const present = resolvePrivateLocalMetroRequest({
            moduleName: PRIVATE_LOCAL_GIZMO_REQUEST,
            rootDir: fixtureRoot,
            fileExists: (filePath) => filePath.endsWith(PRIVATE_LOCAL_GIZMO_FILE),
        });
        expect(present.handled).toBe(true);
        expect(present.available).toBe(true);
        expect(present.type).toBe("asset");
        expect(present.filePath).toBe(
            resolve(fixtureRoot, PRIVATE_LOCAL_ASSET_DIR, PRIVATE_LOCAL_GIZMO_FILE)
        );

        const ignored = resolvePrivateLocalMetroRequest({
            moduleName: "./LivingSanctuary3DCanvas",
            rootDir: fixtureRoot,
            fileExists: () => true,
        });
        expect(ignored).toEqual({ handled: false });
    } finally {
        rmSync(fixtureRoot, { recursive: true, force: true });
    }
});

test("Gizmo stays optional, defaults OFF, uses XL 2.6x sploot scale, and sits on the bed-free cabin rug", () => {
    expect(GIZMO_DEFAULT_VISIBLE).toBe(false);
    expect(GIZMO_SPLOOT_SCALE).toBe(2.6);
    expect(GIZMO_CABIN_PLACEMENT.scale).toBe(2.6);
    expect(isGizmoCabinPreviewScene("companion_cabin")).toBe(true);
    expect(isGizmoCabinPreviewScene("worry_fire")).toBe(false);

    const hiddenByDefault = resolveGizmoCabinPreview({
        sceneId: "companion_cabin",
        assetAvailable: true,
        visible: GIZMO_DEFAULT_VISIBLE,
    });
    expect(hiddenByDefault.showToggle).toBe(true);
    expect(hiddenByDefault.visible).toBe(false);
    expect(shouldRenderGizmoInCabin(hiddenByDefault)).toBe(false);

    const shown = toggleGizmoVisibility(hiddenByDefault);
    expect(shown.visible).toBe(true);
    expect(shouldRenderGizmoInCabin(shown)).toBe(true);

    const hiddenAgain = toggleGizmoVisibility(shown);
    expect(hiddenAgain.visible).toBe(false);

    const publicBuild = resolveGizmoCabinPreview({
        sceneId: "companion_cabin",
        assetAvailable: false,
        visible: true,
    });
    expect(publicBuild.assetAvailable).toBe(false);
    expect(publicBuild.showToggle).toBe(false);
    expect(publicBuild.visible).toBe(false);
    expect(shouldRenderGizmoInCabin(publicBuild)).toBe(false);

    const worryFire = resolveGizmoCabinPreview({
        sceneId: WORRY_FIRE_MANIFEST.sceneId,
        assetAvailable: true,
        visible: true,
    });
    expect(worryFire.showToggle).toBe(false);
    expect(shouldRenderGizmoInCabin(worryFire)).toBe(false);

    const [x, y, z] = GIZMO_CABIN_PLACEMENT.position;
    expect(y).toBeCloseTo(CABIN_RUG_BOUNDS.minY);
    expect(x).toBeGreaterThan(CABIN_RUG_BOUNDS.minX);
    expect(x).toBeLessThan(CABIN_RUG_BOUNDS.maxX);
    expect(z).toBeGreaterThan(CABIN_RUG_BOUNDS.minZ);
    expect(z).toBeLessThan(CABIN_RUG_BOUNDS.maxZ);
    expect(GIZMO_CABIN_PLACEMENT.bedFree).toBe(true);

    const cabinGlb = readGlbJson(resolve(COMPANION_CABIN_MANIFEST.glbAssetRef));
    const nodeNames = (cabinGlb.nodes ?? []).map((node) => node.name);
    expect(nodeNames).toContain("SK_rug");
    expect(nodeNames.some((name) => /bed/i.test(name ?? ""))).toBe(false);

    const canvas3d = readFileSync(resolve("src/sanctuary/LivingSanctuary3DCanvas.tsx"), "utf8");
    expect(canvas3d).toContain("GizmoCabinPet");
    expect(canvas3d).toContain("from \"./GizmoCabinPet\"");
    expect(canvas3d.match(/<Canvas/g)?.length).toBe(1);
    expect(canvas3d).toContain("CabinFireplaceFx");
    expect(canvas3d).not.toContain("pip.glb");
});

test("Gizmo preview does not change rewards, feature flags, or Pip Coming Soon status", () => {
    expect(KEEPSAKE_IDS).toEqual([
        "smooth_lake_pebble",
        "warm_ember_ash",
        "pressed_fern_leaf",
        "soft_starlight_bell",
    ]);
    expect(DAILY_ROUTINE_SPARKS_CAP).toBe(40);
    expect(BOUTIQUE_CATALOG.map((item) => item.id)).toEqual([
        "lantern_amber",
        "tea_kettle_clay",
        "knit_throw_sage",
        "firefly_jar",
        "rain_chime_copper",
        "stargazer_scarf",
    ]);
    expect(VOICE_ENABLED).toBe(false);
    expect(BETA_PAYMENTS_ENABLED).toBe(false);
    expect(COZY_PET_PIP).toEqual({
        id: "pip",
        name: "Pip",
        status: "coming-soon",
        active: false,
    });

    const previewSources = [
        "src/sanctuary/gizmoCabinPreview.ts",
        "src/sanctuary/GizmoCabinPet.tsx",
        "src/sanctuary/privateLocalAssetOverlay.ts",
        "src/sanctuary/LivingSanctuary3DCanvas.tsx",
        "src/sanctuary/LivingSanctuaryCanvas.tsx",
    ].map((path) => readFileSync(resolve(path), "utf8")).join("\n");
    expect(previewSources).not.toMatch(/redeemBoutiqueItem|grantSparks|KEEPSAKE_CATALOG/);
    expect(previewSources).not.toMatch(/pip\.glb|activatePip|PIP_ENABLED\s*=\s*true/);
});

test("Gizmo material helper brightens dark PBR maps for the unlit cabin and disposes GPU resources", () => {
    const darkMap = new THREE.Texture();
    const darkPbr = new THREE.MeshStandardMaterial({
        map: darkMap,
        color: new THREE.Color(0.22, 0.18, 0.14),
        metalness: 0.65,
        roughness: 0.8,
    });
    const geometry = new THREE.PlaneGeometry(1, 1);
    const mesh = new THREE.Mesh(geometry, darkPbr);
    const root = new THREE.Group();
    root.add(mesh);

    calibrateGizmoMaterialsForUnlitCabin(root);

    expect(mesh.material.isMeshBasicMaterial).toBe(true);
    expect(mesh.material.toneMapped).toBe(false);
    expect(mesh.material.map).toBe(darkMap);
    expect(mesh.material.color.r).toBeGreaterThan(0.22);
    expect(mesh.material.color.g).toBeGreaterThan(0.18);
    expect(mesh.material.color.b).toBeGreaterThan(0.14);
    expect(mesh.material.color.r).toBeGreaterThan(mesh.material.color.b);
    expect(mesh.material.color.r).toBeLessThanOrEqual(GIZMO_WARM_UNLIT_LIFT.maxChannel);
    expect(mesh.castShadow).toBe(false);
    expect(mesh.receiveShadow).toBe(false);

    let geometryDisposed = false;
    let materialDisposed = false;
    let mapDisposed = false;
    geometry.dispose = () => {
        geometryDisposed = true;
    };
    mesh.material.dispose = () => {
        materialDisposed = true;
    };
    darkMap.dispose = () => {
        mapDisposed = true;
    };

    disposeGizmoRuntime(root);
    expect(geometryDisposed).toBe(true);
    expect(materialDisposed).toBe(true);
    expect(mapDisposed).toBe(true);
});

test("private Gizmo GLBs stay gitignored and untracked", () => {
    const gitignore = readFileSync(resolve(".gitignore"), "utf8");
    expect(gitignore).toContain("assets/private-local/*");
    expect(gitignore).toContain("!assets/private-local/README.md");
    expect(gitignore).toContain("!assets/private-local/manifest.json");

    const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" })
        .split("\n")
        .filter(Boolean);
    expect(tracked.some((file) => file.startsWith("assets/private-local/") && file.endsWith(".glb"))).toBe(
        false
    );
    expect(existsSync(resolve("assets/private-local/README.md"))).toBe(true);
    expect(existsSync(resolve("assets/private-local/manifest.json"))).toBe(true);
    expect(() =>
        execFileSync("git", ["check-ignore", "-q", "assets/private-local/README.md"])
    ).toThrow();
    expect(() =>
        execFileSync("git", ["check-ignore", "-q", "assets/private-local/manifest.json"])
    ).toThrow();

    const readme = readFileSync(resolve("assets/private-local/README.md"), "utf8");
    expect(readme).toContain("gizmo.glb");
    expect(readme).toContain("assets\\private-local");
    expect(readme).toContain("Geekett");
    expect(readme).not.toMatch(/https?:\/\//);
    expect(readme).not.toContain("—");
    expect(readme).not.toMatch(/Fairchild/i);

    const manifest = JSON.parse(readFileSync(resolve("assets/private-local/manifest.json"), "utf8"));
    expect(manifest.assets[0].localFileName).toBe("gizmo.glb");
    expect(JSON.stringify(manifest)).not.toMatch(/https?:\/\//);

    const ignoredStatus = execFileSync(
        "git",
        ["check-ignore", "-q", "assets/private-local/gizmo.glb"],
        { encoding: "utf8" }
    );
    expect(ignoredStatus).toBe("");
});
