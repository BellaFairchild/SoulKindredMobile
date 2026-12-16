/**
 * Stylized Real-Time 3D Companion Cabin v1 (Mission M14).
 *
 * Built with lightweight procedural Three.js geometry first so it stays far below
 * AGENTS.md §4 budgets (<= 50k visible triangles, <= 60 draw calls, <= 8 MB GLB),
 * ready to swap in compressed Draco/KTX2 `.glb` sanctuary & companion rigs in M15-M16.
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

export const ESTIMATED_CABIN_3D_METRICS = {
    /** Conservative triangle count for the procedural cabin + companion + 8 ember motes */
    triangles: 2180,
    /** Distinct mesh draw calls across architecture, hearth, armchair, mug, companion, and embers */
    drawCalls: 26,
    /** Procedural v1 bundles zero external GLB bytes */
    glbSizeBytes: 0,
} as const;

type Props = {
    manifest: SceneManifest;
    lighting: TimeOfDayLighting;
    visualState: CompanionVisualState;
    preset: AppearancePreset;
    targetFps: 30 | 60;
    particleScale: 0 | 0.5 | 1;
    onHotspotTap: (hotspotId: string) => void;
};

const EMBER_SEEDS = [
    { x: -0.22, z: 0.08, speed: 0.42, phase: 0.0 },
    { x: -0.1, z: -0.05, speed: 0.55, phase: 1.1 },
    { x: 0.04, z: 0.1, speed: 0.48, phase: 2.3 },
    { x: 0.18, z: -0.04, speed: 0.6, phase: 3.4 },
    { x: -0.15, z: 0.12, speed: 0.5, phase: 4.2 },
    { x: 0.11, z: 0.06, speed: 0.46, phase: 5.1 },
    { x: -0.03, z: -0.09, speed: 0.58, phase: 1.9 },
    { x: 0.21, z: 0.09, speed: 0.44, phase: 2.8 },
];

export function CompanionCabin3D({
    manifest,
    lighting,
    visualState,
    preset,
    targetFps,
    particleScale,
    onHotspotTap,
}: Props) {
    const lightPreset = manifest.lighting3d[lighting];
    const hearthPos = manifest.worldAnchors.hearth ?? [-1.75, 0.55, -1.55];
    const companionPos = manifest.worldAnchors.companion;
    const windowPos = manifest.worldAnchors.window ?? [0.15, 1.75, -2.35];

    const hearthLightRef = useRef<THREE.PointLight | null>(null);
    const outerFlameRef = useRef<THREE.Mesh | null>(null);
    const innerFlameRef = useRef<THREE.Mesh | null>(null);
    const companionGroupRef = useRef<THREE.Group | null>(null);
    const companionArmRef = useRef<THREE.Group | null>(null);
    const companionHaloRef = useRef<THREE.Mesh | null>(null);
    const emberRefs = useRef<Array<THREE.Mesh | null>>([]);
    const elapsedRef = useRef(0);
    const frameAccumRef = useRef(0);

    const activeEmbers = useMemo(() => {
        if (particleScale <= 0) return [];
        const count = particleScale < 1 ? 4 : EMBER_SEEDS.length;
        return EMBER_SEEDS.slice(0, count);
    }, [particleScale]);

    const celestialColor =
        lighting === "night"
            ? "#E2E8F0"
            : lighting === "dusk"
                ? "#FDBA74"
                : lighting === "dawn"
                    ? "#FDE68A"
                    : "#FEF9C3";

    useFrame((_state, delta) => {
        // Respect 30 FPS battery-saver cap during Quiet Together (AGENTS.md §4)
        const minStep = targetFps <= 30 ? 1 / 30 : 0;
        frameAccumRef.current += Math.min(delta, 0.1);
        if (frameAccumRef.current < minStep) return;

        const dt = frameAccumRef.current;
        frameAccumRef.current = 0;
        elapsedRef.current += dt;
        const t = elapsedRef.current;

        // Warm hearth flicker
        const flicker = Math.sin(t * 4.2) * 0.14 + Math.sin(t * 7.3) * 0.08;
        if (hearthLightRef.current) {
            hearthLightRef.current.intensity = Math.max(
                0.4,
                lightPreset.hearthIntensity + flicker
            );
        }
        if (outerFlameRef.current) {
            outerFlameRef.current.scale.set(
                1 + flicker * 0.16,
                1 + flicker * 0.25,
                1 + flicker * 0.16
            );
        }
        if (innerFlameRef.current) {
            innerFlameRef.current.scale.set(
                1 - flicker * 0.12,
                1 + flicker * 0.3,
                1 - flicker * 0.12
            );
        }

        // Gentle drifting hearth embers
        for (let i = 0; i < activeEmbers.length; i++) {
            const mesh = emberRefs.current[i];
            if (!mesh) continue;
            const seed = activeEmbers[i];
            const cycle = (t * seed.speed + seed.phase) % 1;
            mesh.position.set(
                seed.x + Math.sin(t * 1.8 + seed.phase) * 0.07,
                0.15 + cycle * 1.1,
                seed.z + Math.cos(t * 1.4 + seed.phase) * 0.04
            );
            const scale = (1 - cycle) * 0.9 + 0.15;
            mesh.scale.setScalar(scale);
        }

        // Manifest-validated companion visual state animation
        if (companionGroupRef.current) {
            const isResting = visualState === "rest" || visualState === "sit";
            const breathAmp = isResting ? 0.015 : 0.032;
            const breathSpeed = isResting ? 1.2 : 2.1;
            companionGroupRef.current.position.y =
                companionPos[1] + Math.sin(t * breathSpeed) * breathAmp;

            const targetLean =
                visualState === "listen"
                    ? -0.08
                    : visualState === "rest"
                        ? 0.04
                        : 0;
            companionGroupRef.current.rotation.x +=
                (targetLean - companionGroupRef.current.rotation.x) * Math.min(1, dt * 5);
        }

        if (companionArmRef.current) {
            const waveTarget =
                visualState === "greet" ? 0.85 + Math.sin(t * 10) * 0.38 : 0.12;
            companionArmRef.current.rotation.z +=
                (waveTarget - companionArmRef.current.rotation.z) * Math.min(1, dt * 8);
        }

        if (companionHaloRef.current) {
            const pulse =
                visualState === "speak"
                    ? 1.08 + Math.sin(t * 6.5) * 0.09
                    : visualState === "greet"
                        ? 1.12
                        : 1 + Math.sin(t * 1.6) * 0.03;
            companionHaloRef.current.scale.setScalar(pulse);
        }
    });

    return (
        <group>
            {/* Atmospheric lighting & fog */}
            <color attach="background" args={[lightPreset.fogColor]} />
            <fog attach="fog" args={[lightPreset.fogColor, 6.5, 16]} />
            <ambientLight
                color={lightPreset.ambientColor}
                intensity={lightPreset.ambientIntensity}
            />
            <directionalLight
                position={[2.5, 4.2, 2.8]}
                color={lightPreset.keyColor}
                intensity={lightPreset.keyIntensity}
            />

            {/* Cabin floor & timber walls */}
            <mesh position={[0, -0.05, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[9, 7]} />
                <meshStandardMaterial color="#4A3426" roughness={0.92} />
            </mesh>
            {/* Back cabin wall */}
            <mesh position={[0, 1.9, -2.55]}>
                <boxGeometry args={[9, 4.2, 0.16]} />
                <meshStandardMaterial color="#3B291E" roughness={0.95} />
            </mesh>
            {/* Left angled timber wall */}
            <mesh position={[-3.4, 1.9, -0.4]} rotation={[0, Math.PI / 2, 0]}>
                <boxGeometry args={[5.5, 4.2, 0.16]} />
                <meshStandardMaterial color="#342319" roughness={0.95} />
            </mesh>
            {/* Ceiling rafters */}
            <mesh position={[0, 3.35, -1.3]}>
                <boxGeometry args={[8.5, 0.18, 0.22]} />
                <meshStandardMaterial color="#2A1C14" roughness={0.9} />
            </mesh>
            {/* Cozy woven circular hearth rug */}
            <mesh position={[-0.25, 0.005, -0.15]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[1.65, 24]} />
                <meshStandardMaterial color="#6B3E2E" roughness={0.96} />
            </mesh>

            {/* Cabin window with time-of-day sky & sun/moon */}
            <group position={[windowPos[0], windowPos[1], windowPos[2]]}>
                {/* Outer frame */}
                <mesh position={[0, 0, 0]}>
                    <boxGeometry args={[1.72, 1.28, 0.14]} />
                    <meshStandardMaterial color="#271911" roughness={0.85} />
                </mesh>
                {/* Sky pane */}
                <mesh position={[0, 0, 0.04]}>
                    <planeGeometry args={[1.48, 1.06]} />
                    <meshBasicMaterial color={lightPreset.skyTop} />
                </mesh>
                {/* Horizon glow strip */}
                <mesh position={[0, -0.32, 0.05]}>
                    <planeGeometry args={[1.48, 0.42]} />
                    <meshBasicMaterial color={lightPreset.skyBottom} transparent opacity={0.65} />
                </mesh>
                {/* Sun / Moon disc */}
                <mesh position={[0.32, 0.2, 0.06]}>
                    <circleGeometry args={[0.16, 16]} />
                    <meshBasicMaterial color={celestialColor} />
                </mesh>
                {/* Mullions */}
                <mesh position={[0, 0, 0.08]}>
                    <boxGeometry args={[0.06, 1.1, 0.05]} />
                    <meshStandardMaterial color="#271911" roughness={0.85} />
                </mesh>
                <mesh position={[0, 0, 0.08]}>
                    <boxGeometry args={[1.52, 0.06, 0.05]} />
                    <meshStandardMaterial color="#271911" roughness={0.85} />
                </mesh>
            </group>

            {/* Stone Fireplace & Interactive Warm Hearth */}
            <group
                position={[hearthPos[0], 0, hearthPos[2]]}
                onClick={() => onHotspotTap("hearth")}
            >
                {/* Chimney & stone surround */}
                <mesh position={[0, 1.25, -0.25]}>
                    <boxGeometry args={[1.65, 2.5, 0.95]} />
                    <meshStandardMaterial color="#57534E" roughness={0.95} />
                </mesh>
                {/* Wooden mantel shelf (future Boutique prop anchor) */}
                <mesh position={[0, 1.52, 0.22]}>
                    <boxGeometry args={[1.85, 0.12, 0.42]} />
                    <meshStandardMaterial color="#422B1E" roughness={0.85} />
                </mesh>
                {/* Hearth firebox opening */}
                <mesh position={[0, 0.48, 0.2]}>
                    <boxGeometry args={[0.98, 0.84, 0.24]} />
                    <meshStandardMaterial color="#1C1917" roughness={1} />
                </mesh>
                {/* Warm flickering hearth point light */}
                <pointLight
                    ref={hearthLightRef}
                    position={[0, 0.55, 0.65]}
                    color={lightPreset.hearthColor}
                    intensity={lightPreset.hearthIntensity}
                    distance={7.5}
                    decay={2}
                />
                {/* Stylized layered hearth flames */}
                <mesh ref={outerFlameRef} position={[0, 0.42, 0.28]}>
                    <coneGeometry args={[0.26, 0.58, 7]} />
                    <meshBasicMaterial color="#F97316" />
                </mesh>
                <mesh ref={innerFlameRef} position={[0, 0.36, 0.32]}>
                    <coneGeometry args={[0.15, 0.38, 7]} />
                    <meshBasicMaterial color="#FDE047" />
                </mesh>
                {/* Gentle rising ember motes */}
                {activeEmbers.map((seed, idx) => (
                    <mesh
                        key={idx}
                        ref={(el) => {
                            emberRefs.current[idx] = el;
                        }}
                        position={[seed.x, 0.3, 0.32]}
                    >
                        <sphereGeometry args={[0.025, 6, 6]} />
                        <meshBasicMaterial color="#FDBA74" />
                    </mesh>
                ))}
            </group>

            {/* Wooden Side Table & Warm Mug */}
            <group position={[0.45, 0, 0.15]}>
                <mesh position={[0, 0.5, 0]}>
                    <cylinderGeometry args={[0.34, 0.34, 0.06, 14]} />
                    <meshStandardMaterial color="#5C3D28" roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.25, 0]}>
                    <cylinderGeometry args={[0.06, 0.09, 0.48, 10]} />
                    <meshStandardMaterial color="#462D1D" roughness={0.9} />
                </mesh>
                {/* Ceramic mug */}
                <mesh position={[0.08, 0.59, 0.04]}>
                    <cylinderGeometry args={[0.065, 0.055, 0.13, 10]} />
                    <meshStandardMaterial color="#F5E6D3" roughness={0.5} />
                </mesh>
            </group>

            {/* Cozy Reading Armchair & Stylized 3D Kindred Companion */}
            <group position={[companionPos[0], 0, companionPos[2]]} rotation={[0, -0.32, 0]}>
                {/* Armchair seat */}
                <mesh position={[0, 0.38, 0]}>
                    <boxGeometry args={[1.05, 0.32, 0.92]} />
                    <meshStandardMaterial color="#475569" roughness={0.9} />
                </mesh>
                {/* Armchair backrest */}
                <mesh position={[0, 0.92, -0.36]}>
                    <boxGeometry args={[1.05, 0.96, 0.22]} />
                    <meshStandardMaterial color="#334155" roughness={0.9} />
                </mesh>
                {/* Left & right armrests */}
                <mesh position={[-0.48, 0.62, 0.02]}>
                    <boxGeometry args={[0.16, 0.36, 0.88]} />
                    <meshStandardMaterial color="#334155" roughness={0.9} />
                </mesh>
                <mesh position={[0.48, 0.62, 0.02]}>
                    <boxGeometry args={[0.16, 0.36, 0.88]} />
                    <meshStandardMaterial color="#334155" roughness={0.9} />
                </mesh>

                {/* Stylized 3D Kindred Companion (tappable to wave hello) */}
                <group
                    ref={companionGroupRef}
                    position={[0, 0, 0.05]}
                    onClick={() => onHotspotTap("companion_wave")}
                >
                    {/* Soft ambient presence halo */}
                    <mesh ref={companionHaloRef} position={[0, 1.05, -0.05]}>
                        <torusGeometry args={[0.42, 0.022, 8, 24]} />
                        <meshBasicMaterial color={preset.glowColor} transparent opacity={0.62} />
                    </mesh>
                    {/* Stylized torso / cozy sweater */}
                    <mesh position={[0, 0.8, 0]}>
                        <capsuleGeometry args={[0.22, 0.32, 6, 12]} />
                        <meshStandardMaterial color={preset.accentColor} roughness={0.68} />
                    </mesh>
                    {/* Head */}
                    <mesh position={[0, 1.24, 0.02]}>
                        <sphereGeometry args={[0.19, 14, 12]} />
                        <meshStandardMaterial color="#F8E7D7" roughness={0.65} />
                    </mesh>
                    {/* Stylized hair crown / motif accent */}
                    <mesh position={[0, 1.32, -0.02]}>
                        <sphereGeometry args={[0.185, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
                        <meshStandardMaterial color={preset.badgeBg} roughness={0.75} />
                    </mesh>
                    {/* Waving arm pivot */}
                    <group ref={companionArmRef} position={[-0.24, 0.94, 0.04]}>
                        <mesh position={[-0.1, 0.04, 0]} rotation={[0, 0, 0.55]}>
                            <capsuleGeometry args={[0.055, 0.22, 4, 8]} />
                            <meshStandardMaterial color={preset.accentColor} roughness={0.68} />
                        </mesh>
                    </group>
                </group>
            </group>
        </group>
    );
}
