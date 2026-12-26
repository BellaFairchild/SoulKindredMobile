import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";
import {
    BUNDLED_SPATIAL_SANCTUARY_GLB_REFS,
    COMPANION_CABIN_MANIFEST,
    COZY_CABIN_GLB_REF,
    REFLECTION_LAKE_MANIFEST,
    RESTING_ROOM_MANIFEST,
    SANCTUARY_ASSET_BUDGET,
    SANCTUARY_MANIFESTS,
    SERENITY_GARDEN_MANIFEST,
    WORRY_FIRE_GLB_REF,
    WORRY_FIRE_MANIFEST,
    checkAssetBudget,
    validateSceneManifest,
} from "../src/sanctuary/sceneManifest";
import {
    FOCUS_HEARTH_CAMERA_RIG,
    FOCUS_HEARTH_COMPANION_ANCHOR,
    FOCUS_HEARTH_STILL_ORDER,
    FOCUS_HEARTH_STILLS,
    pickFocusHearthStill,
    resolveSanctuaryCameraRig,
} from "../src/sanctuary/focusHearthAssets";
import {
    WORRY_FIRE_STILL_ORDER,
    WORRY_FIRE_STILLS,
    pickWorryFireStill,
    resolveWorryFireFallbackStill,
} from "../src/sanctuary/worryFireAssets";
import {
    WORRY_FIRE_EMBER_COUNT,
    WORRY_FIRE_EMBER_DRAW_CALLS,
    WORRY_FIRE_EMBER_FADE_Y,
    WORRY_FIRE_EMBER_SPAWN,
    WORRY_FIRE_FLAME_PIVOT_NAME,
    applyWorryFireFlameFlicker,
    createWorryFireEmberSystem,
    resolveWorryFireFlameFlicker,
    shouldAnimateWorryFireCampfire,
} from "../src/sanctuary/worryFireCampfireMotion";
import {
    CABIN_EMBER_COUNT,
    CABIN_EMBER_DRAW_CALLS,
    CABIN_EMBER_FADE_Y,
    CABIN_EMBER_SPAWN,
    CABIN_FIREPLACE_NODE,
    CABIN_FLAME_NODE,
    CABIN_FLAME_PIVOT,
    CABIN_FLAME_PIVOT_NAME,
    CABIN_HEARTH_GLOW_MAX_OPACITY,
    CABIN_HEARTH_GLOW_NAME,
    CABIN_HEARTH_GLOW_RADIUS,
    CABIN_HEARTH_GLOW_REST_OPACITY,
    applyCabinFlameFlicker,
    createCabinEmberSystem,
    createCabinHearthGlow,
    resolveCabinFlameFlicker,
    resolveCabinHearthGlowOpacity,
    sceneHasVisibleLivingFire,
    shouldAnimateCabinFireplace,
} from "../src/sanctuary/cabinFireplaceMotion";
import {
    clampCameraSwayDegrees,
    decideSanctuaryRenderer,
    manifestHasBundledGlb,
    resolveBoutiqueMarkerRadius,
    resolveSanctuaryFrameRate,
} from "../src/sanctuary/sanctuaryRenderer";
import { convertSanctuaryMaterialsToUnlit } from "../src/sanctuary/sanctuaryMaterials";
import * as THREE from "three";

const BUNDLED_SPATIAL_MANIFESTS = [
    COMPANION_CABIN_MANIFEST,
    WORRY_FIRE_MANIFEST,
];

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

function countGlbTriangles(gltf) {
    const accessors = gltf.accessors ?? [];
    let triangles = 0;
    let drawCalls = 0;
    for (const mesh of gltf.meshes ?? []) {
        for (const prim of mesh.primitives ?? []) {
            drawCalls += 1;
            const mode = prim.mode ?? 4;
            const count =
                prim.indices != null
                    ? accessors[prim.indices].count
                    : accessors[prim.attributes.POSITION].count;
            if (mode === 4) triangles += Math.floor(count / 3);
            else if (mode === 5 || mode === 6) triangles += Math.max(0, count - 2);
        }
    }
    return { triangles, drawCalls };
}

test("Companion Cabin SceneManifest carries typed spatial-3d fields and the approved PhoneCam framing", () => {
    expect(validateSceneManifest(COMPANION_CABIN_MANIFEST)).toEqual({ ok: true });
    expect(COMPANION_CABIN_MANIFEST.rendererType).toBe("spatial-3d");
    expect(COMPANION_CABIN_MANIFEST.hasStaticFallback).toBe(true);
    expect(COMPANION_CABIN_MANIFEST.staticFallbackPoster).toBe("assets/images/cabin_final.png");
    expect(COMPANION_CABIN_MANIFEST.glbAssetRef).toBe(COZY_CABIN_GLB_REF);
    expect(COZY_CABIN_GLB_REF).toBe("assets/models/sanctuaries/cozy_cabin_baked_jpeg_v3.glb");
    expect(COMPANION_CABIN_MANIFEST.cameraRig?.position).toEqual([-1.5, 1.55, 2.3]);
    expect(COMPANION_CABIN_MANIFEST.cameraRig?.quaternion).toEqual([-0.06, -0.1819, -0.0111, 0.9814]);
    expect(COMPANION_CABIN_MANIFEST.cameraRig?.fov).toBe(68);
    expect(COMPANION_CABIN_MANIFEST.cameraRig?.aspect).toBe(0.5625);
    expect(COMPANION_CABIN_MANIFEST.worldAnchors?.companion).toEqual(FOCUS_HEARTH_COMPANION_ANCHOR);
    expect(COMPANION_CABIN_MANIFEST.worldAnchors?.boutiqueProps.tea_kettle_clay).toEqual([-1.35, 0.52, 0.45]);
    expect(COMPANION_CABIN_MANIFEST.worldAnchors?.boutiqueProps.knit_throw_sage).toEqual([0.72, 0.72, -1.4]);
    expect(COMPANION_CABIN_MANIFEST.worldAnchors?.boutiqueProps.stargazer_scarf).toEqual([0.05, 0.62, -1.35]);
    expect(COMPANION_CABIN_MANIFEST.assetBudget).toEqual(SANCTUARY_ASSET_BUDGET);
    expect(COMPANION_CABIN_MANIFEST.bundledAssetStats).toEqual({
        fileSizeMb: 2.39,
        triangles: 18_065,
        drawCalls: 10,
    });
    expect(checkAssetBudget(COMPANION_CABIN_MANIFEST.bundledAssetStats)).toEqual({ ok: true });
    expect(manifestHasBundledGlb(COMPANION_CABIN_MANIFEST)).toBe(true);
});

test("Worry Fire ships the verified campfire model and camera rig", () => {
    expect(WORRY_FIRE_MANIFEST.rendererType).toBe("spatial-3d");
    expect(WORRY_FIRE_MANIFEST.glbAssetRef).toBe(WORRY_FIRE_GLB_REF);
    expect(WORRY_FIRE_MANIFEST.cameraRig?.position).toEqual([0.05, 0.4, 1.4]);
    expect(WORRY_FIRE_MANIFEST.cameraRig?.quaternion).toEqual([-0.0792, -0.0, -0.0, 0.9969]);
    expect(WORRY_FIRE_MANIFEST.cameraRig?.target).toEqual([0.05, 0.24, 0.4]);
    expect(WORRY_FIRE_MANIFEST.cameraRig?.fov).toBe(62);
    expect(WORRY_FIRE_MANIFEST.cameraRig?.aspect).toBe(0.5625);
    expect(WORRY_FIRE_MANIFEST.worldAnchors?.companion).toEqual([-0.15, 0.18, 0.62]);
    expect(WORRY_FIRE_MANIFEST.worldAnchors?.ritualHotspots.campfire).toEqual([0.06, 0.21, 0.41]);
    expect(WORRY_FIRE_MANIFEST.worldAnchors?.ritualHotspots["fallen-log"]).toEqual([-0.15, 0.25, 0.45]);
    expect(WORRY_FIRE_MANIFEST.bundledAssetStats).toEqual({
        fileSizeMb: 1.52,
        triangles: 22_061,
        drawCalls: 7,
    });


});

test("mismatched legacy models are excluded from the live sanctuary registry", () => {
    const previews = [[REFLECTION_LAKE_MANIFEST, "reflection-lake"], [RESTING_ROOM_MANIFEST, "moonflower-nook"]];
    for (const [manifest, artworkId] of previews) {
        expect(validateSceneManifest(manifest)).toEqual({ ok: true });
        expect(manifest.rendererType).toBe("living-2.5d");
        expect(manifest.previewArtworkId).toBe(artworkId);
        expect(manifest.glbAssetRef).toBeUndefined();
        expect(manifest.cameraRig).toBeUndefined();
        expect(manifest.worldAnchors).toBeUndefined();
        expect(manifestHasBundledGlb(manifest)).toBe(false);
        expect(statSync(resolve(manifest.staticFallbackPoster)).size).toBeGreaterThan(0);
        expect(validateSceneManifest({ ...manifest, glbAssetRef: "wrong.glb" }).ok).toBe(false);
    }
    const registry = readFileSync(resolve("src/sanctuary/glbAssets.ts"), "utf8");
    expect(registry).not.toMatch(/reflection_lake_logcabin_jpeg|resting_room_porch_jpeg/);
});

test("correct bundled 3D sanctuaries stay inside the mobile GLB budget and keep a 2D fallback", () => {
    expect(BUNDLED_SPATIAL_SANCTUARY_GLB_REFS).toHaveLength(2);

    for (const manifest of BUNDLED_SPATIAL_MANIFESTS) {
        expect(validateSceneManifest(manifest)).toEqual({ ok: true });
        expect(manifest.rendererType).toBe("spatial-3d");
        expect(manifest.hasStaticFallback).toBe(true);
        expect(manifest.staticFallbackPoster).toBeTruthy();
        expect(manifest.cameraRig?.position).toHaveLength(3);
        expect(manifest.worldAnchors?.companion).toHaveLength(3);
        expect(manifest.assetBudget).toEqual(SANCTUARY_ASSET_BUDGET);
        expect(manifestHasBundledGlb(manifest)).toBe(true);
        expect(checkAssetBudget(manifest.bundledAssetStats)).toEqual({ ok: true });

        const glbPath = resolve(process.cwd(), manifest.glbAssetRef);
        const bytes = statSync(glbPath).size;
        const fileSizeMb = Number((bytes / 1_000_000).toFixed(2));
        expect(bytes).toBeLessThanOrEqual(8 * 1024 * 1024);
        expect(fileSizeMb).toBeLessThanOrEqual(SANCTUARY_ASSET_BUDGET.maxFileSizeMb);

        const measured = countGlbTriangles(readGlbJson(glbPath));
        expect(measured.triangles).toBe(manifest.bundledAssetStats.triangles);
        expect(measured.drawCalls).toBe(manifest.bundledAssetStats.drawCalls);
        expect(measured.triangles).toBeLessThanOrEqual(SANCTUARY_ASSET_BUDGET.maxTriangles);
        expect(measured.drawCalls).toBeLessThanOrEqual(SANCTUARY_ASSET_BUDGET.maxDrawCalls);
    }
});

test("Serenity Garden stays on the 2D fallback until its GLB lands", () => {
    expect(validateSceneManifest(SERENITY_GARDEN_MANIFEST)).toEqual({ ok: true });
    expect(SERENITY_GARDEN_MANIFEST.rendererType).toBe("living-2.5d");
    expect(SERENITY_GARDEN_MANIFEST.hasStaticFallback).toBe(true);
    expect(SERENITY_GARDEN_MANIFEST.staticFallbackPoster).toBeTruthy();
    expect(SERENITY_GARDEN_MANIFEST.glbAssetRef).toBeUndefined();
    expect(manifestHasBundledGlb(SERENITY_GARDEN_MANIFEST)).toBe(false);
    expect(SERENITY_GARDEN_MANIFEST.cameraRig?.position).toHaveLength(3);
    expect(SERENITY_GARDEN_MANIFEST.worldAnchors?.companion).toHaveLength(3);
    expect(SERENITY_GARDEN_MANIFEST.assetBudget).toEqual(SANCTUARY_ASSET_BUDGET);

    for (const manifest of Object.values(SANCTUARY_MANIFESTS)) {
        expect(validateSceneManifest(manifest)).toEqual({ ok: true });
        expect(manifest.hasStaticFallback).toBe(true);
        expect(manifest.staticFallbackPoster).toBeTruthy();
    }
});

test("asset budget checks reject oversized sanctuary stats and unsafe spatial manifests", () => {
    expect(
        checkAssetBudget({ fileSizeMb: 8.1, triangles: 1000, drawCalls: 4 }).ok
    ).toBe(false);
    expect(
        checkAssetBudget({ fileSizeMb: 2.39, triangles: 50_001, drawCalls: 10 }).ok
    ).toBe(false);
    expect(
        checkAssetBudget({ fileSizeMb: 2.39, triangles: 18_065, drawCalls: 61 }).ok
    ).toBe(false);

    expect(
        validateSceneManifest({
            ...COMPANION_CABIN_MANIFEST,
            cameraRig: undefined,
        }).ok
    ).toBe(false);

    expect(
        validateSceneManifest({
            ...COMPANION_CABIN_MANIFEST,
            bundledAssetStats: { fileSizeMb: 12, triangles: 18_065, drawCalls: 10 },
        }).ok
    ).toBe(false);
});

test("3D-to-2D fallback decision covers web, reduced motion, WebGL loss, and missing GLBs", () => {
    const nativeSpatial = {
        rendererType: "spatial-3d",
        platform: "android",
        reducedMotion: false,
        lowPowerMode: false,
        webglFailed: false,
        hasGlb: true,
    };

    for (const manifest of BUNDLED_SPATIAL_MANIFESTS) {
        expect(
            decideSanctuaryRenderer({
                ...nativeSpatial,
                rendererType: manifest.rendererType,
                hasGlb: manifestHasBundledGlb(manifest),
            })
        ).toEqual({
            useSpatial3D: true,
            reason: "spatial-3d",
        });
    }

    expect(decideSanctuaryRenderer(nativeSpatial)).toEqual({
        useSpatial3D: true,
        reason: "spatial-3d",
    });
    expect(decideSanctuaryRenderer({ ...nativeSpatial, platform: "web" })).toEqual({
        useSpatial3D: false,
        reason: "web",
    });
    expect(decideSanctuaryRenderer({ ...nativeSpatial, reducedMotion: true })).toEqual({
        useSpatial3D: false,
        reason: "reduced-motion",
    });
    expect(decideSanctuaryRenderer({ ...nativeSpatial, webglFailed: true })).toEqual({
        useSpatial3D: false,
        reason: "webgl-error",
    });
    expect(
        decideSanctuaryRenderer({
            ...nativeSpatial,
            rendererType: SERENITY_GARDEN_MANIFEST.rendererType,
            hasGlb: manifestHasBundledGlb(SERENITY_GARDEN_MANIFEST),
        })
    ).toEqual({
        useSpatial3D: false,
        reason: "living-2.5d",
    });
    expect(decideSanctuaryRenderer({ ...nativeSpatial, hasGlb: false })).toEqual({
        useSpatial3D: false,
        reason: "no-glb",
    });
    expect(decideSanctuaryRenderer({ ...nativeSpatial, lowTierDevice: true })).toEqual({
        useSpatial3D: false,
        reason: "low-tier",
    });
});

test("baked Journey materials convert to unlit maps so lake water and emissive bakes stay visible", () => {
    const lakeWater = new THREE.MeshStandardMaterial({
        map: new THREE.Texture(),
        metalness: 1,
        roughness: 1,
    });
    const bakedPorch = new THREE.MeshStandardMaterial({
        emissiveMap: new THREE.Texture(),
        emissive: new THREE.Color(1, 1, 1),
        metalness: 1,
    });
    const dimRoofMap = new THREE.Texture();
    const dimRoof = new THREE.MeshStandardMaterial({
        color: new THREE.Color(0, 0, 0),
        emissiveMap: dimRoofMap,
        emissive: new THREE.Color(0.35, 0.35, 0.35),
        metalness: 1,
    });
    const fireAlpha = new THREE.Texture();
    const fireBake = new THREE.Texture();
    const fireCard = new THREE.MeshStandardMaterial({
        map: fireAlpha,
        emissiveMap: fireBake,
        emissive: new THREE.Color(1, 1, 1),
        emissiveIntensity: 2.5,
        transparent: true,
    });
    const cabinUnlit = new THREE.MeshBasicMaterial({ map: new THREE.Texture() });
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lakeWater));
    root.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bakedPorch));
    root.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), dimRoof));
    root.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fireCard));
    root.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cabinUnlit));

    convertSanctuaryMaterialsToUnlit(root);

    const converted = [];
    root.traverse((obj) => {
        if (obj.isMesh) converted.push(obj.material);
    });
    expect(converted).toHaveLength(5);
    for (const material of converted) {
        expect(material.isMeshBasicMaterial).toBe(true);
        expect(material.toneMapped).toBe(false);
        expect(material.map).toBeTruthy();
    }
    expect(converted[2].map).toBe(dimRoofMap);
    expect(converted[2].color.r).toBeCloseTo(0.35);
    expect(converted[3].map).toBe(fireAlpha);
    expect(converted[3].color.r).toBeCloseTo(1);
});

test("Quiet Together battery-saver stays in 3D at 30 fps instead of dropping to 2D", () => {
    const quietTogetherBatterySaver = {
        rendererType: "spatial-3d",
        platform: "android",
        reducedMotion: false,
        lowPowerMode: true,
        webglFailed: false,
        hasGlb: true,
        quietTogether: true,
    };

    expect(decideSanctuaryRenderer(quietTogetherBatterySaver)).toEqual({
        useSpatial3D: true,
        reason: "spatial-3d",
    });
    expect(decideSanctuaryRenderer({ ...quietTogetherBatterySaver, quietTogether: false })).toEqual({
        useSpatial3D: true,
        reason: "spatial-3d",
    });
    expect(
        resolveSanctuaryFrameRate({ quietTogether: true, batterySaver: true })
    ).toBe(30);
    expect(resolveSanctuaryFrameRate({ quietTogether: true })).toBe(30);
    expect(resolveSanctuaryFrameRate({ batterySaver: true })).toBe(30);
});

test("native sanctuary leaves fixed Expo GL drawing-buffer sizing to Fiber", () => {
    const source = readFileSync(resolve("src/sanctuary/LivingSanctuary3DCanvas.tsx"), "utf8");
    expect(source).toContain('from "@react-three/fiber/native"');
    // Never apply a web-style DPR override to the fixed native buffer.
    expect(source).not.toMatch(/\b(?:setPixelRatio|setDpr)\s*\(|\bdpr\s*=/);
});

test("camera sway and Quiet Together frame-rate caps stay inside mobile limits", () => {
    expect(clampCameraSwayDegrees(4)).toBe(2);
    expect(clampCameraSwayDegrees(1.5)).toBe(1.5);
    expect(resolveSanctuaryFrameRate({ quietTogether: true })).toBe(30);
    expect(resolveSanctuaryFrameRate({ batterySaver: true })).toBe(30);
    expect(resolveSanctuaryFrameRate({})).toBe(60);
    expect(
        resolveBoutiqueMarkerRadius(
            COMPANION_CABIN_MANIFEST.cameraRig.position,
            COMPANION_CABIN_MANIFEST.worldAnchors.companion
        )
    ).toBeLessThanOrEqual(0.07);

});

test("cozy-cabin resolves the Focus Hearth camera during Quiet Together and exposes all four stills", () => {
    expect(COMPANION_CABIN_MANIFEST.focusHearthCameraRig).toEqual(FOCUS_HEARTH_CAMERA_RIG);
    expect(resolveSanctuaryCameraRig(COMPANION_CABIN_MANIFEST, false)).toEqual(
        COMPANION_CABIN_MANIFEST.cameraRig
    );
    expect(resolveSanctuaryCameraRig(COMPANION_CABIN_MANIFEST, true)).toEqual({
        position: [-1.65, 1.5, 2.15],
        quaternion: [-0.0518, -0.139, -0.0073, 0.9889],
        target: [-0.8276, 1.1864, -0.718],
        fov: 68,
        aspect: 0.5625,
        near: 0.05,
        far: 60,
        swayDegreesMax: 1.5,
        orbitBounds: COMPANION_CABIN_MANIFEST.cameraRig.orbitBounds,
    });
    expect(resolveSanctuaryCameraRig(REFLECTION_LAKE_MANIFEST, true)).toBeUndefined();

    expect(FOCUS_HEARTH_STILL_ORDER).toEqual(["dawn", "day", "dusk", "night"]);
    expect(Object.keys(FOCUS_HEARTH_STILLS)).toEqual(["dawn", "day", "dusk", "night"]);
    expect(FOCUS_HEARTH_STILLS.dawn.assetRef).toBe(
        "assets/images/sanctuaries/focus-hearth/focus_hearth_dawn.jpg"
    );
    expect(FOCUS_HEARTH_STILLS.day.assetRef).toBe(
        "assets/images/sanctuaries/focus-hearth/focus_hearth_day.jpg"
    );
    expect(FOCUS_HEARTH_STILLS.dusk.assetRef).toBe(
        "assets/images/sanctuaries/focus-hearth/focus_hearth_dusk.jpg"
    );
    expect(FOCUS_HEARTH_STILLS.night.assetRef).toBe(
        "assets/images/sanctuaries/focus-hearth/focus_hearth_night.jpg"
    );
    expect(pickFocusHearthStill("dawn").timeOfDay).toBe("dawn");
    expect(pickFocusHearthStill("day").assetRef).toBe(
        "assets/images/sanctuaries/focus-hearth/focus_hearth_day.jpg"
    );
    expect(pickFocusHearthStill("dusk")).toMatchObject({
        timeOfDay: "dusk",
        assetRef: "assets/images/sanctuaries/focus-hearth/focus_hearth_dusk.jpg",
    });
    expect(pickFocusHearthStill("night")).toMatchObject({
        timeOfDay: "night",
        assetRef: "assets/images/sanctuaries/focus-hearth/focus_hearth_night.jpg",
    });
    expect(pickFocusHearthStill(6).timeOfDay).toBe("dawn");
    expect(pickFocusHearthStill(12).timeOfDay).toBe("day");
    expect(pickFocusHearthStill(18).timeOfDay).toBe("dusk");
    expect(pickFocusHearthStill(22).timeOfDay).toBe("night");
});


test("Home and World Map pass the exact chosen journey instead of a generic default or unrelated screen", () => {
    for (const path of ["app/(drawer)/(tabs)/index.tsx", "app/(drawer)/scenes.tsx"]) {
        const source = readFileSync(resolve(path), "utf8");
        expect(source).toContain("pathname: '/(drawer)/journeys', params: { destination: 'reflection_lake' }");
        expect(source).toContain("pathname: '/(drawer)/journeys', params: { destination: 'worry_fire' }");
    }
    const hub = readFileSync(resolve("src/components/journeys/JourneysHubScreen.tsx"), "utf8");
    expect(hub).toContain('JOURNEY_DESTINATION_IDS.find((id) => id === requestedDestination)');
    expect(hub).toContain('router.setParams({ destination: id })');
});


test("sanctuary and world map stay free of Passport and Boutique panels; collection remains in Soul Vault", () => {
    for (const path of ["src/components/journeys/JourneysHubScreen.tsx", "app/(drawer)/scenes.tsx"]) {
        const source = readFileSync(resolve(path), "utf8");
        expect(source).not.toMatch(/JOURNEY PASSPORT|KINDRED BOUTIQUE|Upcoming Boutique Teaser/i);
        expect(source).not.toMatch(/redeemBoutiqueItem|toggleEquipItem/);
    }
    const vault = readFileSync(resolve("app/(drawer)/vault.tsx"), "utf8");
    expect(vault).toContain("Journey Passport");
    expect(vault).toContain("Kindred Boutique");
    expect(vault).toContain("!hub.suppressBoutiquePrompts");
    expect(vault).toContain("key={userId}");
});

function readJpegSize(bytes) {
    let offset = 2;
    while (offset + 9 < bytes.length) {
        if (bytes[offset] !== 0xff) break;
        const marker = bytes[offset + 1];
        const length = bytes.readUInt16BE(offset + 2);
        if (marker >= 0xc0 && marker <= 0xc3) {
            return {
                height: bytes.readUInt16BE(offset + 5),
                width: bytes.readUInt16BE(offset + 7),
            };
        }
        offset += 2 + length;
    }
    throw new Error("JPEG size marker not found");
}

test("Worry Fire stills cover dawn, day, dusk, and night 2D fallbacks", () => {
    expect(WORRY_FIRE_STILL_ORDER).toEqual(["dawn", "day", "dusk", "night"]);
    expect(Object.keys(WORRY_FIRE_STILLS)).toEqual(["dawn", "day", "dusk", "night"]);
    expect(WORRY_FIRE_STILLS.dawn.assetRef).toBe(
        "assets/images/sanctuaries/worry-fire/worry_fire_dawn.jpg"
    );
    expect(WORRY_FIRE_STILLS.day.assetRef).toBe(
        "assets/images/sanctuaries/worry-fire/worry_fire_day.jpg"
    );
    expect(WORRY_FIRE_STILLS.dusk.assetRef).toBe(
        "assets/images/sanctuaries/worry-fire/worry_fire_dusk.jpg"
    );
    expect(WORRY_FIRE_STILLS.night.assetRef).toBe(
        "assets/images/sanctuaries/worry-fire/worry_fire_night.jpg"
    );
    expect(pickWorryFireStill("dawn").timeOfDay).toBe("dawn");
    expect(pickWorryFireStill("day").assetRef).toBe(
        "assets/images/sanctuaries/worry-fire/worry_fire_day.jpg"
    );
    expect(pickWorryFireStill(6).timeOfDay).toBe("dawn");
    expect(pickWorryFireStill(12).timeOfDay).toBe("day");
    expect(pickWorryFireStill(18).timeOfDay).toBe("dusk");
    expect(pickWorryFireStill(22).timeOfDay).toBe("night");

    expect(resolveWorryFireFallbackStill("worry_fire", "dusk")).toMatchObject({
        timeOfDay: "dusk",
        assetRef: "assets/images/sanctuaries/worry-fire/worry_fire_dusk.jpg",
        width: 1080,
        height: 1920,
        format: "JPEG",
    });
    expect(resolveWorryFireFallbackStill("worry_fire", 7)?.timeOfDay).toBe("dawn");
    expect(resolveWorryFireFallbackStill("cabin_plate", "night")).toBeNull();
    expect(resolveWorryFireFallbackStill("reflection_lake", 22)).toBeNull();

    const stillModules = readFileSync(resolve("src/sanctuary/worryFireStillModules.ts"), "utf8");
    const canvas = readFileSync(resolve("src/sanctuary/LivingSanctuaryCanvas.tsx"), "utf8");
    const viewport = readFileSync(resolve("src/sanctuary/LivingSanctuaryViewport.tsx"), "utf8");
    expect(canvas).toContain("resolveWorryFireStillModule(timeOfDay)");
    expect(canvas).toContain('kind === "worry_fire"');
    expect(canvas).toContain("showingWorryFireStill");
    expect(canvas).toContain("!hideBackdrop && manifest.backdropKind === \"worry_fire\"");
    expect(canvas).toContain("{!artwork && !showingWorryFireStill && (");
    expect(canvas).toContain('resizeMode="contain"');
    expect(canvas).toContain("stagePortrait");
    expect(canvas).toContain("setClockHour(new Date().getHours())");
    expect(viewport).toContain("WORRY_FIRE_STILL_MODULES");

    for (const timeOfDay of WORRY_FIRE_STILL_ORDER) {
        const still = WORRY_FIRE_STILLS[timeOfDay];
        const bytes = readFileSync(resolve(still.assetRef));
        expect(bytes.subarray(0, 3).toString("hex")).toBe("ffd8ff");
        expect(readJpegSize(bytes)).toEqual({ width: 1080, height: 1920 });
        expect(stillModules).toContain(
            `require("../../assets/images/sanctuaries/worry-fire/worry_fire_${timeOfDay}.jpg")`
        );
        expect(statSync(resolve(still.assetRef)).size).toBeGreaterThan(200_000);
    }
});

test("Worry Fire campfire motion stays gentle and freezes in low power or reduced motion", () => {
    expect(shouldAnimateWorryFireCampfire({})).toBe(true);
    expect(shouldAnimateWorryFireCampfire({ lowPowerMode: true })).toBe(false);
    expect(shouldAnimateWorryFireCampfire({ reducedMotion: true })).toBe(false);
    expect(
        shouldAnimateWorryFireCampfire({ lowPowerMode: true, reducedMotion: true })
    ).toBe(false);

    expect(resolveWorryFireFlameFlicker(1.4, false)).toEqual({
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        swayX: 0,
        swayZ: 0,
    });
    const flicker = resolveWorryFireFlameFlicker(1.4, true);
    const laterFlicker = resolveWorryFireFlameFlicker(2.6, true);
    expect(Math.abs(flicker.scaleX - 1)).toBeLessThan(0.04);
    expect(Math.abs(flicker.scaleY - 1)).toBeLessThan(0.05);
    expect(Math.abs(flicker.scaleZ - 1)).toBeLessThan(0.04);
    expect(Math.abs(flicker.swayX)).toBeLessThan(0.03);
    expect(Math.abs(flicker.swayZ)).toBeLessThan(0.03);
    expect(flicker).not.toEqual(resolveWorryFireFlameFlicker(1.4, false));
    expect(laterFlicker).not.toEqual(flicker);

    const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.16), new THREE.MeshBasicMaterial());
    fire.name = "Fire";
    fire.position.set(0.01, 0.02, -0.01);
    const root = new THREE.Group();
    root.add(fire);
    root.updateMatrixWorld(true);
    const worldBefore = new THREE.Vector3();
    fire.getWorldPosition(worldBefore);
    applyWorryFireFlameFlicker(root, 0, false);
    const pivot = root.getObjectByName(WORRY_FIRE_FLAME_PIVOT_NAME);
    expect(pivot).toBeTruthy();
    expect(pivot.position.y).toBeCloseTo(0.15);
    expect(fire.parent).toBe(pivot);
    root.updateMatrixWorld(true);
    const worldAfter = new THREE.Vector3();
    fire.getWorldPosition(worldAfter);
    expect(worldAfter.x).toBeCloseTo(worldBefore.x);
    expect(worldAfter.y).toBeCloseTo(worldBefore.y);
    expect(worldAfter.z).toBeCloseTo(worldBefore.z);
    applyWorryFireFlameFlicker(root, 1.4, true);
    applyWorryFireFlameFlicker(root, 1.4, false);
    expect(pivot.scale.x).toBe(1);
    expect(pivot.scale.y).toBe(1);
    expect(pivot.rotation.z).toBe(0);

    expect(WORRY_FIRE_EMBER_COUNT).toBeGreaterThanOrEqual(14);
    expect(WORRY_FIRE_EMBER_COUNT).toBeLessThanOrEqual(18);
    expect(WORRY_FIRE_EMBER_DRAW_CALLS).toBe(1);

    const embers = createWorryFireEmberSystem();
    expect(embers.mesh.isInstancedMesh).toBe(true);
    expect(embers.mesh.count).toBe(WORRY_FIRE_EMBER_COUNT);
    const frozen = Float32Array.from(embers.positions);
    embers.update(2.5, 0.016, false);
    expect(Array.from(embers.positions)).toEqual(Array.from(frozen));

    embers.positions[1] = WORRY_FIRE_EMBER_SPAWN[1];
    embers.update(2.5, 0.016, true);
    expect(embers.positions[1]).toBeGreaterThan(WORRY_FIRE_EMBER_SPAWN[1]);

    embers.positions[1] = WORRY_FIRE_EMBER_FADE_Y - 0.001;
    embers.speeds[0] = 1;
    embers.update(3.1, 0.05, true);
    expect(embers.positions[1]).toBeLessThan(WORRY_FIRE_EMBER_FADE_Y);
    expect(embers.positions[1]).toBeGreaterThanOrEqual(WORRY_FIRE_EMBER_SPAWN[1]);

    const canvas3d = readFileSync(resolve("src/sanctuary/LivingSanctuary3DCanvas.tsx"), "utf8");
    expect(canvas3d).toContain("WorryFireCampfireFx");
    expect(canvas3d).toContain("animate={!reducedMotion}");
    expect(canvas3d).toContain("const calmMotion = reducedMotion || lowPowerMode");
    expect(canvas3d).toContain("reducedMotion={calmMotion}");

    embers.dispose();
    fire.geometry.dispose();
    fire.material.dispose();
});

test("living fire FX stay limited to Cabin and Worry Fire", () => {
    expect(sceneHasVisibleLivingFire("companion_cabin")).toBe(true);
    expect(sceneHasVisibleLivingFire("worry_fire")).toBe(true);
    expect(sceneHasVisibleLivingFire("reflection_lake")).toBe(false);
    expect(sceneHasVisibleLivingFire("resting_room")).toBe(false);
    expect(sceneHasVisibleLivingFire("serenity_garden")).toBe(false);

    const canvas3d = readFileSync(resolve("src/sanctuary/LivingSanctuary3DCanvas.tsx"), "utf8");
    expect(canvas3d).toContain("sceneHasVisibleLivingFire(sceneId)");
    expect(canvas3d).toContain('sceneId === "companion_cabin"');
    expect(canvas3d).toContain("CabinFireplaceFx");
    expect(canvas3d).toContain('sceneId === "worry_fire"');
    expect(canvas3d).toContain("WorryFireCampfireFx");
    expect(canvas3d).not.toContain("pulseFlameMaterial");
    expect(canvas3d).not.toContain("reflection_lake");
    expect(canvas3d).not.toContain("resting_room");
    expect(canvas3d).not.toContain("serenity_garden");
});

test("Cabin fireplace motion stays gentle, keeps the mantel still, and freezes in low power or reduced motion", () => {
    expect(shouldAnimateCabinFireplace({})).toBe(true);
    expect(shouldAnimateCabinFireplace({ lowPowerMode: true })).toBe(false);
    expect(shouldAnimateCabinFireplace({ reducedMotion: true })).toBe(false);
    expect(
        shouldAnimateCabinFireplace({ lowPowerMode: true, reducedMotion: true })
    ).toBe(false);

    expect(resolveCabinFlameFlicker(1.4, false)).toEqual({
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        swayX: 0,
        swayZ: 0,
    });
    const flicker = resolveCabinFlameFlicker(1.4, true);
    const laterFlicker = resolveCabinFlameFlicker(2.6, true);
    expect(Math.abs(flicker.scaleX - 1)).toBeLessThan(0.04);
    expect(Math.abs(flicker.scaleY - 1)).toBeLessThan(0.05);
    expect(Math.abs(flicker.scaleZ - 1)).toBeLessThan(0.04);
    expect(Math.abs(flicker.swayX)).toBeLessThan(0.03);
    expect(Math.abs(flicker.swayZ)).toBeLessThan(0.03);
    expect(flicker).not.toEqual(resolveCabinFlameFlicker(1.4, false));
    expect(laterFlicker).not.toEqual(flicker);

    const flame = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.1), new THREE.MeshBasicMaterial());
    flame.name = CABIN_FLAME_NODE;
    flame.position.set(CABIN_FLAME_PIVOT[0], 0.75, CABIN_FLAME_PIVOT[2]);
    const fireplace = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 0.4), new THREE.MeshBasicMaterial());
    fireplace.name = CABIN_FIREPLACE_NODE;
    fireplace.position.set(-0.86, 1.4, -2.9);
    const root = new THREE.Group();
    root.add(flame);
    root.add(fireplace);
    root.updateMatrixWorld(true);

    const flameWorldBefore = new THREE.Vector3();
    flame.getWorldPosition(flameWorldBefore);
    const mantelScaleBefore = fireplace.scale.clone();
    const mantelRotationBefore = fireplace.rotation.clone();
    const mantelPositionBefore = fireplace.position.clone();

    applyCabinFlameFlicker(root, 0, false);
    const pivot = root.getObjectByName(CABIN_FLAME_PIVOT_NAME);
    expect(pivot).toBeTruthy();
    expect(pivot.position.x).toBeCloseTo(CABIN_FLAME_PIVOT[0]);
    expect(pivot.position.y).toBeCloseTo(CABIN_FLAME_PIVOT[1]);
    expect(pivot.position.z).toBeCloseTo(CABIN_FLAME_PIVOT[2]);
    expect(flame.parent).toBe(pivot);
    expect(fireplace.parent).toBe(root);
    root.updateMatrixWorld(true);
    const flameWorldAfter = new THREE.Vector3();
    flame.getWorldPosition(flameWorldAfter);
    expect(flameWorldAfter.x).toBeCloseTo(flameWorldBefore.x);
    expect(flameWorldAfter.y).toBeCloseTo(flameWorldBefore.y);
    expect(flameWorldAfter.z).toBeCloseTo(flameWorldBefore.z);

    applyCabinFlameFlicker(root, 1.4, true);
    expect(fireplace.scale.equals(mantelScaleBefore)).toBe(true);
    expect(fireplace.rotation.x).toBeCloseTo(mantelRotationBefore.x);
    expect(fireplace.rotation.y).toBeCloseTo(mantelRotationBefore.y);
    expect(fireplace.rotation.z).toBeCloseTo(mantelRotationBefore.z);
    expect(fireplace.position.equals(mantelPositionBefore)).toBe(true);
    applyCabinFlameFlicker(root, 1.4, false);
    expect(pivot.scale.x).toBe(1);
    expect(pivot.scale.y).toBe(1);
    expect(pivot.rotation.z).toBe(0);

    expect(CABIN_EMBER_COUNT).toBeGreaterThanOrEqual(14);
    expect(CABIN_EMBER_COUNT).toBeLessThanOrEqual(18);
    expect(CABIN_EMBER_DRAW_CALLS).toBe(1);

    const embers = createCabinEmberSystem();
    expect(embers.mesh.isInstancedMesh).toBe(true);
    expect(embers.mesh.count).toBe(CABIN_EMBER_COUNT);
    const frozen = Float32Array.from(embers.positions);
    embers.update(2.5, 0.016, false);
    expect(Array.from(embers.positions)).toEqual(Array.from(frozen));

    embers.positions[1] = CABIN_EMBER_SPAWN[1];
    embers.update(2.5, 0.016, true);
    expect(embers.positions[1]).toBeGreaterThan(CABIN_EMBER_SPAWN[1]);

    embers.positions[1] = CABIN_EMBER_FADE_Y - 0.001;
    embers.speeds[0] = 1;
    embers.update(3.1, 0.05, true);
    expect(embers.positions[1]).toBeLessThan(CABIN_EMBER_FADE_Y);
    expect(embers.positions[1]).toBeGreaterThanOrEqual(CABIN_EMBER_SPAWN[1]);

    const canvas3d = readFileSync(resolve("src/sanctuary/LivingSanctuary3DCanvas.tsx"), "utf8");
    expect(canvas3d).toContain("CabinFireplaceFx");
    expect(canvas3d).toContain("animate={!reducedMotion}");
    expect(canvas3d).toContain("const calmMotion = reducedMotion || lowPowerMode");
    expect(canvas3d).toContain("reducedMotion={calmMotion}");

    const cabinGlb = readGlbJson(resolve(COZY_CABIN_GLB_REF));
    const cabinNodeNames = (cabinGlb.nodes ?? []).map((node) => node.name);
    expect(cabinNodeNames).toContain(CABIN_FLAME_NODE);
    expect(cabinNodeNames).toContain(CABIN_FIREPLACE_NODE);

    embers.dispose();
    flame.geometry.dispose();
    flame.material.dispose();
    fireplace.geometry.dispose();
    fireplace.material.dispose();
});

test("Cabin 3D uses a localized hearth glow instead of the mantel-obscuring overlay circle", () => {
    expect(CABIN_HEARTH_GLOW_RADIUS).toBeLessThanOrEqual(0.18);
    expect(resolveCabinHearthGlowOpacity(0, false)).toBe(CABIN_HEARTH_GLOW_REST_OPACITY);
    const glowOpacity = resolveCabinHearthGlowOpacity(1.4, true);
    expect(glowOpacity).toBeGreaterThanOrEqual(0.12);
    expect(glowOpacity).toBeLessThanOrEqual(CABIN_HEARTH_GLOW_MAX_OPACITY);
    expect(CABIN_HEARTH_GLOW_MAX_OPACITY).toBeLessThan(0.28);

    const glow = createCabinHearthGlow();
    expect(glow.mesh.name).toBe(CABIN_HEARTH_GLOW_NAME);
    expect(glow.mesh.material.opacity).toBe(CABIN_HEARTH_GLOW_REST_OPACITY);
    glow.update(1.4, true);
    expect(glow.mesh.material.opacity).toBeGreaterThanOrEqual(0.12);
    expect(glow.mesh.material.opacity).toBeLessThanOrEqual(CABIN_HEARTH_GLOW_MAX_OPACITY);
    glow.update(1.4, false);
    expect(glow.mesh.material.opacity).toBe(CABIN_HEARTH_GLOW_REST_OPACITY);
    glow.dispose();

    const canvas2d = readFileSync(resolve("src/sanctuary/LivingSanctuaryCanvas.tsx"), "utf8");
    expect(canvas2d).toContain(
        "!hideBackdrop && !artwork && manifest.anchors.hearthGlow && !showingWorryFireStill"
    );
    expect(canvas2d).toContain("width: 112");
    expect(canvas2d).toContain("height: 112");

    const canvas3d = readFileSync(resolve("src/sanctuary/LivingSanctuary3DCanvas.tsx"), "utf8");
    expect(canvas3d).toContain("hideBackdrop");
    expect(canvas3d).toContain("CabinFireplaceFx");

    const cabinFx = readFileSync(resolve("src/sanctuary/CabinFireplaceFx.tsx"), "utf8");
    expect(cabinFx).toContain("createCabinHearthGlow");
    expect(cabinFx).toContain("glow.mesh");
});
