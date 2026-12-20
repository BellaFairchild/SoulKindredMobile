/**
 * Versioned SceneManifest contract for SoulKindred's Living Sanctuary engine.
 *
 * Spatial 3D is the primary renderer for bundled sanctuaries. Every scene still
 * requires a static 2D / living-2.5d fallback for reduced motion, WebGL loss,
 * web, missing GLBs, and devices that cannot host the live viewport. Quiet
 * Together battery-saver stays in 3D at a 30 FPS cap.
 */

export const SCENE_MANIFEST_VERSION = 2;

export type SceneRendererType = "living-2.5d" | "spatial-3d";

export type TimeOfDayLighting = "dawn" | "day" | "dusk" | "night";

export type CompanionVisualState =
    | "greet"
    | "idle"
    | "listen"
    | "speak"
    | "sit"
    | "rest"
    | "release_worry"
    | "toss_pebble";

export type Vec3 = readonly [number, number, number];
export type Quat = readonly [number, number, number, number];

export type NormalizedAnchor = {
    /** Horizontal percentage (0..1) from left edge */
    x: number;
    /** Vertical percentage (0..1) from top edge */
    y: number;
};

export type SceneHotspot = {
    id: string;
    label: string;
    accessibilityHint: string;
    anchor: NormalizedAnchor;
    triggersState: CompanionVisualState;
    feedbackCopy: string;
};

export type LightingPalette = {
    topTint: string;
    bottomTint: string;
    label: string;
};

export type SceneBackdropKind =
    | "cabin_plate"
    | "reflection_lake"
    | "worry_fire"
    | "serenity_garden"
    | "resting_room";

export type CameraOrbitBounds = {
    minYawDeg: number;
    maxYawDeg: number;
    minPitchDeg: number;
    maxPitchDeg: number;
};

export type CameraRig = {
    position: Vec3;
    quaternion?: Quat;
    rotation?: Vec3;
    target?: Vec3;
    /** Vertical field of view in degrees */
    fov: number;
    /** Optional locked aspect (portrait 9:16 = 0.5625) */
    aspect?: number;
    near?: number;
    far?: number;
    swayDegreesMax: number;
    orbitBounds: CameraOrbitBounds;
};

export type WorldAnchors = {
    companion: Vec3;
    boutiqueProps: Record<string, Vec3>;
    ritualHotspots: Record<string, Vec3>;
};

export type AssetBudget = {
    maxFileSizeMb: number;
    maxTriangles: number;
    maxDrawCalls: number;
};

export type BundledAssetStats = {
    fileSizeMb: number;
    triangles: number;
    drawCalls: number;
};

export type SceneManifest = {
    sceneId: string;
    manifestVersion: number;
    title: string;
    subtitle: string;
    author: string;
    rendererType: SceneRendererType;
    backdropKind?: SceneBackdropKind;
    glowColor?: string;
    participantCapacity: number;
    hasStaticFallback: boolean;
    /** Poster or 2D canvas used when live 3D cannot run */
    staticFallbackPoster: string;
    allowedStates: readonly CompanionVisualState[];
    anchors: {
        companion: NormalizedAnchor;
        hearthGlow?: NormalizedAnchor;
        windowLight?: NormalizedAnchor;
    };
    lighting: Record<TimeOfDayLighting, LightingPalette>;
    hotspots: readonly SceneHotspot[];
    cameraRig?: CameraRig;
    /** Portrait hearth camera used while Quiet Together is active. */
    focusHearthCameraRig?: CameraRig;
    worldAnchors?: WorldAnchors;
    assetBudget?: AssetBudget;
    /** Bundled GLB path relative to the repo root. Optional until a sanctuary ships its mesh. */
    glbAssetRef?: string;
    bundledAssetStats?: BundledAssetStats;
};

export const SANCTUARY_ASSET_BUDGET: AssetBudget = {
    maxFileSizeMb: 8,
    maxTriangles: 50_000,
    maxDrawCalls: 60,
};

export const COZY_CABIN_GLB_REF = "assets/models/sanctuaries/cozy_cabin_baked_jpeg_v3.glb";
export const WORRY_FIRE_GLB_REF = "assets/models/sanctuaries/worry_fire_camping_jpeg.glb";
export const REFLECTION_LAKE_GLB_REF = "assets/models/sanctuaries/reflection_lake_logcabin_jpeg.glb";
export const RESTING_ROOM_GLB_REF = "assets/models/sanctuaries/resting_room_porch_jpeg.glb";
export const CABIN_STATIC_FALLBACK_POSTER = "assets/images/cabin_final.png";

export const BUNDLED_SPATIAL_SANCTUARY_GLB_REFS = [
    COZY_CABIN_GLB_REF,
    WORRY_FIRE_GLB_REF,
    REFLECTION_LAKE_GLB_REF,
    RESTING_ROOM_GLB_REF,
] as const;

const SHARED_LIGHTING: Record<TimeOfDayLighting, LightingPalette> = {
    dawn: {
        topTint: "rgba(251, 191, 146, 0.14)",
        bottomTint: "rgba(15, 23, 42, 0.42)",
        label: "Dawn",
    },
    day: {
        topTint: "rgba(255, 250, 235, 0.06)",
        bottomTint: "rgba(15, 23, 42, 0.34)",
        label: "Day",
    },
    dusk: {
        topTint: "rgba(139, 92, 246, 0.18)",
        bottomTint: "rgba(15, 23, 42, 0.50)",
        label: "Dusk",
    },
    night: {
        topTint: "rgba(15, 23, 42, 0.34)",
        bottomTint: "rgba(3, 9, 33, 0.62)",
        label: "Night",
    },
};

const DEFAULT_ORBIT: CameraOrbitBounds = {
    minYawDeg: -8,
    maxYawDeg: 8,
    minPitchDeg: -4,
    maxPitchDeg: 4,
};

const CABIN_BOUTIQUE_ANCHORS: Record<string, Vec3> = {
    lantern_amber: [-1.55, 0.35, -2.1],
    tea_kettle_clay: [-1.35, 0.52, 0.45],
    knit_throw_sage: [0.72, 0.72, -1.4],
    firefly_jar: [1.7, 0.85, -3.85],
    rain_chime_copper: [2.4, 2.1, -3.6],
    stargazer_scarf: [0.05, 0.62, -1.35],
};

function journeyCamera(position: Vec3, target: Vec3, fov = 60): CameraRig {
    return {
        position,
        target,
        fov,
        aspect: 0.5625,
        near: 0.05,
        far: 60,
        swayDegreesMax: 1.5,
        orbitBounds: DEFAULT_ORBIT,
    };
}

function spatialJourneyCamera(
    position: Vec3,
    quaternion: Quat,
    target: Vec3,
    fov: number,
    aspect: number
): CameraRig {
    return {
        position,
        quaternion,
        target,
        fov,
        aspect,
        near: 0.01,
        far: 60,
        swayDegreesMax: 1.5,
        orbitBounds: DEFAULT_ORBIT,
    };
}

function boutiqueAnchorsNear(companion: Vec3): Record<string, Vec3> {
    const [x, y, z] = companion;
    return {
        lantern_amber: [x - 0.12, y, z - 0.04],
        tea_kettle_clay: [x + 0.08, y, z + 0.02],
        knit_throw_sage: [x, y + 0.04, z],
        firefly_jar: [x - 0.06, y + 0.08, z - 0.1],
        rain_chime_copper: [x + 0.14, y + 0.16, z - 0.08],
        stargazer_scarf: [x, y + 0.06, z],
    };
}

export const COMPANION_CABIN_MANIFEST: SceneManifest = {
    sceneId: "companion_cabin",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Companion Cabin",
    subtitle: "Warm firelight and quiet company",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "cabin_plate",
    glowColor: "#F59E0B",
    participantCapacity: 1,
    hasStaticFallback: true,
    staticFallbackPoster: CABIN_STATIC_FALLBACK_POSTER,
    allowedStates: ["greet", "idle", "listen", "speak", "sit", "rest"],
    anchors: {
        companion: { x: 0.74, y: 0.56 },
        hearthGlow: { x: 0.23, y: 0.58 },
        windowLight: { x: 0.54, y: 0.36 },
    },
    lighting: SHARED_LIGHTING,
    hotspots: [
        {
            id: "hearth",
            label: "Warm hearth",
            accessibilityHint: "Tend the cabin fire for a calm moment",
            anchor: { x: 0.23, y: 0.58 },
            triggersState: "rest",
            feedbackCopy: "The hearth crackles softly. Take a slow breath.",
        },
        {
            id: "companion_wave",
            label: "Wave hello",
            accessibilityHint: "Send a quiet wave to your companion",
            anchor: { x: 0.74, y: 0.56 },
            triggersState: "greet",
            feedbackCopy: "waves warmly from the armchair.",
        },
    ],
    cameraRig: {
        position: [-1.5, 1.55, 2.3],
        quaternion: [-0.06, -0.1819, -0.0111, 0.9814],
        fov: 68,
        aspect: 0.5625,
        near: 0.05,
        far: 60,
        swayDegreesMax: 1.5,
        orbitBounds: DEFAULT_ORBIT,
    },
    focusHearthCameraRig: {
        position: [-1.65, 1.5, 2.15],
        quaternion: [-0.0518, -0.139, -0.0073, 0.9889],
        target: [-0.8276, 1.1864, -0.718],
        fov: 68,
        aspect: 0.5625,
        near: 0.05,
        far: 60,
        swayDegreesMax: 1.5,
        orbitBounds: DEFAULT_ORBIT,
    },
    worldAnchors: {
        companion: [0.159, 0.55, -1.48],
        boutiqueProps: CABIN_BOUTIQUE_ANCHORS,
        ritualHotspots: {
            hearth: [-0.86, 0.75, -2.74],
            companion_wave: [0.159, 0.55, -1.48],
        },
    },
    assetBudget: SANCTUARY_ASSET_BUDGET,
    glbAssetRef: COZY_CABIN_GLB_REF,
    bundledAssetStats: {
        fileSizeMb: 2.39,
        triangles: 18_065,
        drawCalls: 10,
    },
};

export const REFLECTION_LAKE_MANIFEST: SceneManifest = {
    sceneId: "reflection_lake",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Reflection Lake",
    subtitle: "Still twilight water for quiet intentions",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "reflection_lake",
    glowColor: "#38BDF8",
    participantCapacity: 1,
    hasStaticFallback: true,
    staticFallbackPoster: "living-2.5d:reflection_lake",
    allowedStates: ["greet", "idle", "listen", "sit", "rest", "toss_pebble"],
    anchors: {
        companion: { x: 0.76, y: 0.55 },
        hearthGlow: { x: 0.36, y: 0.62 },
    },
    lighting: SHARED_LIGHTING,
    hotspots: [
        {
            id: "lake_shore",
            label: "Skip a pebble",
            accessibilityHint: "Toss a smooth stone into Reflection Lake",
            anchor: { x: 0.34, y: 0.62 },
            triggersState: "toss_pebble",
            feedbackCopy: "Soft concentric ripples drift out across the still water.",
        },
    ],
    cameraRig: spatialJourneyCamera(
        [-0.5614, 0.1367, 0.9091],
        [0.0082, -0.341, 0.003, 0.94],
        [-0.0742, 0.15, 0.3259],
        55,
        0.5625
    ),
    worldAnchors: {
        companion: [-0.088, 0.058, 0.457],
        boutiqueProps: boutiqueAnchorsNear([-0.088, 0.058, 0.457]),
        ritualHotspots: {
            firepit: [-0.085, 0.08, 0.46],
            "deck-front-edge": [-0.22, 0.028, 0.72],
            lake_shore: [-0.22, 0.028, 0.72],
        },
    },
    assetBudget: SANCTUARY_ASSET_BUDGET,
    glbAssetRef: REFLECTION_LAKE_GLB_REF,
    bundledAssetStats: {
        fileSizeMb: 2.54,
        triangles: 27_447,
        drawCalls: 11,
    },
};

export const WORRY_FIRE_MANIFEST: SceneManifest = {
    sceneId: "worry_fire",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Worry Fire",
    subtitle: "Ephemeral release under a quiet sky",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "worry_fire",
    glowColor: "#FB923C",
    participantCapacity: 1,
    hasStaticFallback: true,
    staticFallbackPoster: "living-2.5d:worry_fire",
    allowedStates: ["greet", "idle", "listen", "rest", "release_worry"],
    anchors: {
        companion: { x: 0.76, y: 0.56 },
        hearthGlow: { x: 0.34, y: 0.60 },
    },
    lighting: SHARED_LIGHTING,
    hotspots: [
        {
            id: "fire_pit",
            label: "Warm embers",
            accessibilityHint: "Watch the embers lift softly into the night sky",
            anchor: { x: 0.34, y: 0.60 },
            triggersState: "release_worry",
            feedbackCopy: "Warm embers drift upward and fade into cool night air.",
        },
    ],
    cameraRig: spatialJourneyCamera(
        [0.05, 0.4, 1.4],
        [-0.0792, -0.0, -0.0, 0.9969],
        [0.05, 0.24, 0.4],
        62,
        0.5625
    ),
    worldAnchors: {
        companion: [-0.15, 0.18, 0.62],
        boutiqueProps: boutiqueAnchorsNear([-0.15, 0.18, 0.62]),
        ritualHotspots: {
            campfire: [0.06, 0.21, 0.41],
            "fallen-log": [-0.15, 0.25, 0.45],
            fire_pit: [0.06, 0.21, 0.41],
        },
    },
    assetBudget: SANCTUARY_ASSET_BUDGET,
    glbAssetRef: WORRY_FIRE_GLB_REF,
    bundledAssetStats: {
        fileSizeMb: 1.52,
        triangles: 22_061,
        drawCalls: 7,
    },
};

export const SERENITY_GARDEN_MANIFEST: SceneManifest = {
    sceneId: "serenity_garden",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Serenity Garden",
    subtitle: "Soft greenery and unhurried gratitude",
    author: "Geekett Studio",
    rendererType: "living-2.5d",
    backdropKind: "serenity_garden",
    glowColor: "#34D399",
    participantCapacity: 1,
    hasStaticFallback: true,
    staticFallbackPoster: "living-2.5d:serenity_garden",
    allowedStates: ["greet", "idle", "listen", "sit", "rest"],
    anchors: {
        companion: { x: 0.75, y: 0.55 },
        hearthGlow: { x: 0.30, y: 0.54 },
    },
    lighting: SHARED_LIGHTING,
    hotspots: [
        {
            id: "fern_bed",
            label: "Tend the ferns",
            accessibilityHint: "Pause by the sunlit garden ferns",
            anchor: { x: 0.30, y: 0.56 },
            triggersState: "listen",
            feedbackCopy: "Dew shimmers on the leaves. Notice one gentle thing today.",
        },
    ],
    cameraRig: journeyCamera([-0.2, 1.5, 4.0], [0, 0.7, 0], 56),
    worldAnchors: {
        companion: [0.8, 0, 1.05],
        boutiqueProps: {
            lantern_amber: [-1.1, 0.28, 0.35],
            tea_kettle_clay: [0.1, 0.32, 0.55],
            knit_throw_sage: [0.8, 0.5, 1.05],
            firefly_jar: [-0.35, 0.6, -0.7],
            rain_chime_copper: [1.5, 1.85, -0.15],
            stargazer_scarf: [0.8, 0.65, 1.05],
        },
        ritualHotspots: {
            fern_bed: [-0.4, 0.15, -0.3],
        },
    },
    assetBudget: SANCTUARY_ASSET_BUDGET,
};

export const RESTING_ROOM_MANIFEST: SceneManifest = {
    sceneId: "resting_room",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Resting Room",
    subtitle: "Low-stimulation sanctuary for quiet company",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "resting_room",
    glowColor: "#A78BFA",
    participantCapacity: 1,
    hasStaticFallback: true,
    staticFallbackPoster: "living-2.5d:resting_room",
    allowedStates: ["greet", "idle", "sit", "rest"],
    anchors: {
        companion: { x: 0.75, y: 0.56 },
        hearthGlow: { x: 0.28, y: 0.44 },
    },
    lighting: SHARED_LIGHTING,
    hotspots: [
        {
            id: "window_nook",
            label: "Quiet nook",
            accessibilityHint: "Rest beside the dim moonlit window",
            anchor: { x: 0.28, y: 0.46 },
            triggersState: "rest",
            feedbackCopy: "No notifications, no expectations. Just quiet presence.",
        },
    ],
    cameraRig: spatialJourneyCamera(
        [-0.16, 0.09, 0.29],
        [-0.0413, -0.3359, -0.0147, 0.9409],
        [0.2, 0.04, -0.15],
        70,
        0.5625
    ),
    worldAnchors: {
        companion: [0.022, 0.035, 0.11],
        boutiqueProps: boutiqueAnchorsNear([0.022, 0.035, 0.11]),
        ritualHotspots: {
            "fire-table": [-0.118, 0.035, 0.09],
            "porch-rail": [0.03, 0.04, -0.08],
            window_nook: [0.03, 0.04, -0.08],
        },
    },
    assetBudget: SANCTUARY_ASSET_BUDGET,
    glbAssetRef: RESTING_ROOM_GLB_REF,
    bundledAssetStats: {
        fileSizeMb: 2.15,
        triangles: 8_906,
        drawCalls: 10,
    },
};

export const SANCTUARY_MANIFESTS: Record<string, SceneManifest> = {
    companion_cabin: COMPANION_CABIN_MANIFEST,
    reflection_lake: REFLECTION_LAKE_MANIFEST,
    worry_fire: WORRY_FIRE_MANIFEST,
    serenity_garden: SERENITY_GARDEN_MANIFEST,
    resting_room: RESTING_ROOM_MANIFEST,
};

export function getSceneManifest(sceneId?: string): SceneManifest {
    if (sceneId && SANCTUARY_MANIFESTS[sceneId]) {
        return SANCTUARY_MANIFESTS[sceneId];
    }
    return COMPANION_CABIN_MANIFEST;
}

export function resolveTimeOfDay(hour24: number): TimeOfDayLighting {
    const normalized = ((Math.floor(hour24) % 24) + 24) % 24;
    if (normalized >= 5 && normalized <= 8) return "dawn";
    if (normalized >= 9 && normalized <= 16) return "day";
    if (normalized >= 17 && normalized <= 20) return "dusk";
    return "night";
}

export function isAllowedSceneState(
    manifest: SceneManifest,
    state: CompanionVisualState
): boolean {
    return manifest.allowedStates.includes(state);
}

function isFiniteVec3(value: Vec3 | undefined): boolean {
    return Boolean(
        value &&
            value.length === 3 &&
            value.every((component) => Number.isFinite(component))
    );
}

function isFiniteQuat(value: Quat | undefined): boolean {
    return Boolean(
        value &&
            value.length === 4 &&
            value.every((component) => Number.isFinite(component))
    );
}

export function checkAssetBudget(
    stats: BundledAssetStats,
    budget: AssetBudget = SANCTUARY_ASSET_BUDGET
): { ok: true } | { ok: false; error: string } {
    if (stats.fileSizeMb > budget.maxFileSizeMb) {
        return { ok: false, error: "Sanctuary GLB exceeds file-size budget" };
    }
    if (stats.triangles > budget.maxTriangles) {
        return { ok: false, error: "Sanctuary GLB exceeds triangle budget" };
    }
    if (stats.drawCalls > budget.maxDrawCalls) {
        return { ok: false, error: "Sanctuary GLB exceeds draw-call budget" };
    }
    if (budget.maxFileSizeMb > SANCTUARY_ASSET_BUDGET.maxFileSizeMb) {
        return { ok: false, error: "Manifest file-size budget exceeds platform cap" };
    }
    if (budget.maxTriangles > SANCTUARY_ASSET_BUDGET.maxTriangles) {
        return { ok: false, error: "Manifest triangle budget exceeds platform cap" };
    }
    if (budget.maxDrawCalls > SANCTUARY_ASSET_BUDGET.maxDrawCalls) {
        return { ok: false, error: "Manifest draw-call budget exceeds platform cap" };
    }
    return { ok: true };
}

export function validateSceneManifest(manifest: SceneManifest): { ok: true } | { ok: false; error: string } {
    if (!manifest.sceneId || !/^[a-z0-9_-]{3,50}$/.test(manifest.sceneId)) {
        return { ok: false, error: "Invalid sceneId" };
    }
    if (manifest.manifestVersion < 1) {
        return { ok: false, error: "Invalid manifestVersion" };
    }
    if (!manifest.hasStaticFallback) {
        return { ok: false, error: "Every scene must provide a static reduced-motion fallback" };
    }
    if (!manifest.staticFallbackPoster) {
        return { ok: false, error: "Every scene must declare a static fallback poster or 2D canvas" };
    }
    if (manifest.participantCapacity < 1 || manifest.participantCapacity > 4) {
        return { ok: false, error: "Unsupported participantCapacity" };
    }
    if (manifest.allowedStates.length === 0) {
        return { ok: false, error: "Scene must allow at least one companion state" };
    }
    for (const spot of manifest.hotspots) {
        if (!isAllowedSceneState(manifest, spot.triggersState)) {
            return { ok: false, error: `Hotspot ${spot.id} references disallowed state ${spot.triggersState}` };
        }
        if (spot.anchor.x < 0 || spot.anchor.x > 1 || spot.anchor.y < 0 || spot.anchor.y > 1) {
            return { ok: false, error: `Hotspot ${spot.id} anchor out of normalized bounds` };
        }
    }

    const cameraRigs = [manifest.cameraRig, manifest.focusHearthCameraRig].filter(
        (rig): rig is CameraRig => Boolean(rig)
    );
    for (const rig of cameraRigs) {
        if (!isFiniteVec3(rig.position)) {
            return { ok: false, error: "cameraRig.position must be a finite [x, y, z] tuple" };
        }
        if (rig.quaternion && !isFiniteQuat(rig.quaternion)) {
            return { ok: false, error: "cameraRig.quaternion must be a finite [x, y, z, w] tuple" };
        }
        if (!rig.quaternion && !rig.target && !rig.rotation) {
            return { ok: false, error: "cameraRig needs a quaternion, rotation, or look-at target" };
        }
        if (!(rig.fov > 20 && rig.fov < 110)) {
            return { ok: false, error: "cameraRig.fov is outside a safe vertical range" };
        }
        if (rig.swayDegreesMax < 0 || rig.swayDegreesMax > 2) {
            return { ok: false, error: "cameraRig.swayDegreesMax must stay within 0..2 degrees" };
        }
    }

    if (manifest.worldAnchors) {
        if (!isFiniteVec3(manifest.worldAnchors.companion)) {
            return { ok: false, error: "worldAnchors.companion must be a finite [x, y, z] tuple" };
        }
        for (const [id, position] of Object.entries(manifest.worldAnchors.boutiqueProps)) {
            if (!isFiniteVec3(position)) {
                return { ok: false, error: `Boutique anchor ${id} is invalid` };
            }
        }
        for (const [id, position] of Object.entries(manifest.worldAnchors.ritualHotspots)) {
            if (!isFiniteVec3(position)) {
                return { ok: false, error: `Ritual hotspot ${id} is invalid` };
            }
        }
    }

    if (manifest.assetBudget) {
        const budgetCheck = checkAssetBudget(
            manifest.bundledAssetStats ?? { fileSizeMb: 0, triangles: 0, drawCalls: 0 },
            manifest.assetBudget
        );
        if (!budgetCheck.ok) return budgetCheck;
    }

    if (manifest.rendererType === "spatial-3d") {
        if (!manifest.cameraRig || !manifest.worldAnchors || !manifest.assetBudget) {
            return { ok: false, error: "spatial-3d scenes require cameraRig, worldAnchors, and assetBudget" };
        }
        if (manifest.glbAssetRef && !manifest.glbAssetRef.endsWith(".glb")) {
            return { ok: false, error: "glbAssetRef must point at a bundled .glb asset" };
        }
    }

    return { ok: true };
}
