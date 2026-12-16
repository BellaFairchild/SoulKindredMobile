/**
 * Stylized 3D Kindred Companion Renderer & Manifest-Validated State Machine (Mission M16).
 *
 * Reused across all 5 stylized 3D sanctuaries:
 * - Clamps any visual state strictly against `manifest.allowedStates` (fallback "idle")
 * - Smoothly blends pose/arm/halo/breathing animations across all 8 manifest states
 * - Reflects AppearancePreset motif & equipped companion_style Boutique props
 */

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import {
    isAllowedSceneState,
    type CompanionVisualState,
    type SceneManifest,
} from "../sceneManifest";
import type { AppearancePreset } from "../../../convex/lib/companionCatalog";

export function clampCompanionVisualState(
    manifest: SceneManifest,
    requested: CompanionVisualState
): CompanionVisualState {
    if (isAllowedSceneState(manifest, requested)) return requested;
    if (isAllowedSceneState(manifest, "idle")) return "idle";
    return manifest.allowedStates[0] ?? "idle";
}

type Props = {
    manifest: SceneManifest;
    visualState: CompanionVisualState;
    preset: AppearancePreset;
    equippedItemIds?: readonly string[];
    targetFps: 30 | 60;
    position?: readonly [number, number, number];
    onTap?: () => void;
};

export function CompanionFigure3D({
    manifest,
    visualState,
    preset,
    equippedItemIds = [],
    targetFps,
    position = [0, 0, 0.05],
    onTap,
}: Props) {
    const safeState = clampCompanionVisualState(manifest, visualState);
    const hasScarf = equippedItemIds.includes("stargazer_scarf");
    const hasKnitThrow = equippedItemIds.includes("knit_throw_sage");

    const groupRef = useRef<THREE.Group | null>(null);
    const leftArmRef = useRef<THREE.Group | null>(null);
    const rightArmRef = useRef<THREE.Group | null>(null);
    const haloRef = useRef<THREE.Mesh | null>(null);
    const elapsedRef = useRef(0);
    const accumRef = useRef(0);

    useFrame((_state, delta) => {
        const minStep = targetFps <= 30 ? 1 / 30 : 0;
        accumRef.current += Math.min(delta, 0.1);
        if (accumRef.current < minStep) return;

        const dt = accumRef.current;
        accumRef.current = 0;
        elapsedRef.current += dt;
        const t = elapsedRef.current;

        const lerpRate = Math.min(1, dt * 6);

        if (groupRef.current) {
            const isResting = safeState === "rest" || safeState === "sit";
            const breathAmp = isResting ? 0.014 : 0.03;
            const breathSpeed = isResting ? 1.2 : 2.1;
            const targetY = position[1] + Math.sin(t * breathSpeed) * breathAmp;
            groupRef.current.position.y += (targetY - groupRef.current.position.y) * lerpRate;

            const targetLean =
                safeState === "listen"
                    ? -0.09
                    : safeState === "toss_pebble"
                        ? -0.14
                        : safeState === "release_worry"
                            ? -0.06
                            : safeState === "rest"
                                ? 0.05
                                : 0;
            groupRef.current.rotation.x += (targetLean - groupRef.current.rotation.x) * lerpRate;
        }

        if (leftArmRef.current) {
            const targetWave =
                safeState === "greet"
                    ? 0.85 + Math.sin(t * 10) * 0.36
                    : safeState === "release_worry"
                        ? 0.65 + Math.sin(t * 3) * 0.12
                        : 0.12;
            leftArmRef.current.rotation.z +=
                (targetWave - leftArmRef.current.rotation.z) * Math.min(1, dt * 8);
        }

        if (rightArmRef.current) {
            const targetToss =
                safeState === "toss_pebble"
                    ? -0.75 + Math.sin(t * 8) * 0.3
                    : safeState === "release_worry"
                        ? -0.55
                        : -0.12;
            rightArmRef.current.rotation.z +=
                (targetToss - rightArmRef.current.rotation.z) * Math.min(1, dt * 8);
        }

        if (haloRef.current) {
            const pulse =
                safeState === "speak"
                    ? 1.09 + Math.sin(t * 6.5) * 0.08
                    : safeState === "release_worry"
                        ? 1.14 + Math.sin(t * 3.5) * 0.05
                        : safeState === "greet"
                            ? 1.12
                            : 1 + Math.sin(t * 1.6) * 0.03;
            haloRef.current.scale.setScalar(pulse);
        }
    });

    return (
        <group
            ref={groupRef}
            position={[position[0], position[1], position[2]]}
            onClick={onTap}
        >
            {/* Soft ambient presence halo */}
            <mesh ref={haloRef} position={[0, 1.05, -0.05]}>
                <torusGeometry args={[0.42, 0.022, 8, 24]} />
                <meshBasicMaterial color={preset.glowColor} transparent opacity={0.62} />
            </mesh>

            {/* Motif-specific subtle identity ornament */}
            {preset.motif === "starlight" && (
                <mesh position={[0.24, 1.44, -0.04]}>
                    <octahedronGeometry args={[0.055, 0]} />
                    <meshBasicMaterial color={preset.glowColor} />
                </mesh>
            )}
            {preset.motif === "meadow" && (
                <mesh position={[-0.18, 1.44, 0.02]} rotation={[0, 0, 0.45]}>
                    <coneGeometry args={[0.05, 0.14, 5]} />
                    <meshStandardMaterial color={preset.glowColor} roughness={0.6} />
                </mesh>
            )}
            {preset.motif === "shore" && (
                <mesh position={[0, 1.05, -0.05]} rotation={[0.4, 0.2, 0]}>
                    <torusGeometry args={[0.5, 0.012, 6, 20]} />
                    <meshBasicMaterial color={preset.glowColor} transparent opacity={0.35} />
                </mesh>
            )}

            {/* Stylized torso / cozy sweater */}
            <mesh position={[0, 0.8, 0]}>
                <capsuleGeometry args={[0.22, 0.32, 6, 12]} />
                <meshStandardMaterial color={preset.accentColor} roughness={0.68} />
            </mesh>

            {/* Equipped Boutique: Sage Knit Throw draped over shoulders */}
            {hasKnitThrow && (
                <mesh position={[0, 0.88, -0.02]} rotation={[0.15, 0, 0]}>
                    <torusGeometry args={[0.24, 0.065, 8, 16]} />
                    <meshStandardMaterial color="#10B981" roughness={0.92} />
                </mesh>
            )}

            {/* Equipped Boutique: Stargazer Scarf */}
            {hasScarf && (
                <mesh position={[0, 1.03, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.145, 0.042, 8, 16]} />
                    <meshStandardMaterial color="#6366F1" roughness={0.75} />
                </mesh>
            )}

            {/* Head */}
            <mesh position={[0, 1.24, 0.02]}>
                <sphereGeometry args={[0.19, 14, 12]} />
                <meshStandardMaterial color="#F8E7D7" roughness={0.65} />
            </mesh>

            {/* Stylized hair crown */}
            <mesh position={[0, 1.32, -0.02]}>
                <sphereGeometry args={[0.185, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
                <meshStandardMaterial color={preset.badgeBg} roughness={0.75} />
            </mesh>

            {/* Left waving / gesture arm */}
            <group ref={leftArmRef} position={[-0.24, 0.94, 0.04]}>
                <mesh position={[-0.1, 0.04, 0]} rotation={[0, 0, 0.55]}>
                    <capsuleGeometry args={[0.055, 0.22, 4, 8]} />
                    <meshStandardMaterial color={preset.accentColor} roughness={0.68} />
                </mesh>
            </group>

            {/* Right gesture arm */}
            <group ref={rightArmRef} position={[0.24, 0.94, 0.04]}>
                <mesh position={[0.1, 0.04, 0]} rotation={[0, 0, -0.55]}>
                    <capsuleGeometry args={[0.055, 0.22, 4, 8]} />
                    <meshStandardMaterial color={preset.accentColor} roughness={0.68} />
                </mesh>
            </group>
        </group>
    );
}
