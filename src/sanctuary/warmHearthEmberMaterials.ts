/**
 * Warm Hearth Ember uses textured maps, while the Cozy Cabin runtime is unlit
 * baked color. Convert the keepsake to unlit warm diffuse so it stays bright
 * on device without adding scene lights that would wash out the cabin.
 */

import * as THREE from "three";
import { convertSanctuaryMaterialsToUnlit } from "./sanctuaryMaterials";

export const WARM_HEARTH_EMBER_UNLIT_LIFT = {
    minChannel: 0.92,
    warmR: 1.14,
    warmG: 1.05,
    warmB: 0.92,
    maxChannel: 1.3,
} as const;

function liftWarmChannel(value: number, warm: number): number {
    const raised = value < 0.85 ? Math.max(value, WARM_HEARTH_EMBER_UNLIT_LIFT.minChannel) : value;
    return Math.min(WARM_HEARTH_EMBER_UNLIT_LIFT.maxChannel, raised * warm);
}

export function brightenWarmHearthEmberUnlitMaterial(material: THREE.Material): THREE.Material {
    const basic = material as THREE.MeshBasicMaterial;
    if (!basic.isMeshBasicMaterial) return material;
    const color = basic.color ?? new THREE.Color(1, 1, 1);
    basic.color = new THREE.Color(
        liftWarmChannel(color.r, WARM_HEARTH_EMBER_UNLIT_LIFT.warmR),
        liftWarmChannel(color.g, WARM_HEARTH_EMBER_UNLIT_LIFT.warmG),
        liftWarmChannel(color.b, WARM_HEARTH_EMBER_UNLIT_LIFT.warmB)
    );
    basic.toneMapped = false;
    basic.needsUpdate = true;
    return basic;
}

export function calibrateWarmHearthEmberMaterialsForUnlitCabin(root: THREE.Object3D) {
    convertSanctuaryMaterialsToUnlit(root);
    root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = true;
        if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((entry) => brightenWarmHearthEmberUnlitMaterial(entry));
            return;
        }
        mesh.material = brightenWarmHearthEmberUnlitMaterial(mesh.material);
    });
}

export function disposeWarmHearthEmberRuntime(root: THREE.Object3D) {
    root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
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
