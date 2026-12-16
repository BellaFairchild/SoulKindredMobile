/**
 * Device Capability Tiering & Automatic Fallback Controller (Mission M12).
 *
 * Deterministically chooses between real-time stylized 3D ("spatial-3d") and
 * the mandatory static 2D fallback ("static-2d") based on accessibility settings,
 * battery/low-power mode, WebGL availability/context loss, render errors, and
 * device memory tier.
 *
 * Guarantees Chat and Get Help never depend on live 3D to load.
 */

import type { SceneRendererType } from "./sceneManifest";

export const LOW_TIER_DEVICE_RAM_GB = 3;

export type ActiveSanctuaryRenderer = "spatial-3d" | "static-2d";

export type SanctuaryFallbackReason =
    | "none"
    | "manifest_2d"
    | "reduced_motion"
    | "low_power_mode"
    | "webgl_unavailable"
    | "webgl_context_lost"
    | "render_error"
    | "low_tier_device"
    | "user_preference";

export type RendererCapabilitySignals = {
    manifestRendererType: SceneRendererType;
    reducedMotion: boolean;
    lowPowerMode: boolean;
    quietTogether: boolean;
    webglSupported: boolean;
    webglContextLost: boolean;
    renderErrorOccurred: boolean;
    deviceMemoryGb?: number | null;
    userForced2D?: boolean;
};

export type RendererResolution = {
    activeRenderer: ActiveSanctuaryRenderer;
    fallbackReason: SanctuaryFallbackReason;
    targetFps: 0 | 30 | 60;
    particleScale: 0 | 0.5 | 1;
    enableDynamicLights: boolean;
};

export function resolveSanctuaryRenderer(
    signals: RendererCapabilitySignals
): RendererResolution {
    const staticFallback = (fallbackReason: SanctuaryFallbackReason): RendererResolution => ({
        activeRenderer: "static-2d",
        fallbackReason,
        targetFps: 0,
        particleScale: 0,
        enableDynamicLights: false,
    });

    if (signals.manifestRendererType !== "spatial-3d") {
        return staticFallback("manifest_2d");
    }
    if (signals.userForced2D) {
        return staticFallback("user_preference");
    }
    if (signals.reducedMotion) {
        return staticFallback("reduced_motion");
    }
    if (signals.lowPowerMode) {
        return staticFallback("low_power_mode");
    }
    if (!signals.webglSupported) {
        return staticFallback("webgl_unavailable");
    }
    if (signals.webglContextLost) {
        return staticFallback("webgl_context_lost");
    }
    if (signals.renderErrorOccurred) {
        return staticFallback("render_error");
    }
    if (
        typeof signals.deviceMemoryGb === "number" &&
        Number.isFinite(signals.deviceMemoryGb) &&
        signals.deviceMemoryGb > 0 &&
        signals.deviceMemoryGb < LOW_TIER_DEVICE_RAM_GB
    ) {
        return staticFallback("low_tier_device");
    }

    // Quiet Together enforces the 30 FPS battery-saver cap (AGENTS.md §4)
    if (signals.quietTogether) {
        return {
            activeRenderer: "spatial-3d",
            fallbackReason: "none",
            targetFps: 30,
            particleScale: 0.5,
            enableDynamicLights: true,
        };
    }

    return {
        activeRenderer: "spatial-3d",
        fallbackReason: "none",
        targetFps: 60,
        particleScale: 1,
        enableDynamicLights: true,
    };
}

/**
 * Safe runtime probe for WebGL capability across Web and React Native (Expo GL).
 * Never throws; returns false if WebGL cannot initialize on web, and true on native
 * where Expo GL provides the OpenGL ES context (guarded by ErrorBoundary + context-loss fallback).
 */
export function detectWebGLSupport(platformOs: string): boolean {
    if (platformOs !== "web") {
        return true;
    }
    if (typeof document === "undefined") {
        return false;
    }
    try {
        const canvas = document.createElement("canvas");
        const gl =
            canvas.getContext("webgl2") ||
            canvas.getContext("webgl") ||
            canvas.getContext("experimental-webgl");
        return Boolean(gl);
    } catch {
        return false;
    }
}

export function detectDeviceMemoryGb(): number | null {
    if (typeof navigator !== "undefined" && "deviceMemory" in navigator) {
        const mem = Number((navigator as { deviceMemory?: number }).deviceMemory);
        if (Number.isFinite(mem) && mem > 0) return mem;
    }
    return null;
}

export function describeFallbackReason(reason: SanctuaryFallbackReason): string {
    switch (reason) {
        case "reduced_motion":
            return "Static 2D · Reduced motion";
        case "low_power_mode":
            return "Static 2D · Low power";
        case "webgl_context_lost":
            return "Static 2D · Graphics recovered";
        case "webgl_unavailable":
        case "render_error":
            return "Static 2D · Safe fallback";
        case "low_tier_device":
            return "Static 2D · Optimized mode";
        case "user_preference":
            return "Static 2D";
        default:
            return "2.5D Sanctuary";
    }
}
