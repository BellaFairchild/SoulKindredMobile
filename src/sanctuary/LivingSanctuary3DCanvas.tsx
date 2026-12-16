/**
 * LivingSanctuary3DCanvas Core Shell (Mission M13).
 *
 * Wraps React Three Fiber + Three.js / Expo GL with:
 * - Manifest-bounded camera rig (safe yaw/pitch sway, never disorienting)
 * - React ErrorBoundary that immediately delegates back to the static 2D fallback
 * - WebGL context-loss / restoration detection
 * - 60 FPS normal / 30 FPS Quiet Together battery-saver pacing
 */

import React, { Component, useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type {
    CompanionVisualState,
    SceneManifest,
    TimeOfDayLighting,
} from "./sceneManifest";
import { CompanionCabin3D } from "./scenes/CompanionCabin3D";
import {
    ReflectionLake3D,
    RestingRoom3D,
    SerenityGarden3D,
    WorryFire3D,
} from "./scenes/JourneySanctuaries3D";
import type { AppearancePreset } from "../../convex/lib/companionCatalog";

type ErrorBoundaryProps = {
    onError: () => void;
    children: React.ReactNode;
};

type ErrorBoundaryState = {
    hasError: boolean;
};

class Sanctuary3DErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch() {
        this.props.onError();
    }

    render() {
        if (this.state.hasError) return null;
        return this.props.children;
    }
}

function SanctuaryCameraRigController({
    manifest,
    targetFps,
}: {
    manifest: SceneManifest;
    targetFps: 30 | 60;
}) {
    const { camera } = useThree();
    const elapsedRef = useRef(0);
    const accumRef = useRef(0);

    useEffect(() => {
        const [px, py, pz] = manifest.cameraRig.position;
        const [tx, ty, tz] = manifest.cameraRig.target;
        camera.position.set(px, py, pz);
        camera.lookAt(tx, ty, tz);
    }, [camera, manifest]);

    useFrame((_state, delta) => {
        const minStep = targetFps <= 30 ? 1 / 30 : 0;
        accumRef.current += Math.min(delta, 0.1);
        if (accumRef.current < minStep) return;

        const dt = accumRef.current;
        accumRef.current = 0;
        elapsedRef.current += dt;
        const t = elapsedRef.current;

        // Subtle, calm breathing camera sway clamped strictly within manifest bounds
        const [baseX, baseY, baseZ] = manifest.cameraRig.position;
        const [tx, ty, tz] = manifest.cameraRig.target;
        const maxHorizontalOffset =
            Math.sin((Math.min(Math.abs(manifest.cameraRig.maxYawDeg), 12) * Math.PI) / 180) * 0.45;
        const maxVerticalOffset =
            Math.sin((Math.min(Math.abs(manifest.cameraRig.maxPitchDeg), 6) * Math.PI) / 180) * 0.22;

        camera.position.set(
            baseX + Math.sin(t * 0.25) * maxHorizontalOffset,
            baseY + Math.cos(t * 0.18) * maxVerticalOffset,
            baseZ
        );
        camera.lookAt(tx, ty, tz);
    });

    return null;
}

export type LivingSanctuary3DCanvasProps = {
    manifest: SceneManifest;
    lighting: TimeOfDayLighting;
    visualState: CompanionVisualState;
    preset: AppearancePreset;
    equippedItemIds?: readonly string[];
    targetFps: 30 | 60;
    particleScale: 0 | 0.5 | 1;
    onHotspotTap: (hotspotId: string) => void;
    onContextLost: () => void;
    onRenderError: () => void;
};

function Sanctuary3DSceneSwitch(props: {
    manifest: SceneManifest;
    lighting: TimeOfDayLighting;
    visualState: CompanionVisualState;
    preset: AppearancePreset;
    equippedItemIds?: readonly string[];
    targetFps: 30 | 60;
    particleScale: 0 | 0.5 | 1;
    onHotspotTap: (hotspotId: string) => void;
}) {
    switch (props.manifest.sceneId) {
        case "reflection_lake":
            return <ReflectionLake3D {...props} />;
        case "worry_fire":
            return <WorryFire3D {...props} />;
        case "serenity_garden":
            return <SerenityGarden3D {...props} />;
        case "resting_room":
            return <RestingRoom3D {...props} />;
        case "companion_cabin":
        default:
            return <CompanionCabin3D {...props} />;
    }
}

export function LivingSanctuary3DCanvas({
    manifest,
    lighting,
    visualState,
    preset,
    equippedItemIds = [],
    targetFps,
    particleScale,
    onHotspotTap,
    onContextLost,
    onRenderError,
}: LivingSanctuary3DCanvasProps) {
    const cleanupRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        return () => {
            cleanupRef.current?.();
            cleanupRef.current = null;
        };
    }, []);

    return (
        <Sanctuary3DErrorBoundary onError={onRenderError}>
            <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
                <Canvas
                    dpr={[1, 1.5]}
                    camera={{
                        position: [
                            manifest.cameraRig.position[0],
                            manifest.cameraRig.position[1],
                            manifest.cameraRig.position[2],
                        ],
                        fov: manifest.cameraRig.fov,
                        near: 0.1,
                        far: 40,
                    }}
                    gl={{
                        antialias: true,
                        powerPreference: targetFps <= 30 ? "low-power" : "default",
                    }}
                    onCreated={({ gl }) => {
                        const domEl = (gl as { domElement?: HTMLCanvasElement | undefined })
                            .domElement;
                        if (domEl && typeof domEl.addEventListener === "function") {
                            const handleLost = (ev: Event) => {
                                if (typeof ev.preventDefault === "function") {
                                    ev.preventDefault();
                                }
                                onContextLost();
                            };
                            domEl.addEventListener("webglcontextlost", handleLost, false);
                            cleanupRef.current = () => {
                                domEl.removeEventListener("webglcontextlost", handleLost, false);
                            };
                        }
                    }}
                >
                    <SanctuaryCameraRigController manifest={manifest} targetFps={targetFps} />
                    <Sanctuary3DSceneSwitch
                        manifest={manifest}
                        lighting={lighting}
                        visualState={visualState}
                        preset={preset}
                        equippedItemIds={equippedItemIds}
                        targetFps={targetFps}
                        particleScale={particleScale}
                        onHotspotTap={onHotspotTap}
                    />
                </Canvas>
            </View>
        </Sanctuary3DErrorBoundary>
    );
}
