import * as THREE from "three";

function emissiveTint(lit: THREE.MeshStandardMaterial): THREE.Color {
    const intensity = Number.isFinite(lit.emissiveIntensity) ? lit.emissiveIntensity : 1;
    if (lit.emissive) {
        return lit.emissive.clone().multiplyScalar(intensity);
    }
    return new THREE.Color(intensity, intensity, intensity);
}

function isNonBlack(color: THREE.Color | undefined): boolean {
    return Boolean(color && (color.r > 0 || color.g > 0 || color.b > 0));
}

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
    const baseMap = lit.map ?? null;
    const emissiveMap = lit.emissiveMap ?? null;
    const keepBaseAlpha = Boolean(
        baseMap && material.transparent && emissiveMap && baseMap !== emissiveMap
    );
    const map = keepBaseAlpha ? baseMap : emissiveMap ?? baseMap;
    const emissiveOnlyBake = Boolean(emissiveMap && !baseMap);
    const color = emissiveOnlyBake
        ? emissiveTint(lit)
        : map
          ? lit.color?.clone() ?? new THREE.Color(1, 1, 1)
          : isNonBlack(lit.emissive)
            ? emissiveTint(lit)
            : lit.color?.clone() ?? new THREE.Color(1, 1, 1);

    const unlit = new THREE.MeshBasicMaterial({
        map: map ?? undefined,
        color,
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
            mesh.material = mesh.material.map((entry) => toUnlitSanctuaryMaterial(entry));
            return;
        }
        mesh.material = toUnlitSanctuaryMaterial(mesh.material);
    });
}
