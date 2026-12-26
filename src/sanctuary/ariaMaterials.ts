/**
 * Aria uses textured maps, while the Cozy Cabin runtime is unlit baked color.
 * Convert Aria to unlit warm diffuse so the seated rig stays bright on device
 * without adding scene lights. SkinnedMesh bindings stay intact.
 */

import * as THREE from "three";
import { convertSanctuaryMaterialsToUnlit } from "./sanctuaryMaterials";

export const ARIA_WARM_UNLIT_LIFT = {
    minChannel: 0.92,
    warmR: 1.1,
    warmG: 1.03,
    warmB: 0.95,
    maxChannel: 1.28,
} as const;

function liftWarmChannel(value: number, warm: number): number {
    const raised = value < 0.85 ? Math.max(value, ARIA_WARM_UNLIT_LIFT.minChannel) : value;
    return Math.min(ARIA_WARM_UNLIT_LIFT.maxChannel, raised * warm);
}

export function brightenAriaUnlitMaterial(material: THREE.Material): THREE.Material {
    const basic = material as THREE.MeshBasicMaterial;
    if (!basic.isMeshBasicMaterial) return material;
    const color = basic.color ?? new THREE.Color(1, 1, 1);
    basic.color = new THREE.Color(
        liftWarmChannel(color.r, ARIA_WARM_UNLIT_LIFT.warmR),
        liftWarmChannel(color.g, ARIA_WARM_UNLIT_LIFT.warmG),
        liftWarmChannel(color.b, ARIA_WARM_UNLIT_LIFT.warmB)
    );
    basic.toneMapped = false;
    basic.needsUpdate = true;
    return basic;
}

export function calibrateAriaMaterialsForUnlitCabin(root: THREE.Object3D) {
    convertSanctuaryMaterialsToUnlit(root);
    root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        const skinned = mesh as THREE.SkinnedMesh;
        mesh.frustumCulled = skinned.isSkinnedMesh ? false : true;
        if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((entry) => brightenAriaUnlitMaterial(entry));
            return;
        }
        mesh.material = brightenAriaUnlitMaterial(mesh.material);
    });
}

export function disposeAriaRuntime(root: THREE.Object3D) {
    root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const skinned = mesh as THREE.SkinnedMesh;
        if (skinned.isSkinnedMesh) {
            skinned.skeleton?.dispose();
        }
        const material = mesh.material;
        if (!material) return;
        const materials = Array.isArray(material) ? material : [material];
        for (const entry of materials) {
            const mapped = entry as THREE.MeshBasicMaterial;
            mapped.map?.dispose();
            mapped.dispose();
        }
    });
}
