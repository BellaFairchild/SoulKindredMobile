/**
 * Runtime lookup for the optional private Gizmo GLB.
 * Metro maps `soulkindred-private-gizmo` to the local file or a null stub.
 */

export function resolvePrivateGizmoGlbModule(): number | null {
    try {
        const loaded = require("soulkindred-private-gizmo") as unknown;
        return typeof loaded === "number" ? loaded : null;
    } catch {
        return null;
    }
}

export function isPrivateGizmoAssetAvailable(): boolean {
    return resolvePrivateGizmoGlbModule() != null;
}
