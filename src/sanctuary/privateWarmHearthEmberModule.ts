/**
 * Runtime lookup for the optional private Warm Hearth Ember GLB.
 * Metro maps `soulkindred-private-warm-hearth-ember` to the local file or a null stub.
 */

export function resolvePrivateWarmHearthEmberGlbModule(): number | null {
    try {
        const loaded = require("soulkindred-private-warm-hearth-ember") as unknown;
        return typeof loaded === "number" ? loaded : null;
    } catch {
        return null;
    }
}

export function isPrivateWarmHearthEmberAssetAvailable(): boolean {
    return resolvePrivateWarmHearthEmberGlbModule() != null;
}
