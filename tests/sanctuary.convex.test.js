import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";
import {
    BUNDLED_SPATIAL_SANCTUARY_GLB_REFS,
    COMPANION_CABIN_MANIFEST,
    COZY_CABIN_GLB_REF,
    REFLECTION_LAKE_GLB_REF,
    REFLECTION_LAKE_MANIFEST,
    RESTING_ROOM_GLB_REF,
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
    REFLECTION_LAKE_MANIFEST,
    RESTING_ROOM_MANIFEST,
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

test("Worry Fire, Reflection Lake, and Resting Room ship spatial-3d GLBs with verified camera rigs", () => {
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

    expect(REFLECTION_LAKE_MANIFEST.rendererType).toBe("spatial-3d");
    expect(REFLECTION_LAKE_MANIFEST.glbAssetRef).toBe(REFLECTION_LAKE_GLB_REF);
    expect(REFLECTION_LAKE_MANIFEST.cameraRig?.position).toEqual([-0.5614, 0.1367, 0.9091]);
    expect(REFLECTION_LAKE_MANIFEST.cameraRig?.quaternion).toEqual([0.0082, -0.341, 0.003, 0.94]);
    expect(REFLECTION_LAKE_MANIFEST.cameraRig?.target).toEqual([-0.0742, 0.15, 0.3259]);
    expect(REFLECTION_LAKE_MANIFEST.cameraRig?.fov).toBe(55);
    expect(REFLECTION_LAKE_MANIFEST.cameraRig?.aspect).toBe(0.5625);
    expect(REFLECTION_LAKE_MANIFEST.worldAnchors?.companion).toEqual([-0.088, 0.058, 0.457]);
    expect(REFLECTION_LAKE_MANIFEST.worldAnchors?.ritualHotspots.firepit).toEqual([-0.085, 0.08, 0.46]);
    expect(REFLECTION_LAKE_MANIFEST.worldAnchors?.ritualHotspots["deck-front-edge"]).toEqual([
        -0.22, 0.028, 0.72,
    ]);
    expect(REFLECTION_LAKE_MANIFEST.bundledAssetStats).toEqual({
        fileSizeMb: 2.54,
        triangles: 27_447,
        drawCalls: 11,
    });

    expect(RESTING_ROOM_MANIFEST.rendererType).toBe("spatial-3d");
    expect(RESTING_ROOM_MANIFEST.glbAssetRef).toBe(RESTING_ROOM_GLB_REF);
    expect(RESTING_ROOM_MANIFEST.cameraRig?.position).toEqual([-0.16, 0.09, 0.29]);
    expect(RESTING_ROOM_MANIFEST.cameraRig?.quaternion).toEqual([-0.0413, -0.3359, -0.0147, 0.9409]);
    expect(RESTING_ROOM_MANIFEST.cameraRig?.target).toEqual([0.2, 0.04, -0.15]);
    expect(RESTING_ROOM_MANIFEST.cameraRig?.fov).toBe(70);
    expect(RESTING_ROOM_MANIFEST.cameraRig?.aspect).toBe(0.5625);
    expect(RESTING_ROOM_MANIFEST.worldAnchors?.companion).toEqual([0.022, 0.035, 0.11]);
    expect(RESTING_ROOM_MANIFEST.worldAnchors?.ritualHotspots["fire-table"]).toEqual([
        -0.118, 0.035, 0.09,
    ]);
    expect(RESTING_ROOM_MANIFEST.worldAnchors?.ritualHotspots["porch-rail"]).toEqual([0.03, 0.04, -0.08]);
    expect(RESTING_ROOM_MANIFEST.bundledAssetStats).toEqual({
        fileSizeMb: 2.15,
        triangles: 8_906,
        drawCalls: 10,
    });
});

test("all four bundled 3D sanctuaries stay inside the mobile GLB budget and keep a 2D fallback", () => {
    expect(BUNDLED_SPATIAL_SANCTUARY_GLB_REFS).toHaveLength(4);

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
    expect(
        resolveBoutiqueMarkerRadius(
            RESTING_ROOM_MANIFEST.cameraRig.position,
            RESTING_ROOM_MANIFEST.worldAnchors.companion
        )
    ).toBeLessThan(0.02);
    expect(
        resolveBoutiqueMarkerRadius(
            REFLECTION_LAKE_MANIFEST.cameraRig.position,
            REFLECTION_LAKE_MANIFEST.worldAnchors.companion
        )
    ).toBeLessThan(0.03);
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
    expect(resolveSanctuaryCameraRig(REFLECTION_LAKE_MANIFEST, true)).toEqual(
        REFLECTION_LAKE_MANIFEST.cameraRig
    );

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
