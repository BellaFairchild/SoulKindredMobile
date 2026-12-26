/**
 * Optional Gizmo cabin preview placement and Show/Hide state.
 * Default is OFF. Missing private assets stay hidden. Pip stays Coming Soon.
 */

import type { Vec3 } from "./sceneManifest";

export const GIZMO_DEFAULT_VISIBLE = false;
export const GIZMO_SPLOOT_SCALE = 2.6;

/** SK_rug bounds from cozy_cabin_baked_jpeg_v3.glb. The cabin rug has no pet bed. */
export const CABIN_RUG_BOUNDS = {
    minX: -2.4179883003234863,
    maxX: 2.66579270362854,
    minY: 0.05,
    maxY: 0.05,
    minZ: -1.2259817123413086,
    maxZ: 1.7571048736572266,
} as const;

/**
 * XL sploot on the open rug, in front of the armchair and clear of the
 * front-left round table. Camera stays on the approved Focus Hearth rig.
 */
export const GIZMO_CABIN_PLACEMENT = {
    position: [0.42, 0.05, 0.28] as Vec3,
    rotationY: Math.PI,
    scale: GIZMO_SPLOOT_SCALE,
    bedFree: true,
} as const;

export const COZY_PET_PIP = {
    id: "pip",
    name: "Pip",
    status: "coming-soon",
    active: false,
} as const;

export type GizmoCabinPreviewState = {
    sceneId: string;
    assetAvailable: boolean;
    showToggle: boolean;
    visible: boolean;
    scale: number;
    position: Vec3;
};

export function isGizmoCabinPreviewScene(sceneId: string): boolean {
    return sceneId === "companion_cabin" || sceneId === "cozy-cabin";
}

export function resolveGizmoCabinPreview(input: {
    sceneId: string;
    assetAvailable: boolean;
    visible: boolean;
}): GizmoCabinPreviewState {
    const cabin = isGizmoCabinPreviewScene(input.sceneId);
    const assetAvailable = Boolean(input.assetAvailable) && cabin;
    const showToggle = assetAvailable;
    const visible = showToggle && Boolean(input.visible);
    return {
        sceneId: input.sceneId,
        assetAvailable,
        showToggle,
        visible,
        scale: GIZMO_SPLOOT_SCALE,
        position: GIZMO_CABIN_PLACEMENT.position,
    };
}

export function shouldRenderGizmoInCabin(state: GizmoCabinPreviewState): boolean {
    return state.visible && state.assetAvailable && isGizmoCabinPreviewScene(state.sceneId);
}

export function toggleGizmoVisibility(state: GizmoCabinPreviewState): GizmoCabinPreviewState {
    if (!state.showToggle) {
        return { ...state, visible: false };
    }
    return { ...state, visible: !state.visible };
}
