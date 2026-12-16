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
import { clampCompanionVisualState } from "../src/sanctuary/scenes/CompanionFigure3D";
import { ESTIMATED_JOURNEY_3D_METRICS } from "../src/sanctuary/scenes/JourneySanctuaries3D";
import {
    AMBIENT_STEM_LABELS,
    isAmbientStemPlayable,
    normalizeAmbientStemId,
} from "../src/sanctuary/ambientAudioCatalog";

test("M11 & M18 SceneManifest v2 validates all 5 spatial-3d sanctuaries and enforces hard mobile 3D asset budgets", () => {
    expect(SCENE_MANIFEST_VERSION).toBe(2);

    for (const manifest of Object.values(SANCTUARY_MANIFESTS)) {
        expect(manifest.rendererType).toBe("spatial-3d");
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

test("M14, M16, M18 & M19 companion state clamping, all 5 3D scene budgets, and ambient audio stems hold", () => {
    // Disallowed state safely clamps to "idle"
    expect(clampCompanionVisualState(COMPANION_CABIN_MANIFEST, "greet")).toBe("greet");
    expect(clampCompanionVisualState(COMPANION_CABIN_MANIFEST, "toss_pebble")).toBe("idle");

    // Cabin + all 4 Journey 3D scenes stay far inside triangle/draw-call/GLB budgets
    const allMetrics = [ESTIMATED_CABIN_3D_METRICS, ...Object.values(ESTIMATED_JOURNEY_3D_METRICS)];
    for (const metrics of allMetrics) {
        expect(metrics.triangles).toBeLessThanOrEqual(MAX_VISIBLE_TRIANGLES);
        expect(metrics.drawCalls).toBeLessThanOrEqual(MAX_DRAW_CALLS);
        expect(metrics.glbSizeBytes).toBeLessThanOrEqual(MAX_SANCTUARY_GLB_MB * 1024 * 1024);
    }

    // Ambient audio stem normalization & silence handling
    expect(normalizeAmbientStemId("cabin_hearth")).toBe("cabin_hearth");
    expect(normalizeAmbientStemId("unknown_stem")).toBe("none");
    expect(AMBIENT_STEM_LABELS.beach_waves).toBe("Lake");
    expect(isAmbientStemPlayable("none")).toBe(false);
    expect(isAmbientStemPlayable("beach_waves")).toBe(true);
});
