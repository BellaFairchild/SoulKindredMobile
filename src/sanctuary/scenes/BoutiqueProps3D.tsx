/**
 * Equipped Earned-Only Boutique 3D Props (Mission M17).
 *
 * Mounts unlocked & equipped `room_decor` and `sanctuary_ambient` items from
 * `BOUTIQUE_CATALOG` cleanly into `manifest.worldAnchors.boutiqueProps` anchors
 * using lightweight stylized meshes (<= 6 extra draw calls total when all equipped).
 */

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import type { SceneManifest } from "../sceneManifest";

type Props = {
    manifest: SceneManifest;
    equippedItemIds?: readonly string[];
    targetFps: 30 | 60;
};

export function BoutiqueProps3D({ manifest, equippedItemIds = [], targetFps }: Props) {
    const anchors = manifest.worldAnchors.boutiqueProps ?? {};
    const mantelPos = anchors.hearth_mantel ?? [-1.75, 1.58, -1.3];
    const tablePos = anchors.side_table ?? [0.45, 0.58, 0.15];
    const sillPos = anchors.window_sill ?? [0.15, 1.15, -2.15];

    const hasLantern = equippedItemIds.includes("lantern_amber");
    const hasKettle = equippedItemIds.includes("tea_kettle_clay");
    const hasFireflyJar = equippedItemIds.includes("firefly_jar");
    const hasRainChime = equippedItemIds.includes("rain_chime_copper");

    const fireflyRef = useRef<THREE.Mesh | null>(null);
    const chimeGroupRef = useRef<THREE.Group | null>(null);
    const elapsedRef = useRef(0);
    const accumRef = useRef(0);

    useFrame((_state, delta) => {
        if (!hasFireflyJar && !hasRainChime) return;
        const minStep = targetFps <= 30 ? 1 / 30 : 0;
        accumRef.current += Math.min(delta, 0.1);
        if (accumRef.current < minStep) return;
        elapsedRef.current += accumRef.current;
        accumRef.current = 0;
        const t = elapsedRef.current;

        if (fireflyRef.current) {
            fireflyRef.current.position.set(
                Math.sin(t * 2.1) * 0.04,
                0.11 + Math.cos(t * 2.7) * 0.035,
                Math.cos(t * 1.9) * 0.04
            );
        }
        if (chimeGroupRef.current) {
            chimeGroupRef.current.rotation.z = Math.sin(t * 1.5) * 0.08;
        }
    });

    if (!hasLantern && !hasKettle && !hasFireflyJar && !hasRainChime) {
        return null;
    }

    return (
        <group>
            {/* Amber Hearth Lantern */}
            {hasLantern && (
                <group position={[mantelPos[0] + 0.42, mantelPos[1], mantelPos[2]]}>
                    <mesh position={[0, 0.12, 0]}>
                        <cylinderGeometry args={[0.085, 0.095, 0.22, 8]} />
                        <meshBasicMaterial color="#FBBF24" transparent opacity={0.85} />
                    </mesh>
                    <mesh position={[0, 0.25, 0]}>
                        <coneGeometry args={[0.11, 0.08, 8]} />
                        <meshStandardMaterial color="#451A03" roughness={0.6} />
                    </mesh>
                </group>
            )}

            {/* Clay Matcha Kettle */}
            {hasKettle && (
                <group position={[tablePos[0] - 0.12, tablePos[1], tablePos[2] - 0.06]}>
                    <mesh position={[0, 0.09, 0]}>
                        <sphereGeometry args={[0.11, 12, 10]} />
                        <meshStandardMaterial color="#B45309" roughness={0.78} />
                    </mesh>
                    <mesh position={[0, 0.19, 0]}>
                        <cylinderGeometry args={[0.045, 0.055, 0.03, 10]} />
                        <meshStandardMaterial color="#78350F" roughness={0.7} />
                    </mesh>
                </group>
            )}

            {/* Twilight Firefly Jar */}
            {hasFireflyJar && (
                <group position={[sillPos[0] - 0.45, sillPos[1], sillPos[2]]}>
                    <mesh position={[0, 0.11, 0]}>
                        <cylinderGeometry args={[0.075, 0.08, 0.2, 10]} />
                        <meshBasicMaterial color="#38BDF8" transparent opacity={0.38} />
                    </mesh>
                    <mesh ref={fireflyRef} position={[0, 0.11, 0]}>
                        <sphereGeometry args={[0.024, 6, 6]} />
                        <meshBasicMaterial color="#FEF08A" />
                    </mesh>
                </group>
            )}

            {/* Copper Rain Chime */}
            {hasRainChime && (
                <group
                    ref={chimeGroupRef}
                    position={[sillPos[0] + 0.52, sillPos[1] + 0.92, sillPos[2] + 0.12]}
                >
                    <mesh position={[0, 0, 0]}>
                        <torusGeometry args={[0.07, 0.014, 6, 12]} />
                        <meshStandardMaterial color="#C2410C" roughness={0.45} metalness={0.5} />
                    </mesh>
                    <mesh position={[-0.035, -0.18, 0]}>
                        <cylinderGeometry args={[0.01, 0.01, 0.28, 6]} />
                        <meshStandardMaterial color="#FB923C" roughness={0.4} metalness={0.6} />
                    </mesh>
                    <mesh position={[0.035, -0.22, 0]}>
                        <cylinderGeometry args={[0.01, 0.01, 0.34, 6]} />
                        <meshStandardMaterial color="#C4B5FD" roughness={0.4} metalness={0.5} />
                    </mesh>
                </group>
            )}
        </group>
    );
}
