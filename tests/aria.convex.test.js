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
    PRIVATE_LOCAL_ARIA_CABIN_FILE,
    PRIVATE_LOCAL_ARIA_CABIN_REQUEST,
    PRIVATE_LOCAL_ASSET_DIR,
    probePrivateLocalAriaCabin,
    resolvePrivateLocalMetroRequest,
} from "../src/sanctuary/privateLocalAssetOverlay";
import {
    ARIA_CABIN_PLACEMENT,
    ARIA_DEFAULT_VISIBLE,
    ARIA_GREETING_CLIP_PATTERNS,
    ARIA_MIXER_DELTA_MAX,
    ARIA_SEATED_CLIP_PATTERNS,
    CABIN_ARMCHAIR_BOUNDS,
    CABIN_ROUND_TABLE_BOUNDS,
    ariaRuntimeKeepsSkinnedBindings,
    cabinArmchairKeepsFurnitureStill,
    clampAriaMixerDelta,
    cloneAriaForRuntime,
    createAriaRigPlayback,
    disposeAriaPlaybackAndRuntime,
    isAriaCabinPreviewScene,
    isAriaClearOfCabinObstacles,
    isAriaSeatedInCabinArmchair,
    resolveAriaAnimationClips,
    resolveAriaCabinPreview,
    resolveAriaFacingCameraYaw,
    shouldRenderAriaInCabin,
    toggleAriaVisibility,
} from "../src/sanctuary/ariaCabinRig";
import {
    ARIA_WARM_UNLIT_LIFT,
    disposeAriaRuntime,
} from "../src/sanctuary/ariaMaterials";
import {
    CABIN_FIREPLACE_NODE,
    CABIN_FLAME_NODE,
    CABIN_HEARTH_GLOW_POSITION,
} from "../src/sanctuary/cabinFireplaceMotion";
import { FOCUS_HEARTH_COMPANION_ANCHOR } from "../src/sanctuary/focusHearthAssets";
import {
    COZY_PET_PIP,
    GIZMO_CABIN_PLACEMENT,
    GIZMO_DEFAULT_VISIBLE,
} from "../src/sanctuary/gizmoCabinPreview";
import {
    COMPANION_CABIN_MANIFEST,
    COZY_CABIN_GLB_REF,
    WORRY_FIRE_MANIFEST,
} from "../src/sanctuary/sceneManifest";
import { WARM_HEARTH_EMBER_PLACEMENT } from "../src/sanctuary/warmHearthEmberCabin";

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

function hipsTrack(name = "Hips.position") {
    return new THREE.VectorKeyframeTrack(name, [0, 0.4, 0.8], [0, 0, 0, 0, 0.04, 0, 0, 0, 0]);
}

function makeClip(name, duration = 0.8) {
    return new THREE.AnimationClip(name, duration, [hipsTrack()]);
}

function makeRigRoot() {
    const root = new THREE.Group();
    const hips = new THREE.Bone();
    hips.name = "Hips";
    root.add(hips);
    return root;
}

function makeSkinnedAria() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute([0, 0, 0, 0.1, 0.4, 0, -0.1, 0.4, 0], 3)
    );
    geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4));
    geometry.setAttribute(
        "skinWeight",
        new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4)
    );
    const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(0.22, 0.18, 0.14),
        map: new THREE.Texture(),
    });
    const mesh = new THREE.SkinnedMesh(geometry, material);
    mesh.name = "AriaBody";
    const hips = new THREE.Bone();
    hips.name = "Hips";
    mesh.add(hips);
    mesh.bind(new THREE.Skeleton([hips]));
    const root = new THREE.Group();
    root.add(mesh);
    return { root, mesh, hips, geometry, material };
}

test("private local asset overlay returns a safe fallback when aria_cabin.glb is missing", () => {
    const missing = probePrivateLocalAriaCabin({
        rootDir: process.cwd(),
        fileExists: () => false,
    });
    expect(missing.available).toBe(false);
    expect(missing.assetId).toBe("aria_cabin");
    expect(missing.reason).toBe("missing");
    expect(missing.localFileName).toBe(PRIVATE_LOCAL_ARIA_CABIN_FILE);
    expect(missing.relativePath).toBe(`${PRIVATE_LOCAL_ASSET_DIR}/${PRIVATE_LOCAL_ARIA_CABIN_FILE}`);

    const liveProbe = probePrivateLocalAriaCabin({ rootDir: process.cwd() });
    expect(liveProbe.available).toBe(
        existsSync(resolve(PRIVATE_LOCAL_ASSET_DIR, PRIVATE_LOCAL_ARIA_CABIN_FILE))
    );
    if (!liveProbe.available) {
        expect(liveProbe.reason).toBe("missing");
    }

    const metroMissing = resolvePrivateLocalMetroRequest({
        moduleName: PRIVATE_LOCAL_ARIA_CABIN_REQUEST,
        rootDir: process.cwd(),
        fileExists: () => false,
    });
    expect(metroMissing).toEqual({
        handled: true,
        available: false,
        type: "sourceFile",
        filePath: resolve("src/sanctuary/privateAriaCabinUnavailable.js"),
    });

    const fixtureRoot = mkdtempSync(join(tmpdir(), "sk-private-aria-"));
    try {
        const present = resolvePrivateLocalMetroRequest({
            moduleName: PRIVATE_LOCAL_ARIA_CABIN_REQUEST,
            rootDir: fixtureRoot,
            fileExists: (filePath) => filePath.endsWith(PRIVATE_LOCAL_ARIA_CABIN_FILE),
        });
        expect(present.handled).toBe(true);
        expect(present.available).toBe(true);
        expect(present.type).toBe("asset");
        expect(present.filePath).toBe(
            resolve(fixtureRoot, PRIVATE_LOCAL_ASSET_DIR, PRIVATE_LOCAL_ARIA_CABIN_FILE)
        );
    } finally {
        rmSync(fixtureRoot, { recursive: true, force: true });
    }
});

test("private Aria GLBs stay gitignored, untracked, and documented for Windows placement", () => {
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
    expect(() =>
        execFileSync("git", ["check-ignore", "-q", "assets/private-local/aria_cabin.glb"])
    ).not.toThrow();

    const readme = readFileSync(resolve("assets/private-local/README.md"), "utf8");
    expect(readme).toContain("aria_cabin.glb");
    expect(readme).toContain("assets\\private-local\\aria_cabin.glb");
    expect(readme).toContain("gizmo.glb");
    expect(readme).toContain("warm_hearth_ember.glb");
    expect(readme).toContain("Geekett");
    expect(readme).not.toMatch(/https?:\/\//);
    expect(readme).not.toContain("—");
    expect(readme).not.toMatch(/Fairchild/i);

    const manifest = JSON.parse(readFileSync(resolve("assets/private-local/manifest.json"), "utf8"));
    expect(manifest.assets.map((asset) => asset.localFileName)).toEqual([
        "gizmo.glb",
        "warm_hearth_ember.glb",
        "aria_cabin.glb",
    ]);
    expect(manifest.assets[2].defaultVisible).toBe(false);
    expect(JSON.stringify(manifest)).not.toMatch(/https?:\/\//);

    const metro = readFileSync(resolve("metro.config.js"), "utf8");
    expect(metro).toContain("soulkindred-private-aria-cabin");
    expect(metro).toContain("aria_cabin.glb");
    expect(metro).toContain("privateAriaCabinUnavailable.js");
});

test("Aria defaults OFF, respects Show/Hide, and sits in the Cabin armchair without moving furniture", () => {
    expect(ARIA_DEFAULT_VISIBLE).toBe(false);
    expect(GIZMO_DEFAULT_VISIBLE).toBe(false);
    expect(isAriaCabinPreviewScene("companion_cabin")).toBe(true);
    expect(isAriaCabinPreviewScene("worry_fire")).toBe(false);

    const hiddenByDefault = resolveAriaCabinPreview({
        sceneId: "companion_cabin",
        assetAvailable: true,
        visible: ARIA_DEFAULT_VISIBLE,
    });
    expect(hiddenByDefault.showToggle).toBe(true);
    expect(hiddenByDefault.visible).toBe(false);
    expect(shouldRenderAriaInCabin(hiddenByDefault)).toBe(false);

    const shown = toggleAriaVisibility(hiddenByDefault);
    expect(shown.visible).toBe(true);
    expect(shouldRenderAriaInCabin(shown)).toBe(true);

    const hiddenAgain = toggleAriaVisibility(shown);
    expect(hiddenAgain.visible).toBe(false);

    const publicBuild = resolveAriaCabinPreview({
        sceneId: "companion_cabin",
        assetAvailable: false,
        visible: true,
    });
    expect(publicBuild.assetAvailable).toBe(false);
    expect(publicBuild.showToggle).toBe(false);
    expect(publicBuild.visible).toBe(false);
    expect(shouldRenderAriaInCabin(publicBuild)).toBe(false);

    const worryFire = resolveAriaCabinPreview({
        sceneId: WORRY_FIRE_MANIFEST.sceneId,
        assetAvailable: true,
        visible: true,
    });
    expect(worryFire.showToggle).toBe(false);
    expect(shouldRenderAriaInCabin(worryFire)).toBe(false);

    expect(isAriaSeatedInCabinArmchair()).toBe(true);
    expect(isAriaClearOfCabinObstacles()).toBe(true);
    expect(ARIA_CABIN_PLACEMENT.position[0]).toBeCloseTo(FOCUS_HEARTH_COMPANION_ANCHOR[0]);
    expect(ARIA_CABIN_PLACEMENT.position[2]).toBeCloseTo(FOCUS_HEARTH_COMPANION_ANCHOR[2]);
    expect(ARIA_CABIN_PLACEMENT.position[0]).toBeGreaterThan(CABIN_ARMCHAIR_BOUNDS.minX);
    expect(ARIA_CABIN_PLACEMENT.position[0]).toBeLessThan(CABIN_ARMCHAIR_BOUNDS.maxX);
    expect(ARIA_CABIN_PLACEMENT.position[2]).toBeGreaterThan(CABIN_ARMCHAIR_BOUNDS.minZ);
    expect(ARIA_CABIN_PLACEMENT.position[2]).toBeLessThan(CABIN_ARMCHAIR_BOUNDS.maxZ);
    expect(ARIA_CABIN_PLACEMENT.position[2]).toBeLessThan(GIZMO_CABIN_PLACEMENT.position[2]);
    expect(ARIA_CABIN_PLACEMENT.position[0]).toBeGreaterThan(CABIN_ROUND_TABLE_BOUNDS.maxX);
    expect(ARIA_CABIN_PLACEMENT.position[1]).toBeLessThan(WARM_HEARTH_EMBER_PLACEMENT.position[1]);
    expect(ARIA_CABIN_PLACEMENT.position[1]).toBeLessThan(CABIN_HEARTH_GLOW_POSITION[1] + 0.2);
    expect(ARIA_CABIN_PLACEMENT.movesArmchair).toBe(false);
    expect(ARIA_CABIN_PLACEMENT.movesMantel).toBe(false);
    expect(ARIA_CABIN_PLACEMENT.movesCamera).toBe(false);

    const yaw = resolveAriaFacingCameraYaw();
    const camera = COMPANION_CABIN_MANIFEST.cameraRig.position;
    const toCameraX = camera[0] - ARIA_CABIN_PLACEMENT.position[0];
    const toCameraZ = camera[2] - ARIA_CABIN_PLACEMENT.position[2];
    const facingX = Math.sin(yaw);
    const facingZ = Math.cos(yaw);
    const facingDot =
        (facingX * toCameraX + facingZ * toCameraZ) / Math.hypot(toCameraX, toCameraZ);
    expect(facingDot).toBeGreaterThan(0.95);

    const still = cabinArmchairKeepsFurnitureStill();
    expect(still.movesArmchair).toBe(false);
    expect(still.movesMantel).toBe(false);
    expect(still.movesCamera).toBe(false);
    expect(still.armchairNode).toBe("SK_armchair");
    expect(still.fireplaceNode).toBe(CABIN_FIREPLACE_NODE);
    expect(still.flameNode).toBe(CABIN_FLAME_NODE);

    const cabinGlb = readGlbJson(resolve(COZY_CABIN_GLB_REF));
    const nodeNames = (cabinGlb.nodes ?? []).map((node) => node.name);
    expect(nodeNames).toContain("SK_armchair");
    expect(nodeNames).toContain("SK_roundtable");
    expect(nodeNames).toContain("SK_fireplace");
    expect(nodeNames).toContain("SK_flame");
    expect(nodeNames).toContain("SK_rug");

    const armchair = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 1.8), new THREE.MeshBasicMaterial());
    armchair.name = "SK_armchair";
    armchair.position.set(0.12, 0.82, -1.43);
    const armchairPositionBefore = armchair.position.clone();
    const cameraRigBefore = [...COMPANION_CABIN_MANIFEST.cameraRig.position];
    const mantelBefore = [...WARM_HEARTH_EMBER_PLACEMENT.position];

    const aria = new THREE.Group();
    aria.name = "aria-cabin-companion";
    aria.position.set(...ARIA_CABIN_PLACEMENT.position);
    expect(armchair.position.equals(armchairPositionBefore)).toBe(true);
    expect(COMPANION_CABIN_MANIFEST.cameraRig.position).toEqual(cameraRigBefore);
    expect(WARM_HEARTH_EMBER_PLACEMENT.position).toEqual(mantelBefore);

    const canvas3d = readFileSync(resolve("src/sanctuary/LivingSanctuary3DCanvas.tsx"), "utf8");
    expect(canvas3d).toContain("AriaCabinCompanion");
    expect(canvas3d).toContain("from \"./AriaCabinCompanion\"");
    expect(canvas3d.match(/<Canvas/g)?.length).toBe(1);
    expect(canvas3d).toContain("GizmoCabinPet");
    expect(canvas3d).toContain("WarmHearthEmberKeepsake");
    expect(canvas3d).toContain("CabinFireplaceFx");
    expect(canvas3d).toContain("ariaAnimate={!calmMotion}");
    expect(canvas3d).not.toContain("pip.glb");
    expect(canvas3d).not.toMatch(/SK_armchair.*(position|rotation|scale)\s*=/);
    expect(canvas3d).not.toMatch(/SK_fireplace.*(position|rotation|scale)\s*=/);

    const canvas2d = readFileSync(resolve("src/sanctuary/LivingSanctuaryCanvas.tsx"), "utf8");
    expect(canvas2d).toContain("Show Aria");
    expect(canvas2d).toContain("Hide Aria");
    expect(canvas2d).toContain("Show Gizmo");

    armchair.geometry.dispose();
    armchair.material.dispose();
});

test("Aria greeting resolves to a seated idle cross-fade and freezes in reduced motion or low power", () => {
    expect(ARIA_GREETING_CLIP_PATTERNS).toEqual(["greet", "wave", "hello", "welcome"]);
    expect(ARIA_SEATED_CLIP_PATTERNS).toEqual(["sit", "idle", "breathe", "rest"]);
    expect(clampAriaMixerDelta(-1)).toBe(0);
    expect(clampAriaMixerDelta(0.2)).toBe(ARIA_MIXER_DELTA_MAX);
    expect(clampAriaMixerDelta(0.016)).toBeCloseTo(0.016);

    const greeting = makeClip("WelcomeWave");
    const seated = makeClip("SitIdleBreathe");
    const resolved = resolveAriaAnimationClips([greeting, seated, makeClip("Talk")]);
    expect(resolved.greeting).toBe(greeting);
    expect(resolved.seated).toBe(seated);

    const missingNames = resolveAriaAnimationClips([makeClip("Take 001"), makeClip("Take 002")]);
    expect(missingNames.greeting).toBe(null);
    expect(missingNames.seated?.name).toBe("Take 001");

    const oneClip = resolveAriaAnimationClips([makeClip("Hello")]);
    expect(oneClip.greeting?.name).toBe("Hello");
    expect(oneClip.fallback?.name).toBe("Hello");

    const none = resolveAriaAnimationClips([]);
    expect(none.greeting).toBe(null);
    expect(none.seated).toBe(null);
    expect(none.fallback).toBe(null);

    const root = makeRigRoot();
    const playback = createAriaRigPlayback({
        root,
        clips: [greeting, seated],
        animate: true,
    });
    expect(playback.greetingAction?.isRunning()).toBe(true);
    expect(playback.clips.seated).toBe(seated);

    // The Cabin companion mount path can re-apply animate=true. That must not
    // skip the greeting and jump straight to the seated idle loop.
    playback.setAnimate(true);
    playback.update(0.016);
    expect(playback.greetingAction?.isRunning()).toBe(true);
    expect(playback.seatedAction?.isRunning()).toBe(false);

    for (let step = 0; step < 20; step += 1) {
        playback.update(0.05);
    }
    expect(playback.greetingPlayed).toBe(true);
    expect(playback.seatedAction?.isRunning()).toBe(true);

    playback.setAnimate(false);
    const frozenTime = playback.mixer.time;
    playback.update(0.05);
    playback.update(0.05);
    expect(playback.animate).toBe(false);
    expect(playback.mixer.time).toBe(frozenTime);
    expect(playback.seatedAction?.paused || playback.clips.fallback == null).toBe(true);
    expect(playback.seatedAction?.getEffectiveWeight()).toBe(1);

    const interrupted = createAriaRigPlayback({
        root: makeRigRoot(),
        clips: [greeting, seated],
        animate: true,
    });
    interrupted.update(0.05);
    expect(interrupted.greetingAction?.isRunning()).toBe(true);
    expect(interrupted.seatedAction?.getEffectiveWeight()).toBe(0);
    interrupted.setAnimate(false);
    expect(interrupted.seatedAction?.getEffectiveWeight()).toBe(1);
    expect(interrupted.seatedAction?.paused).toBe(true);
    interrupted.dispose();

    playback.dispose();

    const frozenStart = createAriaRigPlayback({
        root: makeRigRoot(),
        clips: [greeting, seated],
        animate: false,
    });
    expect(frozenStart.animate).toBe(false);
    const startTime = frozenStart.mixer.time;
    frozenStart.update(0.05);
    expect(frozenStart.mixer.time).toBe(startTime);
    frozenStart.dispose();

    const unrigged = createAriaRigPlayback({
        root: makeRigRoot(),
        clips: [],
        animate: true,
    });
    unrigged.update(0.016);
    unrigged.dispose();
});

test("Aria material lift keeps SkinnedMesh bindings and disposes mixer plus GPU resources", () => {
    const { root, mesh, hips, geometry, material } = makeSkinnedAria();
    const cloned = cloneAriaForRuntime(root);
    expect(ariaRuntimeKeepsSkinnedBindings(cloned)).toBe(true);

    let clonedMesh = null;
    cloned.traverse((obj) => {
        if (obj.isSkinnedMesh) clonedMesh = obj;
    });
    expect(clonedMesh).toBeTruthy();
    expect(clonedMesh.isSkinnedMesh).toBe(true);
    expect(clonedMesh.skeleton.bones[0]).not.toBe(hips);
    expect(clonedMesh.material.isMeshBasicMaterial).toBe(true);
    expect(clonedMesh.material.toneMapped).toBe(false);
    expect(clonedMesh.material.color.r).toBeGreaterThan(0.22);
    expect(clonedMesh.material.color.r).toBeGreaterThan(clonedMesh.material.color.b);
    expect(clonedMesh.material.color.r).toBeLessThanOrEqual(ARIA_WARM_UNLIT_LIFT.maxChannel);
    expect(clonedMesh.frustumCulled).toBe(false);
    expect(clonedMesh.castShadow).toBe(false);

    const playback = createAriaRigPlayback({
        root: cloned,
        clips: [makeClip("RestSit")],
        animate: true,
    });

    let geometryDisposed = false;
    let materialDisposed = false;
    let mapDisposed = false;
    let skeletonDisposed = false;
    clonedMesh.geometry.dispose = () => {
        geometryDisposed = true;
    };
    clonedMesh.material.map.dispose = () => {
        mapDisposed = true;
    };
    clonedMesh.material.dispose = () => {
        materialDisposed = true;
    };
    clonedMesh.skeleton.dispose = () => {
        skeletonDisposed = true;
    };

    disposeAriaPlaybackAndRuntime(playback, cloned);
    expect(geometryDisposed).toBe(true);
    expect(materialDisposed).toBe(true);
    expect(mapDisposed).toBe(true);
    expect(skeletonDisposed).toBe(true);

    const companionSource = readFileSync(resolve("src/sanctuary/AriaCabinCompanion.tsx"), "utf8");
    expect(companionSource).toContain("cloneAriaForRuntime");
    expect(companionSource).toContain("createAriaRigPlayback");
    expect(companionSource).toContain("disposeAriaPlaybackAndRuntime");
    expect(companionSource).toContain("useFrame");

    const rigSource = readFileSync(resolve("src/sanctuary/ariaCabinRig.ts"), "utf8");
    expect(rigSource).toContain("SkeletonUtils");
    expect(rigSource).toContain("AnimationMixer");

    geometry.dispose();
    material.map.dispose();
    material.dispose();
    mesh.skeleton.dispose();
    disposeAriaRuntime(root);
});

test("Aria preview does not change rewards, Gizmo, Warm Hearth Ember, fire FX, feature flags, or Pip", () => {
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
    expect(GIZMO_CABIN_PLACEMENT.position).toEqual([0.42, 0.05, 0.28]);
    expect(WARM_HEARTH_EMBER_PLACEMENT.scale).toBe(1);

    const previewSources = [
        "src/sanctuary/ariaCabinRig.ts",
        "src/sanctuary/AriaCabinCompanion.tsx",
        "src/sanctuary/ariaMaterials.ts",
        "src/sanctuary/privateAriaCabinModule.ts",
        "src/sanctuary/privateLocalAssetOverlay.ts",
        "src/sanctuary/LivingSanctuary3DCanvas.tsx",
        "src/sanctuary/LivingSanctuaryCanvas.tsx",
        "src/sanctuary/GizmoCabinPet.tsx",
        "src/sanctuary/WarmHearthEmberKeepsake.tsx",
        "src/sanctuary/CabinFireplaceFx.tsx",
    ]
        .map((path) => readFileSync(resolve(path), "utf8"))
        .join("\n");
    expect(previewSources).not.toMatch(/redeemBoutiqueItem|grantSparks|KEEPSAKE_CATALOG/);
    expect(previewSources).not.toMatch(/pip\.glb|activatePip|PIP_ENABLED\s*=\s*true/);
    expect(previewSources).toContain("GizmoCabinPet");
    expect(previewSources).toContain("WarmHearthEmberKeepsake");
    expect(previewSources).toContain("CabinFireplaceFx");
});
