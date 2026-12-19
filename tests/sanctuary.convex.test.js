import { expect, test } from "vitest";
import {
    COMPANION_CABIN_MANIFEST,
    REFLECTION_LAKE_MANIFEST,
    RESTING_ROOM_MANIFEST,
    SANCTUARY_ASSET_BUDGET,
    SANCTUARY_MANIFESTS,
    SERENITY_GARDEN_MANIFEST,
    WORRY_FIRE_MANIFEST,
    checkAssetBudget,
    validateSceneManifest,
} from "../src/sanctuary/sceneManifest";
import {
    clampCameraSwayDegrees,
    clampSanctuaryDpr,
    decideSanctuaryRenderer,
    resolveSanctuaryFrameRate,
} from "../src/sanctuary/sanctuaryRenderer";

test("Companion Cabin SceneManifest carries typed spatial-3d fields and the approved PhoneCam framing", () => {
    expect(validateSceneManifest(COMPANION_CABIN_MANIFEST)).toEqual({ ok: true });
    expect(COMPANION_CABIN_MANIFEST.rendererType).toBe("spatial-3d");
    expect(COMPANION_CABIN_MANIFEST.hasStaticFallback).toBe(true);
    expect(COMPANION_CABIN_MANIFEST.staticFallbackPoster).toBe("assets/images/cabin_final.png");
    expect(COMPANION_CABIN_MANIFEST.glbAssetRef).toBe(
        "assets/models/sanctuaries/cozy_cabin_baked_jpeg_v2.glb"
    );
    expect(COMPANION_CABIN_MANIFEST.cameraRig?.position).toEqual([-1.5, 1.55, 2.3]);
    expect(COMPANION_CABIN_MANIFEST.cameraRig?.quaternion).toEqual([-0.06, -0.1819, -0.0111, 0.9814]);
    expect(COMPANION_CABIN_MANIFEST.cameraRig?.fov).toBe(68);
    expect(COMPANION_CABIN_MANIFEST.cameraRig?.aspect).toBe(0.5625);
    expect(COMPANION_CABIN_MANIFEST.worldAnchors?.companion).toHaveLength(3);
    expect(COMPANION_CABIN_MANIFEST.assetBudget).toEqual(SANCTUARY_ASSET_BUDGET);
    expect(checkAssetBudget(COMPANION_CABIN_MANIFEST.bundledAssetStats)).toEqual({ ok: true });
});

test("Journey sanctuaries keep a static fallback and typed 3D metadata ready for Step 2 GLBs", () => {
    for (const manifest of [
        REFLECTION_LAKE_MANIFEST,
        WORRY_FIRE_MANIFEST,
        SERENITY_GARDEN_MANIFEST,
        RESTING_ROOM_MANIFEST,
    ]) {
        expect(validateSceneManifest(manifest)).toEqual({ ok: true });
        expect(manifest.hasStaticFallback).toBe(true);
        expect(manifest.staticFallbackPoster).toBeTruthy();
        expect(manifest.cameraRig?.position).toHaveLength(3);
        expect(manifest.worldAnchors?.companion).toHaveLength(3);
        expect(manifest.assetBudget).toEqual(SANCTUARY_ASSET_BUDGET);
        expect(manifest.glbAssetRef).toBeUndefined();
        expect(manifest.rendererType).toBe("living-2.5d");
    }

    for (const manifest of Object.values(SANCTUARY_MANIFESTS)) {
        expect(validateSceneManifest(manifest)).toEqual({ ok: true });
        expect(manifest.hasStaticFallback).toBe(true);
    }
});

test("asset budget checks reject oversized sanctuary stats and unsafe spatial manifests", () => {
    expect(
        checkAssetBudget({ fileSizeMb: 8.1, triangles: 1000, drawCalls: 4 }).ok
    ).toBe(false);
    expect(
        checkAssetBudget({ fileSizeMb: 1.97, triangles: 50_001, drawCalls: 9 }).ok
    ).toBe(false);
    expect(
        checkAssetBudget({ fileSizeMb: 1.97, triangles: 17_497, drawCalls: 61 }).ok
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
            bundledAssetStats: { fileSizeMb: 12, triangles: 17_497, drawCalls: 9 },
        }).ok
    ).toBe(false);
});

test("3D-to-2D fallback decision covers web, reduced motion, low power, WebGL loss, and missing GLBs", () => {
    const nativeCabin = {
        rendererType: "spatial-3d",
        platform: "android",
        reducedMotion: false,
        lowPowerMode: false,
        webglFailed: false,
        hasGlb: true,
    };

    expect(decideSanctuaryRenderer(nativeCabin)).toEqual({
        useSpatial3D: true,
        reason: "spatial-3d",
    });
    expect(decideSanctuaryRenderer({ ...nativeCabin, platform: "web" })).toEqual({
        useSpatial3D: false,
        reason: "web",
    });
    expect(decideSanctuaryRenderer({ ...nativeCabin, reducedMotion: true })).toEqual({
        useSpatial3D: false,
        reason: "reduced-motion",
    });
    expect(decideSanctuaryRenderer({ ...nativeCabin, lowPowerMode: true })).toEqual({
        useSpatial3D: false,
        reason: "low-power",
    });
    expect(decideSanctuaryRenderer({ ...nativeCabin, webglFailed: true })).toEqual({
        useSpatial3D: false,
        reason: "webgl-error",
    });
    expect(
        decideSanctuaryRenderer({
            ...nativeCabin,
            rendererType: "living-2.5d",
            hasGlb: false,
        })
    ).toEqual({
        useSpatial3D: false,
        reason: "living-2.5d",
    });
    expect(decideSanctuaryRenderer({ ...nativeCabin, hasGlb: false })).toEqual({
        useSpatial3D: false,
        reason: "no-glb",
    });
    expect(decideSanctuaryRenderer({ ...nativeCabin, lowTierDevice: true })).toEqual({
        useSpatial3D: false,
        reason: "low-tier",
    });
});

test("pixel ratio, camera sway, and Quiet Together frame-rate caps stay inside mobile limits", () => {
    expect(clampSanctuaryDpr(3)).toBe(1.5);
    expect(clampSanctuaryDpr(0.5)).toBe(1);
    expect(clampSanctuaryDpr(1.25)).toBe(1.25);
    expect(clampCameraSwayDegrees(4)).toBe(2);
    expect(clampCameraSwayDegrees(1.5)).toBe(1.5);
    expect(resolveSanctuaryFrameRate({ quietTogether: true })).toBe(30);
    expect(resolveSanctuaryFrameRate({ batterySaver: true })).toBe(30);
    expect(resolveSanctuaryFrameRate({})).toBe(60);
});
