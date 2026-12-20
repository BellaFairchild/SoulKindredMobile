import type { SceneManifest, SceneRendererType } from "./sceneManifest";

export type SanctuaryPlatform = "ios" | "android" | "web" | "windows" | "macos" | string;

export type SanctuaryFallbackReason =
    | "spatial-3d"
    | "living-2.5d"
    | "web"
    | "reduced-motion"
    | "low-power"
    | "webgl-error"
    | "no-glb"
    | "low-tier";

export type SanctuaryRendererDecision = {
    useSpatial3D: boolean;
    reason: SanctuaryFallbackReason;
};

export type SanctuaryRendererInput = {
    rendererType: SceneRendererType;
    platform: SanctuaryPlatform;
    reducedMotion: boolean;
    lowPowerMode: boolean;
    webglFailed: boolean;
    hasGlb: boolean;
    lowTierDevice?: boolean;
    quietTogether?: boolean;
};

export const SANCTUARY_DPR_MIN = 1;
export const SANCTUARY_DPR_MAX = 1.5;
export const SANCTUARY_IDLE_FPS = 60;
export const SANCTUARY_BATTERY_SAVER_FPS = 30;
export const SANCTUARY_SWAY_DEGREES_MAX = 2;

export function clampSanctuaryDpr(pixelRatio: number): number {
    if (!Number.isFinite(pixelRatio)) return SANCTUARY_DPR_MIN;
    return Math.min(SANCTUARY_DPR_MAX, Math.max(SANCTUARY_DPR_MIN, pixelRatio));
}

export function clampCameraSwayDegrees(requested: number): number {
    if (!Number.isFinite(requested)) return 0;
    return Math.min(SANCTUARY_SWAY_DEGREES_MAX, Math.max(0, requested));
}

export function resolveSanctuaryFrameRate(options: {
    quietTogether?: boolean;
    batterySaver?: boolean;
}): number {
    if (options.quietTogether || options.batterySaver) {
        return SANCTUARY_BATTERY_SAVER_FPS;
    }
    return SANCTUARY_IDLE_FPS;
}

export const BOUTIQUE_MARKER_RADIUS_MAX = 0.07;
export const BOUTIQUE_MARKER_RADIUS_MIN = 0.008;

export function resolveBoutiqueMarkerRadius(
    cameraPosition: readonly [number, number, number],
    companionPosition: readonly [number, number, number]
): number {
    const dx = cameraPosition[0] - companionPosition[0];
    const dy = cameraPosition[1] - companionPosition[1];
    const dz = cameraPosition[2] - companionPosition[2];
    const distance = Math.hypot(dx, dy, dz);
    if (!Number.isFinite(distance) || distance <= 0) {
        return BOUTIQUE_MARKER_RADIUS_MIN;
    }
    return Math.min(
        BOUTIQUE_MARKER_RADIUS_MAX,
        Math.max(BOUTIQUE_MARKER_RADIUS_MIN, distance * 0.025)
    );
}

export function decideSanctuaryRenderer(input: SanctuaryRendererInput): SanctuaryRendererDecision {
    if (input.platform === "web") {
        return { useSpatial3D: false, reason: "web" };
    }
    if (input.reducedMotion) {
        return { useSpatial3D: false, reason: "reduced-motion" };
    }
    // Quiet Together / battery-saver stays in spatial 3D; frame rate is capped separately.
    if (input.webglFailed) {
        return { useSpatial3D: false, reason: "webgl-error" };
    }
    if (input.lowTierDevice) {
        return { useSpatial3D: false, reason: "low-tier" };
    }
    if (input.rendererType !== "spatial-3d") {
        return { useSpatial3D: false, reason: "living-2.5d" };
    }
    if (!input.hasGlb) {
        return { useSpatial3D: false, reason: "no-glb" };
    }
    return { useSpatial3D: true, reason: "spatial-3d" };
}

export function manifestHasBundledGlb(manifest: SceneManifest): boolean {
    return Boolean(manifest.glbAssetRef && manifest.glbAssetRef.endsWith(".glb"));
}
