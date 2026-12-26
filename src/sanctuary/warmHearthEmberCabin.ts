/**
 * Account-backed Warm Hearth Ember display on the approved Cabin mantel.
 * Canonical keepsake id is `warm_ember_ash`. The client never awards or equips it.
 */

import {
    CABIN_EMBER_FADE_Y,
    CABIN_FIREPLACE_NODE,
    CABIN_FLAME_NODE,
    CABIN_HEARTH_GLOW_POSITION,
    CABIN_HEARTH_GLOW_RADIUS,
} from "./cabinFireplaceMotion";
import type { Vec3 } from "./sceneManifest";

export const WARM_HEARTH_EMBER_KEEPSAKE_ID = "warm_ember_ash";
export const WARM_HEARTH_EMBER_DISPLAY_NAME = "Warm Hearth Ember";
export const WARM_HEARTH_EMBER_SCALE = 1;

/** Flame card top from cozy_cabin_baked_jpeg_v3.glb. */
export const CABIN_FLAME_MAX_Y = 1.3043500185012817;

/**
 * Top surface of the rustic timber mantel on SK_fireplace, measured from
 * cozy_cabin_baked_jpeg_v3.glb. The fireplace mesh itself stays still.
 */
export const CABIN_MANTEL_SHELF_BOUNDS = {
    node: CABIN_FIREPLACE_NODE,
    minX: -1.4262442588806152,
    maxX: -0.38753587007522583,
    minY: 1.7436573505401611,
    maxY: 1.7688363790512085,
    minZ: -3.5079174041748047,
    maxZ: -2.802182674407959,
} as const;

export const WARM_HEARTH_EMBER_PLACEMENT = {
    position: [
        (CABIN_MANTEL_SHELF_BOUNDS.minX + CABIN_MANTEL_SHELF_BOUNDS.maxX) / 2,
        CABIN_MANTEL_SHELF_BOUNDS.maxY,
        (CABIN_MANTEL_SHELF_BOUNDS.minZ + CABIN_MANTEL_SHELF_BOUNDS.maxZ) / 2,
    ] as Vec3,
    rotationY: 0,
    scale: WARM_HEARTH_EMBER_SCALE,
} as const;

export type WarmHearthEmberKeepsakeRecord = {
    id: string;
    earned?: boolean;
    equipped?: boolean;
};

export type WarmHearthEmberAccountSnapshot = {
    signedInUserId?: string | null;
    hubUserId?: string | null;
    keepsakes?: readonly WarmHearthEmberKeepsakeRecord[] | null;
};

export type WarmHearthEmberCabinState = {
    sceneId: string;
    owned: boolean;
    displayed: boolean;
    assetAvailable: boolean;
    visible: boolean;
    keepsakeId: typeof WARM_HEARTH_EMBER_KEEPSAKE_ID;
    position: Vec3;
};

export function isWarmHearthEmberCabinScene(sceneId: string): boolean {
    return sceneId === "companion_cabin" || sceneId === "cozy-cabin";
}

export function accountOwnsWarmHearthEmber(
    snapshot: WarmHearthEmberAccountSnapshot
): boolean {
    const signedInUserId = snapshot.signedInUserId?.trim() || null;
    const hubUserId = snapshot.hubUserId?.trim() || null;
    if (!signedInUserId || !hubUserId || signedInUserId !== hubUserId) {
        return false;
    }
    const record = snapshot.keepsakes?.find(
        (entry) => entry.id === WARM_HEARTH_EMBER_KEEPSAKE_ID
    );
    return Boolean(record?.earned);
}

export function accountDisplaysWarmHearthEmber(
    snapshot: WarmHearthEmberAccountSnapshot
): boolean {
    if (!accountOwnsWarmHearthEmber(snapshot)) return false;
    const record = snapshot.keepsakes?.find(
        (entry) => entry.id === WARM_HEARTH_EMBER_KEEPSAKE_ID
    );
    // Canonical keepsakes currently display when earned. If a later equipped
    // flag is present, honor an explicit put-away state.
    return record?.equipped !== false;
}

export function resolveWarmHearthEmberCabinDisplay(input: {
    sceneId: string;
    assetAvailable: boolean;
    account: WarmHearthEmberAccountSnapshot;
}): WarmHearthEmberCabinState {
    const cabin = isWarmHearthEmberCabinScene(input.sceneId);
    const owned = cabin && accountOwnsWarmHearthEmber(input.account);
    const displayed = cabin && accountDisplaysWarmHearthEmber(input.account);
    const assetAvailable = Boolean(input.assetAvailable) && cabin;
    return {
        sceneId: input.sceneId,
        owned,
        displayed,
        assetAvailable,
        visible: displayed && assetAvailable,
        keepsakeId: WARM_HEARTH_EMBER_KEEPSAKE_ID,
        position: WARM_HEARTH_EMBER_PLACEMENT.position,
    };
}

export function shouldRenderWarmHearthEmberInCabin(
    state: WarmHearthEmberCabinState
): boolean {
    return (
        state.visible &&
        state.owned &&
        state.displayed &&
        state.assetAvailable &&
        isWarmHearthEmberCabinScene(state.sceneId)
    );
}

export function isWarmHearthEmberClearOfLivingFire(
    position: Vec3 = WARM_HEARTH_EMBER_PLACEMENT.position
): boolean {
    const glowTop = CABIN_HEARTH_GLOW_POSITION[1] + CABIN_HEARTH_GLOW_RADIUS;
    return (
        position[1] > CABIN_MANTEL_SHELF_BOUNDS.minY - 0.001 &&
        position[1] >= CABIN_MANTEL_SHELF_BOUNDS.maxY - 0.001 &&
        position[1] > CABIN_FLAME_MAX_Y + 0.3 &&
        position[1] > CABIN_EMBER_FADE_Y + 0.5 &&
        position[1] > glowTop + 0.5 &&
        position[0] >= CABIN_MANTEL_SHELF_BOUNDS.minX &&
        position[0] <= CABIN_MANTEL_SHELF_BOUNDS.maxX &&
        position[2] >= CABIN_MANTEL_SHELF_BOUNDS.minZ &&
        position[2] <= CABIN_MANTEL_SHELF_BOUNDS.maxZ
    );
}

export function cabinMantelKeepsFireplaceStill(): {
    fireplaceNode: typeof CABIN_FIREPLACE_NODE;
    flameNode: typeof CABIN_FLAME_NODE;
    movesFireplace: false;
} {
    return {
        fireplaceNode: CABIN_FIREPLACE_NODE,
        flameNode: CABIN_FLAME_NODE,
        movesFireplace: false,
    };
}
