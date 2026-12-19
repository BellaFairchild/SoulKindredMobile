import * as THREE from "three";

/**
 * Journey GLBs ship baked lighting on MeshStandardMaterial (often with emissive
 * maps and omitted metallicFactor). Convert those surfaces to unlit so the
 * authored bake is shown as-is, including the Reflection Lake water plane.
 */
export function toUnlitSanctuaryMaterial(material: THREE.Material): THREE.Material {
    const basic = material as THREE.MeshBasicMaterial;
    if (basic.isMeshBasicMaterial) {
        basic.toneMapped = false;
        return basic;
    }

    const lit = material as THREE.MeshStandardMaterial;
    const map = lit.map ?? lit.emissiveMap ?? null;
    const unlit = new THREE.MeshBasicMaterial({
        map: map ?? undefined,
        color: map ? 0xffffff : lit.emissive?.getHex() ?? lit.color?.getHex() ?? 0xffffff,
        transparent: material.transparent,
        opacity: material.opacity,
        alphaTest: material.alphaTest,
        side: material.side,
        depthWrite: material.depthWrite,
        depthTest: material.depthTest,
    });
    unlit.name = material.name;
    unlit.toneMapped = false;
    material.dispose();
    return unlit;
}

export function convertSanctuaryMaterialsToUnlit(root: THREE.Object3D) {
    root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((material) => toUnlitSanctuaryMaterial(material));
            return;
        }
        mesh.material = toUnlitSanctuaryMaterial(mesh.material);
    });
}
