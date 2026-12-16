import { expect, test } from "vitest";
import {
    COMPANION_CABIN_MANIFEST,
    MAX_COMPANION_RIG_MB,
    MAX_DRAW_CALLS,
    MAX_SANCTUARY_GLB_MB,
    MAX_VISIBLE_TRIANGLES,
    SANCTUARY_MANIFESTS,
    SCENE_MANIFEST_VERSION,
    validateSceneManifest,
} from "../src/sanctuary/sceneManifest";
import {
    describeFallbackReason,
    resolveSanctuaryRenderer,
} from "../src/sanctuary/rendererCapability";
import { ESTIMATED_CABIN_3D_METRICS } from "../src/sanctuary/scenes/CompanionCabin3D";

test("M11 SceneManifest v2 validates all 5 sanctuaries and enforces hard mobile 3D asset budgets", () => {
    expect(SCENE_MANIFEST_VERSION).toBe(2);
    expect(COMPANION_CABIN_MANIFEST.rendererType).toBe("spatial-3d");

    for (const manifest of Object.values(SANCTUARY_MANIFESTS)) {
        expect(validateSceneManifest(manifest)).toEqual({ ok: true });
        expect(manifest.hasStaticFallback).toBe(true);
        expect(manifest.fallbackPoster).toBeTruthy();
        expect(manifest.assetBudget.maxSanctuaryGlbMb).toBeLessThanOrEqual(MAX_SANCTUARY_GLB_MB);
        expect(manifest.assetBudget.maxCompanionRigMb).toBeLessThanOrEqual(MAX_COMPANION_RIG_MB);
        expect(manifest.assetBudget.maxVisibleTriangles).toBeLessThanOrEqual(MAX_VISIBLE_TRIANGLES);
        expect(manifest.assetBudget.maxDrawCalls).toBeLessThanOrEqual(MAX_DRAW_CALLS);
    }

    // Reject oversized GLB (> 8 MB)
    expect(
        validateSceneManifest({
            ...COMPANION_CABIN_MANIFEST,
            glbAssetRef: {
                uri: "https://cdn.example.invalid/huge.glb",
                version: 1,
                compression: "draco",
                sizeBytes: 9 * 1024 * 1024,
            },
        }).ok
    ).toBe(false);

    // Reject triangle budget > 50k
    expect(
        validateSceneManifest({
            ...COMPANION_CABIN_MANIFEST,
            assetBudget: {
                ...COMPANION_CABIN_MANIFEST.assetBudget,
                maxVisibleTriangles: 75_000,
            },
        }).ok
    ).toBe(false);

    // Reject draw calls > 60
    expect(
        validateSceneManifest({
            ...COMPANION_CABIN_MANIFEST,
            assetBudget: {
                ...COMPANION_CABIN_MANIFEST.assetBudget,
                maxDrawCalls: 80,
            },
        }).ok
    ).toBe(false);

    // Reject invalid camera FOV
    expect(
        validateSceneManifest({
            ...COMPANION_CABIN_MANIFEST,
            cameraRig: {
                ...COMPANION_CABIN_MANIFEST.cameraRig,
                fov: 120,
            },
        }).ok
    ).toBe(false);
});

test("M12 rendererCapability selects 60 FPS 3D, 30 FPS Quiet Together, and static 2D on every fallback trigger", () => {
    const baseSignals = {
        manifestRendererType: "spatial-3d",
        reducedMotion: false,
        lowPowerMode: false,
        quietTogether: false,
        webglSupported: true,
        webglContextLost: false,
        renderErrorOccurred: false,
        deviceMemoryGb: 6,
        userForced2D: false,
    };

    // Normal midrange device -> 60 FPS spatial-3d
    expect(resolveSanctuaryRenderer(baseSignals)).toEqual({
        activeRenderer: "spatial-3d",
        fallbackReason: "none",
        targetFps: 60,
        particleScale: 1,
        enableDynamicLights: true,
    });

    // Quiet Together -> 30 FPS battery-saver cap
    expect(resolveSanctuaryRenderer({ ...baseSignals, quietTogether: true })).toEqual({
        activeRenderer: "spatial-3d",
        fallbackReason: "none",
        targetFps: 30,
        particleScale: 0.5,
        enableDynamicLights: true,
    });

    // Mandatory fallback triggers
    expect(resolveSanctuaryRenderer({ ...baseSignals, reducedMotion: true })).toMatchObject({
        activeRenderer: "static-2d",
        fallbackReason: "reduced_motion",
        targetFps: 0,
    });
    expect(resolveSanctuaryRenderer({ ...baseSignals, lowPowerMode: true })).toMatchObject({
        activeRenderer: "static-2d",
        fallbackReason: "low_power_mode",
    });
    expect(resolveSanctuaryRenderer({ ...baseSignals, webglSupported: false })).toMatchObject({
        activeRenderer: "static-2d",
        fallbackReason: "webgl_unavailable",
    });
    expect(resolveSanctuaryRenderer({ ...baseSignals, webglContextLost: true })).toMatchObject({
        activeRenderer: "static-2d",
        fallbackReason: "webgl_context_lost",
    });
    expect(resolveSanctuaryRenderer({ ...baseSignals, renderErrorOccurred: true })).toMatchObject({
        activeRenderer: "static-2d",
        fallbackReason: "render_error",
    });
    expect(resolveSanctuaryRenderer({ ...baseSignals, deviceMemoryGb: 2 })).toMatchObject({
        activeRenderer: "static-2d",
        fallbackReason: "low_tier_device",
    });
    expect(resolveSanctuaryRenderer({ ...baseSignals, userForced2D: true })).toMatchObject({
        activeRenderer: "static-2d",
        fallbackReason: "user_preference",
    });
    expect(resolveSanctuaryRenderer({ ...baseSignals, manifestRendererType: "living-2.5d" })).toMatchObject({
        activeRenderer: "static-2d",
        fallbackReason: "manifest_2d",
    });

    expect(describeFallbackReason("webgl_context_lost")).toContain("2D");
});

test("M14 procedural Companion Cabin 3D stays well within mobile triangle, draw-call, and GLB budgets", () => {
    expect(ESTIMATED_CABIN_3D_METRICS.triangles).toBeLessThanOrEqual(MAX_VISIBLE_TRIANGLES);
    expect(ESTIMATED_CABIN_3D_METRICS.drawCalls).toBeLessThanOrEqual(MAX_DRAW_CALLS);
    expect(ESTIMATED_CABIN_3D_METRICS.glbSizeBytes).toBeLessThanOrEqual(
        MAX_SANCTUARY_GLB_MB * 1024 * 1024
    );
});
