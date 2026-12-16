import React, { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import * as THREE from "three";
import type { AppearancePreset } from "../../convex/lib/companionCatalog";
import {
    MOBILE_3D_BUDGETS,
    type CompanionVisualState,
    type SceneManifest,
    type TimeOfDayLighting,
} from "@/sanctuary/sceneManifest";
import {
    createSanctuary3DRuntime,
    type Sanctuary3DRuntime,
} from "@/sanctuary/threeSanctuaryBuilder";

export type Sanctuary3DViewportProps = {
    manifest: SceneManifest;
    preset: AppearancePreset;
    lighting: TimeOfDayLighting;
    visualState: CompanionVisualState;
    yawOffset: number;
    reducedMotion: boolean;
    lowPowerMode: boolean;
    equippedItemIds?: readonly string[];
    burstSeq: number;
    onFallbackRequired: () => void;
};

/**
 * Web Three.js WebGL viewport for SoulKindred's 3D sanctuaries.
 * Detects WebGL unavailability or context loss and triggers immediate 2D static fallback.
 */
export function Sanctuary3DViewport({
    manifest,
    preset,
    lighting,
    visualState,
    yawOffset,
    reducedMotion,
    lowPowerMode,
    equippedItemIds,
    burstSeq,
    onFallbackRequired,
}: Sanctuary3DViewportProps) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const runtimeRef = useRef<Sanctuary3DRuntime | null>(null);

    const stateRef = useRef({
        lighting,
        visualState,
        yawOffset,
        reducedMotion,
        lowPowerMode,
    });
    stateRef.current = { lighting, visualState, yawOffset, reducedMotion, lowPowerMode };

    const equippedKey = (equippedItemIds ?? []).join(",");

    useEffect(() => {
        if (burstSeq > 0) {
            runtimeRef.current?.triggerRitualBurst(stateRef.current.visualState);
        }
    }, [burstSeq]);

    useEffect(() => {
        const container = hostRef.current;
        if (!container || typeof document === "undefined") {
            onFallbackRequired();
            return;
        }

        let renderer: THREE.WebGLRenderer | null = null;
        let rafId = 0;
        let disposed = false;

        try {
            const width = Math.max(240, container.clientWidth || 360);
            const height = Math.max(200, container.clientHeight || 276);

            renderer = new THREE.WebGLRenderer({
                antialias: !stateRef.current.lowPowerMode,
                alpha: false,
                powerPreference: stateRef.current.lowPowerMode ? "low-power" : "default",
            });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.setSize(width, height, false);
            renderer.domElement.style.width = "100%";
            renderer.domElement.style.height = "100%";
            renderer.domElement.style.display = "block";

            container.innerHTML = "";
            container.appendChild(renderer.domElement);

            const handleContextLost = (e: Event) => {
                e.preventDefault();
                if (!disposed) onFallbackRequired();
            };
            renderer.domElement.addEventListener("webglcontextlost", handleContextLost, false);

            const runtime = createSanctuary3DRuntime({
                manifest,
                preset,
                equippedItemIds: equippedKey ? equippedKey.split(",") : [],
                aspect: width / height,
            });
            runtimeRef.current = runtime;

            const startMs = performance.now();
            let lastRenderMs = 0;

            const loop = (nowMs: number) => {
                if (disposed || !renderer) return;
                rafId = requestAnimationFrame(loop);

                const cur = stateRef.current;
                const minFrameMs = cur.lowPowerMode
                    ? 1000 / MOBILE_3D_BUDGETS.lowPowerFps
                    : 1000 / MOBILE_3D_BUDGETS.targetFps;
                if (nowMs - lastRenderMs < minFrameMs * 0.85) return;
                lastRenderMs = nowMs;

                const nextW = container.clientWidth || width;
                const nextH = container.clientHeight || height;
                if (nextW > 0 && nextH > 0) {
                    const aspect = nextW / nextH;
                    if (Math.abs(runtime.camera.aspect - aspect) > 0.01) {
                        runtime.camera.aspect = aspect;
                        runtime.camera.updateProjectionMatrix();
                        renderer.setSize(nextW, nextH, false);
                    }
                }

                runtime.update({
                    elapsedSec: (nowMs - startMs) / 1000,
                    lighting: cur.lighting,
                    visualState: cur.visualState,
                    yawOffset: cur.yawOffset,
                    reducedMotion: cur.reducedMotion,
                });
                renderer.render(runtime.scene, runtime.camera);
            };

            rafId = requestAnimationFrame(loop);

            return () => {
                disposed = true;
                cancelAnimationFrame(rafId);
                runtimeRef.current = null;
                runtime.dispose();
                renderer?.domElement.removeEventListener("webglcontextlost", handleContextLost);
                renderer?.dispose();
                if (container) container.innerHTML = "";
            };
        } catch {
            disposed = true;
            renderer?.dispose();
            onFallbackRequired();
            return undefined;
        }
    }, [manifest.sceneId, preset.id, equippedKey, onFallbackRequired]);

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <div ref={hostRef} style={{ width: "100%", height: "100%" }} />
        </View>
    );
}
