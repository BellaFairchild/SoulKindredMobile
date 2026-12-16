import React, { useCallback, useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { GLView, type ExpoWebGLRenderingContext } from "expo-gl";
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
 * Native iOS / Android Three.js + Expo GL 3D viewport for SoulKindred's living sanctuaries.
 * Enforces 60 FPS target (30 FPS battery-saver cap in Quiet Together), full GPU disposal,
 * and automatic 2D static fallback if GL context creation fails.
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
    const runtimeRef = useRef<Sanctuary3DRuntime | null>(null);
    const cleanupRef = useRef<(() => void) | null>(null);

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
        return () => {
            cleanupRef.current?.();
            cleanupRef.current = null;
        };
    }, [manifest.sceneId, preset.id, equippedKey]);

    const handleContextCreate = useCallback(
        (gl: ExpoWebGLRenderingContext) => {
            cleanupRef.current?.();
            let disposed = false;
            let rafId = 0;

            try {
                const width = Math.max(1, gl.drawingBufferWidth);
                const height = Math.max(1, gl.drawingBufferHeight);

                // Minimal DOM-less canvas shim expected by Three.js WebGLRenderer on Expo GL
                const canvasShim = {
                    width,
                    height,
                    style: {},
                    addEventListener: () => undefined,
                    removeEventListener: () => undefined,
                    clientWidth: width,
                    clientHeight: height,
                } as unknown as HTMLCanvasElement;

                const renderer = new THREE.WebGLRenderer({
                    canvas: canvasShim,
                    context: gl as unknown as WebGLRenderingContext,
                    antialias: false,
                    alpha: false,
                });
                renderer.setSize(width, height, false);
                renderer.setPixelRatio(1);

                const runtime = createSanctuary3DRuntime({
                    manifest,
                    preset,
                    equippedItemIds: equippedKey ? equippedKey.split(",") : [],
                    aspect: width / height,
                });
                runtimeRef.current = runtime;

                const startMs = Date.now();
                let lastRenderMs = 0;

                const renderLoop = () => {
                    if (disposed) return;
                    rafId = requestAnimationFrame(renderLoop);

                    const nowMs = Date.now();
                    const cur = stateRef.current;
                    const minFrameMs = cur.lowPowerMode
                        ? 1000 / MOBILE_3D_BUDGETS.lowPowerFps
                        : 1000 / MOBILE_3D_BUDGETS.targetFps;
                    if (nowMs - lastRenderMs < minFrameMs * 0.85) return;
                    lastRenderMs = nowMs;

                    runtime.update({
                        elapsedSec: (nowMs - startMs) / 1000,
                        lighting: cur.lighting,
                        visualState: cur.visualState,
                        yawOffset: cur.yawOffset,
                        reducedMotion: cur.reducedMotion,
                    });
                    renderer.render(runtime.scene, runtime.camera);
                    gl.endFrameEXP();
                };

                rafId = requestAnimationFrame(renderLoop);

                cleanupRef.current = () => {
                    disposed = true;
                    cancelAnimationFrame(rafId);
                    runtimeRef.current = null;
                    runtime.dispose();
                    renderer.dispose();
                };
            } catch {
                disposed = true;
                onFallbackRequired();
            }
        },
        [manifest, preset, equippedKey, onFallbackRequired]
    );

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <GLView
                key={`${manifest.sceneId}_${preset.id}_${equippedKey}`}
                style={StyleSheet.absoluteFill}
                onContextCreate={handleContextCreate}
            />
        </View>
    );
}
