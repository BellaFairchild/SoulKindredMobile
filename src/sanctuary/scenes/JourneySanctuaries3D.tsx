/**
 * Stylized Real-Time 3D Calm Journey Sanctuaries (Mission M18).
 *
 * Implements lightweight procedural stylized 3D scenes for:
 * - Reflection Lake (twilight water plane, moon reflection, concentric pebble ripples)
 * - Worry Fire (starlit night pit, warm firelight, ephemeral upward ember burst on release)
 * - Serenity Garden (lush terrace, gently swaying fern fronds, drifting twilight fireflies)
 * - Resting Room (ultra-low-stimulation moonlit arch window, dim quiet nook)
 *
 * Every scene stays far under AGENTS.md §4 budgets (<= 50k tris, <= 60 draw calls)
 * and shares CompanionFigure3D + BoutiqueProps3D + instant 2D static fallback parity.
 */

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import type {
    CompanionVisualState,
    SceneManifest,
    TimeOfDayLighting,
} from "../sceneManifest";
import type { AppearancePreset } from "../../../convex/lib/companionCatalog";
import { CompanionFigure3D } from "./CompanionFigure3D";
import { BoutiqueProps3D } from "./BoutiqueProps3D";

export const ESTIMATED_JOURNEY_3D_METRICS = {
    reflection_lake: { triangles: 1640, drawCalls: 20, glbSizeBytes: 0 },
    worry_fire: { triangles: 1820, drawCalls: 22, glbSizeBytes: 0 },
    serenity_garden: { triangles: 1950, drawCalls: 24, glbSizeBytes: 0 },
    resting_room: { triangles: 1420, drawCalls: 18, glbSizeBytes: 0 },
} as const;

type JourneySceneProps = {
    manifest: SceneManifest;
    lighting: TimeOfDayLighting;
    visualState: CompanionVisualState;
    preset: AppearancePreset;
    equippedItemIds?: readonly string[];
    targetFps: 30 | 60;
    particleScale: 0 | 0.5 | 1;
    onHotspotTap: (hotspotId: string) => void;
};

export function ReflectionLake3D({
    manifest,
    lighting,
    visualState,
    preset,
    equippedItemIds,
    targetFps,
    onHotspotTap,
}: JourneySceneProps) {
    const lightPreset = manifest.lighting3d[lighting];
    const ripple1Ref = useRef<THREE.Mesh | null>(null);
    const ripple2Ref = useRef<THREE.Mesh | null>(null);
    const elapsedRef = useRef(0);
    const accumRef = useRef(0);

    useFrame((_state, delta) => {
        const minStep = targetFps <= 30 ? 1 / 30 : 0;
        accumRef.current += Math.min(delta, 0.1);
        if (accumRef.current < minStep) return;
        elapsedRef.current += accumRef.current;
        accumRef.current = 0;
        const t = elapsedRef.current;
        const speed = visualState === "toss_pebble" ? 0.95 : 0.35;

        if (ripple1Ref.current) {
            const p = (t * speed) % 1;
            ripple1Ref.current.scale.setScalar(0.5 + p * 1.9);
        }
        if (ripple2Ref.current) {
            const p = (t * speed + 0.5) % 1;
            ripple2Ref.current.scale.setScalar(0.5 + p * 1.9);
        }
    });

    return (
        <group>
            <color attach="background" args={[lightPreset.skyTop]} />
            <fog attach="fog" args={[lightPreset.fogColor, 6, 18]} />
            <ambientLight color={lightPreset.ambientColor} intensity={lightPreset.ambientIntensity} />
            <directionalLight position={[-1.5, 4, -2]} color={lightPreset.keyColor} intensity={lightPreset.keyIntensity} />

            {/* Still twilight water */}
            <mesh
                position={[0, 0, -1.2]}
                rotation={[-Math.PI / 2, 0, 0]}
                onClick={() => onHotspotTap("lake_shore")}
            >
                <planeGeometry args={[14, 10]} />
                <meshStandardMaterial color="#0C4A6E" roughness={0.22} metalness={0.35} />
            </mesh>

            {/* Distant mountain silhouettes */}
            <mesh position={[-2.2, 0.85, -4.4]}>
                <coneGeometry args={[2.2, 1.9, 6]} />
                <meshStandardMaterial color="#1E293B" roughness={0.95} />
            </mesh>
            <mesh position={[1.4, 0.7, -4.6]}>
                <coneGeometry args={[2.6, 1.6, 6]} />
                <meshStandardMaterial color="#0F172A" roughness={0.95} />
            </mesh>

            {/* Moon / Sky disc */}
            <mesh position={[-0.9, 2.35, -4.9]}>
                <circleGeometry args={[0.38, 18]} />
                <meshBasicMaterial color="#E0F2FE" />
            </mesh>

            {/* Concentric water ripples */}
            <mesh
                ref={ripple1Ref}
                position={[-0.85, 0.02, -0.8]}
                rotation={[-Math.PI / 2, 0, 0]}
                onClick={() => onHotspotTap("lake_shore")}
            >
                <ringGeometry args={[0.32, 0.37, 24]} />
                <meshBasicMaterial color="#7DD3FC" transparent opacity={0.55} />
            </mesh>
            <mesh
                ref={ripple2Ref}
                position={[-0.85, 0.025, -0.8]}
                rotation={[-Math.PI / 2, 0, 0]}
            >
                <ringGeometry args={[0.42, 0.46, 24]} />
                <meshBasicMaterial color="#BAE6FD" transparent opacity={0.35} />
            </mesh>

            {/* Wooden shoreline dock */}
            <mesh position={[1.35, 0.08, 0.05]}>
                <boxGeometry args={[2.1, 0.16, 1.8]} />
                <meshStandardMaterial color="#5C4033" roughness={0.9} />
            </mesh>

            <BoutiqueProps3D
                manifest={manifest}
                equippedItemIds={equippedItemIds}
                targetFps={targetFps}
            />

            <group position={[manifest.worldAnchors.companion[0], 0.15, manifest.worldAnchors.companion[2]]} rotation={[0, -0.4, 0]}>
                <CompanionFigure3D
                    manifest={manifest}
                    visualState={visualState}
                    preset={preset}
                    equippedItemIds={equippedItemIds}
                    targetFps={targetFps}
                    onTap={() => onHotspotTap("lake_shore")}
                />
            </group>
        </group>
    );
}

const WORRY_EMBERS = [
    { x: -0.18, z: 0.08, speed: 0.45, phase: 0.0 },
    { x: 0.02, z: -0.06, speed: 0.52, phase: 1.4 },
    { x: 0.16, z: 0.05, speed: 0.48, phase: 2.5 },
    { x: -0.09, z: -0.1, speed: 0.58, phase: 3.7 },
    { x: 0.12, z: -0.02, speed: 0.5, phase: 4.9 },
    { x: -0.14, z: 0.12, speed: 0.44, phase: 0.8 },
];

export function WorryFire3D({
    manifest,
    lighting,
    visualState,
    preset,
    equippedItemIds,
    targetFps,
    particleScale,
    onHotspotTap,
}: JourneySceneProps) {
    const lightPreset = manifest.lighting3d[lighting];
    const flameRef = useRef<THREE.Mesh | null>(null);
    const pointLightRef = useRef<THREE.PointLight | null>(null);
    const emberRefs = useRef<Array<THREE.Mesh | null>>([]);
    const elapsedRef = useRef(0);
    const accumRef = useRef(0);

    const embers = useMemo(() => {
        if (particleScale <= 0) return [];
        return particleScale < 1 ? WORRY_EMBERS.slice(0, 3) : WORRY_EMBERS;
    }, [particleScale]);

    useFrame((_state, delta) => {
        const minStep = targetFps <= 30 ? 1 / 30 : 0;
        accumRef.current += Math.min(delta, 0.1);
        if (accumRef.current < minStep) return;
        elapsedRef.current += accumRef.current;
        accumRef.current = 0;
        const t = elapsedRef.current;
        const boost = visualState === "release_worry" ? 1.45 : 1.0;

        const flicker = Math.sin(t * 5.2) * 0.15;
        if (flameRef.current) {
            flameRef.current.scale.set(1 + flicker * 0.18, boost + flicker * 0.25, 1 + flicker * 0.18);
        }
        if (pointLightRef.current) {
            pointLightRef.current.intensity = 1.9 * boost + flicker;
        }
        for (let i = 0; i < embers.length; i++) {
            const mesh = emberRefs.current[i];
            if (!mesh) continue;
            const e = embers[i];
            const cycle = (t * e.speed * boost + e.phase) % 1;
            mesh.position.set(
                e.x + Math.sin(t * 1.9 + e.phase) * 0.1,
                0.28 + cycle * 2.1,
                e.z + Math.cos(t * 1.5 + e.phase) * 0.08
            );
            mesh.scale.setScalar((1 - cycle) * 0.9 + 0.15);
        }
    });

    return (
        <group>
            <color attach="background" args={["#0A0D1E"]} />
            <fog attach="fog" args={["#0A0D1E", 6, 16]} />
            <ambientLight color="#94A3B8" intensity={Math.max(0.3, lightPreset.ambientIntensity * 0.6)} />

            {/* Starlit meadow ground */}
            <mesh position={[0, 0, -0.5]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[7, 24]} />
                <meshStandardMaterial color="#181826" roughness={0.96} />
            </mesh>

            {/* Stone fire ring & ephemeral campfire */}
            <group position={[-0.95, 0, -0.85]} onClick={() => onHotspotTap("fire_pit")}>
                <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.58, 0.13, 8, 16]} />
                    <meshStandardMaterial color="#57534E" roughness={0.95} />
                </mesh>
                <pointLight ref={pointLightRef} position={[0, 0.65, 0.1]} color="#FB923C" intensity={1.9} distance={8} decay={2} />
                <mesh ref={flameRef} position={[0, 0.44, 0]}>
                    <coneGeometry args={[0.3, 0.72, 7]} />
                    <meshBasicMaterial color="#FB923C" />
                </mesh>
                <mesh position={[0, 0.34, 0]}>
                    <coneGeometry args={[0.16, 0.44, 7]} />
                    <meshBasicMaterial color="#FEF08A" />
                </mesh>
                {embers.map((seed, idx) => (
                    <mesh
                        key={idx}
                        ref={(el) => {
                            emberRefs.current[idx] = el;
                        }}
                        position={[seed.x, 0.4, seed.z]}
                    >
                        <sphereGeometry args={[0.03, 6, 6]} />
                        <meshBasicMaterial color="#FDBA74" />
                    </mesh>
                ))}
            </group>

            {/* Campfire log seat */}
            <mesh position={[1.35, 0.2, -0.25]} rotation={[0, -0.35, Math.PI / 2]}>
                <cylinderGeometry args={[0.2, 0.2, 1.25, 10]} />
                <meshStandardMaterial color="#4A3222" roughness={0.95} />
            </mesh>

            <BoutiqueProps3D
                manifest={manifest}
                equippedItemIds={equippedItemIds}
                targetFps={targetFps}
            />

            <group position={[manifest.worldAnchors.companion[0], 0.12, manifest.worldAnchors.companion[2]]} rotation={[0, -0.45, 0]}>
                <CompanionFigure3D
                    manifest={manifest}
                    visualState={visualState}
                    preset={preset}
                    equippedItemIds={equippedItemIds}
                    targetFps={targetFps}
                    onTap={() => onHotspotTap("fire_pit")}
                />
            </group>
        </group>
    );
}

export function SerenityGarden3D({
    manifest,
    lighting,
    visualState,
    preset,
    equippedItemIds,
    targetFps,
    onHotspotTap,
}: JourneySceneProps) {
    const lightPreset = manifest.lighting3d[lighting];
    const fernGroupRef = useRef<THREE.Group | null>(null);
    const elapsedRef = useRef(0);
    const accumRef = useRef(0);

    useFrame((_state, delta) => {
        const minStep = targetFps <= 30 ? 1 / 30 : 0;
        accumRef.current += Math.min(delta, 0.1);
        if (accumRef.current < minStep) return;
        elapsedRef.current += accumRef.current;
        accumRef.current = 0;
        const t = elapsedRef.current;
        if (fernGroupRef.current) {
            const amp = visualState === "listen" ? 0.1 : 0.045;
            fernGroupRef.current.rotation.z = Math.sin(t * 1.4) * amp;
        }
    });

    return (
        <group>
            <color attach="background" args={[lightPreset.fogColor]} />
            <fog attach="fog" args={[lightPreset.fogColor, 6, 16]} />
            <ambientLight color="#A7F3D0" intensity={lightPreset.ambientIntensity} />
            <directionalLight position={[2, 4, 2]} color={lightPreset.keyColor} intensity={lightPreset.keyIntensity} />

            {/* Mossy garden terrace */}
            <mesh position={[0, 0, -0.6]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[10, 8]} />
                <meshStandardMaterial color="#14532D" roughness={0.95} />
            </mesh>
            {/* Stepping stone path */}
            <mesh position={[-0.2, 0.02, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.42, 12]} />
                <meshStandardMaterial color="#94A3B8" roughness={0.9} />
            </mesh>
            <mesh position={[0.55, 0.02, -0.35]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.36, 12]} />
                <meshStandardMaterial color="#94A3B8" roughness={0.9} />
            </mesh>

            {/* Swaying fern bed */}
            <group ref={fernGroupRef} position={[-1.15, 0, -1.05]} onClick={() => onHotspotTap("fern_bed")}>
                <mesh position={[0, 0.45, 0]} rotation={[0.25, 0, 0.3]}>
                    <coneGeometry args={[0.28, 0.95, 5]} />
                    <meshStandardMaterial color="#10B981" roughness={0.8} />
                </mesh>
                <mesh position={[0.32, 0.38, 0.15]} rotation={[-0.2, 0.4, -0.35]}>
                    <coneGeometry args={[0.24, 0.8, 5]} />
                    <meshStandardMaterial color="#34D399" roughness={0.8} />
                </mesh>
                <mesh position={[-0.28, 0.36, 0.12]} rotation={[0.15, -0.5, 0.42]}>
                    <coneGeometry args={[0.22, 0.75, 5]} />
                    <meshStandardMaterial color="#059669" roughness={0.8} />
                </mesh>
            </group>

            {/* Garden timber bench */}
            <mesh position={[1.35, 0.32, -0.2]}>
                <boxGeometry args={[1.3, 0.12, 0.55]} />
                <meshStandardMaterial color="#6B4423" roughness={0.88} />
            </mesh>

            <BoutiqueProps3D
                manifest={manifest}
                equippedItemIds={equippedItemIds}
                targetFps={targetFps}
            />

            <group position={[manifest.worldAnchors.companion[0], 0.08, manifest.worldAnchors.companion[2]]} rotation={[0, -0.38, 0]}>
                <CompanionFigure3D
                    manifest={manifest}
                    visualState={visualState}
                    preset={preset}
                    equippedItemIds={equippedItemIds}
                    targetFps={targetFps}
                    onTap={() => onHotspotTap("fern_bed")}
                />
            </group>
        </group>
    );
}

export function RestingRoom3D({
    manifest,
    visualState,
    preset,
    equippedItemIds,
    targetFps,
    onHotspotTap,
}: JourneySceneProps) {
    return (
        <group>
            {/* Deliberately dim, ultra-low-stimulation palette */}
            <color attach="background" args={["#0B1024"]} />
            <fog attach="fog" args={["#0B1024", 5.5, 14]} />
            <ambientLight color="#A5B4FC" intensity={0.42} />
            <directionalLight position={[-1.4, 2.8, -1.5]} color="#C7D2FE" intensity={0.45} />

            {/* Soft muted floor & wall */}
            <mesh position={[0, 0, -0.5]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[9, 7]} />
                <meshStandardMaterial color="#1E1B3A" roughness={0.96} />
            </mesh>
            <mesh position={[0, 1.9, -2.4]}>
                <boxGeometry args={[9, 4, 0.14]} />
                <meshStandardMaterial color="#151833" roughness={0.96} />
            </mesh>

            {/* Dim moonlit arched nook window */}
            <group position={[-1.1, 1.5, -2.25]} onClick={() => onHotspotTap("window_nook")}>
                <mesh position={[0, 0, 0]}>
                    <planeGeometry args={[1.25, 1.5]} />
                    <meshBasicMaterial color="#1E2952" />
                </mesh>
                <mesh position={[0.18, 0.28, 0.02]}>
                    <circleGeometry args={[0.2, 16]} />
                    <meshBasicMaterial color="#E0E7FF" transparent opacity={0.72} />
                </mesh>
            </group>

            {/* Plush low cushion */}
            <mesh position={[1.35, 0.14, -0.2]}>
                <cylinderGeometry args={[0.68, 0.72, 0.26, 18]} />
                <meshStandardMaterial color="#312E81" roughness={0.95} />
            </mesh>

            <BoutiqueProps3D
                manifest={manifest}
                equippedItemIds={equippedItemIds}
                targetFps={targetFps}
            />

            <group position={[manifest.worldAnchors.companion[0], 0.05, manifest.worldAnchors.companion[2]]} rotation={[0, -0.32, 0]}>
                <CompanionFigure3D
                    manifest={manifest}
                    visualState={visualState}
                    preset={preset}
                    equippedItemIds={equippedItemIds}
                    targetFps={targetFps}
                    onTap={() => onHotspotTap("window_nook")}
                />
            </group>
        </group>
    );
}
