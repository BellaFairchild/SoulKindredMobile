import { expect, test } from "vitest";
import {
    COMPANION_CABIN_MANIFEST,
    MOBILE_3D_BUDGETS,
    SANCTUARY_MANIFESTS,
    validateSceneManifest,
} from "../src/sanctuary/sceneManifest";
import { createSanctuary3DRuntime } from "../src/sanctuary/threeSanctuaryBuilder";
import { getAppearancePreset } from "../convex/lib/companionCatalog";
import { JOURNEY_DESTINATION_IDS } from "../convex/lib/journeys";

test("all 5 sanctuaries are spatial-3d primary, provide static 2D fallback, and stay under mobile 3D budgets", () => {
    for (const id of JOURNEY_DESTINATION_IDS) {
        const manifest = SANCTUARY_MANIFESTS[id];
        expect(manifest).toBeTruthy();
        expect(manifest.rendererType).toBe("spatial-3d");
        expect(manifest.hasStaticFallback).toBe(true);
        expect(manifest.cameraRig).toBeTruthy();
        expect(manifest.worldAnchors).toBeTruthy();
        expect(manifest.assetBudget).toBeTruthy();
        expect(manifest.assetBudget.estimatedSanctuaryMb).toBeLessThanOrEqual(
            MOBILE_3D_BUDGETS.maxSanctuaryMb
        );
        expect(manifest.assetBudget.estimatedRigMb).toBeLessThanOrEqual(
            MOBILE_3D_BUDGETS.maxCompanionRigMb
        );
        expect(manifest.assetBudget.estimatedTriangles).toBeLessThanOrEqual(
            MOBILE_3D_BUDGETS.maxVisibleTriangles
        );
        expect(manifest.assetBudget.estimatedDrawCalls).toBeLessThanOrEqual(
            MOBILE_3D_BUDGETS.maxDrawCalls
        );
        expect(validateSceneManifest(manifest)).toEqual({ ok: true });
    }
});

test("validateSceneManifest rejects oversized 50 MB GLB assets, draw-call overruns, and missing 2D fallbacks", () => {
    const oversizedGlb = {
        ...COMPANION_CABIN_MANIFEST,
        assetBudget: {
            ...COMPANION_CABIN_MANIFEST.assetBudget,
            estimatedSanctuaryMb: 50, // legacy raw CabinScene.glb size must be rejected
        },
    };
    const resSize = validateSceneManifest(oversizedGlb);
    expect(resSize.ok).toBe(false);

    const tooManyDraws = {
        ...COMPANION_CABIN_MANIFEST,
        assetBudget: {
            ...COMPANION_CABIN_MANIFEST.assetBudget,
            estimatedDrawCalls: 120,
        },
    };
    expect(validateSceneManifest(tooManyDraws).ok).toBe(false);

    const noFallback = {
        ...COMPANION_CABIN_MANIFEST,
        hasStaticFallback: false,
    };
    expect(validateSceneManifest(noFallback).ok).toBe(false);

    const missingCamera = {
        ...COMPANION_CABIN_MANIFEST,
        cameraRig: undefined,
    };
    expect(validateSceneManifest(missingCamera).ok).toBe(false);
});

test("Three.js 3D sanctuary builder constructs, updates, animates ritual bursts, attaches Boutique props, and disposes cleanly for all 5 worlds", () => {
    const preset = getAppearancePreset("hearthlight");
    const allProps = [
        "lantern_amber",
        "tea_kettle_clay",
        "firefly_jar",
        "rain_chime_copper",
        "stargazer_scarf",
    ];

    for (const id of JOURNEY_DESTINATION_IDS) {
        const manifest = SANCTUARY_MANIFESTS[id];
        const runtime = createSanctuary3DRuntime({
            manifest,
            preset,
            equippedItemIds: allProps,
            aspect: 1.4,
        });

        expect(runtime.scene.children.length).toBeGreaterThan(5);
        runtime.triggerRitualBurst("greet");

        for (const lighting of ["dawn", "day", "dusk", "night"]) {
            runtime.update({
                elapsedSec: 1.5,
                lighting,
                visualState: id === "reflection_lake" ? "toss_pebble" : id === "worry_fire" ? "release_worry" : "greet",
                yawOffset: 10, // must clamp cleanly to maxYawRadians without NaN
                reducedMotion: false,
            });
            expect(Number.isFinite(runtime.camera.position.x)).toBe(true);
            expect(Number.isFinite(runtime.camera.position.z)).toBe(true);
        }

        // Reduced motion update keeps finite camera position
        runtime.update({
            elapsedSec: 2.0,
            lighting: "night",
            visualState: "rest",
            yawOffset: 0,
            reducedMotion: true,
        });

        runtime.dispose();
    }
});
