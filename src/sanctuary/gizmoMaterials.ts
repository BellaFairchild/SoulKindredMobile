/**
 * Gizmo uses PBR maps, while the Cozy Cabin runtime is unlit baked color.
 * Convert Gizmo to unlit warm diffuse so the Frenchie stays bright on device
 * without adding scene lights that would wash out the cabin.
 */

import * as THREE from "three";
import { convertSanctuaryMaterialsToUnlit } from "./sanctuaryMaterials";

export const GIZMO_WARM_UNLIT_LIFT = {
    minChannel: 0.92,
    warmR: 1.12,
    warmG: 1.04,
    warmB: 0.94,
    maxChannel: 1.28,
} as const;

function liftWarmChannel(value: number, warm: number): number {
    const raised = value < 0.85 ? Math.max(value, GIZMO_WARM_UNLIT_LIFT.minChannel) : value;
    return Math.min(GIZMO_WARM_UNLIT_LIFT.maxChannel, raised * warm);
}

export function brightenGizmoUnlitMaterial(material: THREE.Material): THREE.Material {
    const basic = material as THREE.MeshBasicMaterial;
    if (!basic.isMeshBasicMaterial) return material;
    const color = basic.color ?? new THREE.Color(1, 1, 1);
    basic.color = new THREE.Color(
        liftWarmChannel(color.r, GIZMO_WARM_UNLIT_LIFT.warmR),
        liftWarmChannel(color.g, GIZMO_WARM_UNLIT_LIFT.warmG),
        liftWarmChannel(color.b, GIZMO_WARM_UNLIT_LIFT.warmB)
    );
    basic.toneMapped = false;
    basic.needsUpdate = true;
    return basic;
}

export function calibrateGizmoMaterialsForUnlitCabin(root: THREE.Object3D) {
    convertSanctuaryMaterialsToUnlit(root);
    root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = true;
        if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((entry) => brightenGizmoUnlitMaterial(entry));
            return;
        }
        mesh.material = brightenGizmoUnlitMaterial(mesh.material);
    });
}

export function disposeGizmoRuntime(root: THREE.Object3D) {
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
