import {
    COZY_CABIN_GLB_REF,
    WORRY_FIRE_GLB_REF,
} from "./sceneManifest";

/** Bundled sanctuary GLBs. Keep require() calls static so Metro can package them. */
export const SANCTUARY_GLB_MODULES: Record<string, number> = {
    [COZY_CABIN_GLB_REF]: require("../../assets/models/sanctuaries/cozy_cabin_baked_jpeg_v3.glb"),
    [WORRY_FIRE_GLB_REF]: require("../../assets/models/sanctuaries/worry_fire_camping_jpeg.glb"),
};

export function resolveSanctuaryGlbModule(glbAssetRef?: string): number | null {
    if (!glbAssetRef) return null;
    return SANCTUARY_GLB_MODULES[glbAssetRef] ?? null;
}
