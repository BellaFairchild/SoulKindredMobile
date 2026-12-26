/**
 * Runtime lookup for the optional private Aria cabin GLB.
 * Metro maps `soulkindred-private-aria-cabin` to the local file or a null stub.
 */

export function resolvePrivateAriaCabinGlbModule(): number | null {
    try {
        const loaded = require("soulkindred-private-aria-cabin") as unknown;
        return typeof loaded === "number" ? loaded : null;
    } catch {
        return null;
    }
}

export function isPrivateAriaCabinAssetAvailable(): boolean {
    return resolvePrivateAriaCabinGlbModule() != null;
}
