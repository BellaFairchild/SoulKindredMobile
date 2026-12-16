/**
 * Versioned SceneManifest v2 contract for SoulKindred's Living Sanctuary engine.
 *
 * Drives stylized real-time 3D sanctuaries first ("spatial-3d" via Three.js / R3F + Expo GL)
 * with strict mobile asset budgets (<= 8 MB sanctuary GLB, <= 4 MB companion rig,
 * <= 50k visible triangles, <= 60 draw calls) and a mandatory static 2D fallback
 * for reduced motion, low-power mode, WebGL context loss, and low-tier devices.
 */

export const SCENE_MANIFEST_VERSION = 2;

export const MAX_SANCTUARY_GLB_MB = 8;
export const MAX_COMPANION_RIG_MB = 4;
export const MAX_VISIBLE_TRIANGLES = 50_000;
export const MAX_DRAW_CALLS = 60;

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

export type NormalizedAnchor = {
    /** Horizontal percentage (0..1) from left edge */
    x: number;
    /** Vertical percentage (0..1) from top edge */
    y: number;
};

export type SceneCameraRig = {
    position: Vec3;
    target: Vec3;
    /** Perspective vertical field of view in degrees (25..85) */
    fov: number;
    minYawDeg: number;
    maxYawDeg: number;
    minPitchDeg: number;
    maxPitchDeg: number;
};

export type SceneAssetBudget = {
    maxSanctuaryGlbMb: number;
    maxCompanionRigMb: number;
    maxVisibleTriangles: number;
    maxDrawCalls: number;
    targetFps: 60;
    quietTogetherFpsCap: 30;
};

export type GlbAssetRef = {
    uri: string;
    version: number;
    compression: "procedural" | "draco" | "meshopt";
    sizeBytes: number;
};

export type WorldAnchors3D = {
    companion: Vec3;
    hearth?: Vec3;
    window?: Vec3;
    boutiqueProps?: Record<string, Vec3>;
};

export type SceneHotspot = {
    id: string;
    label: string;
    accessibilityHint: string;
    anchor: NormalizedAnchor;
    worldAnchor?: Vec3;
    triggersState: CompanionVisualState;
    feedbackCopy: string;
};

export type LightingPalette = {
    topTint: string;
    bottomTint: string;
    label: string;
};

export type SceneLighting3D = {
    skyTop: string;
    skyBottom: string;
    ambientColor: string;
    ambientIntensity: number;
    keyColor: string;
    keyIntensity: number;
    hearthColor: string;
    hearthIntensity: number;
    fogColor: string;
};

export type SceneBackdropKind =
    | "cabin_plate"
    | "reflection_lake"
    | "worry_fire"
    | "serenity_garden"
    | "resting_room";

export type SceneManifest = {
    sceneId: string;
    manifestVersion: number;
    title: string;
    subtitle: string;
    author: string;
    rendererType: SceneRendererType;
    backdropKind?: SceneBackdropKind;
    fallbackPoster: SceneBackdropKind;
    glowColor?: string;
    participantCapacity: number;
    hasStaticFallback: boolean;
    allowedStates: readonly CompanionVisualState[];
    anchors: {
        companion: NormalizedAnchor;
        hearthGlow?: NormalizedAnchor;
        windowLight?: NormalizedAnchor;
    };
    cameraRig: SceneCameraRig;
    worldAnchors: WorldAnchors3D;
    assetBudget: SceneAssetBudget;
    glbAssetRef?: GlbAssetRef;
    ambientAudioStemId?: string;
    lighting: Record<TimeOfDayLighting, LightingPalette>;
    lighting3d: Record<TimeOfDayLighting, SceneLighting3D>;
    hotspots: readonly SceneHotspot[];
};

export const DEFAULT_MOBILE_3D_BUDGET: SceneAssetBudget = {
    maxSanctuaryGlbMb: MAX_SANCTUARY_GLB_MB,
    maxCompanionRigMb: MAX_COMPANION_RIG_MB,
    maxVisibleTriangles: MAX_VISIBLE_TRIANGLES,
    maxDrawCalls: MAX_DRAW_CALLS,
    targetFps: 60,
    quietTogetherFpsCap: 30,
};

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

const SHARED_LIGHTING_3D: Record<TimeOfDayLighting, SceneLighting3D> = {
    dawn: {
        skyTop: "#F59E7A",
        skyBottom: "#FDE68A",
        ambientColor: "#FDE4CF",
        ambientIntensity: 0.65,
        keyColor: "#FDBA74",
        keyIntensity: 0.95,
        hearthColor: "#F59E0B",
        hearthIntensity: 1.5,
        fogColor: "#2C2233",
    },
    day: {
        skyTop: "#60A5FA",
        skyBottom: "#E0F2FE",
        ambientColor: "#FFF7ED",
        ambientIntensity: 0.85,
        keyColor: "#FFFBEB",
        keyIntensity: 1.15,
        hearthColor: "#F59E0B",
        hearthIntensity: 1.0,
        fogColor: "#273449",
    },
    dusk: {
        skyTop: "#3B2866",
        skyBottom: "#C084FC",
        ambientColor: "#C4B5FD",
        ambientIntensity: 0.52,
        keyColor: "#A78BFA",
        keyIntensity: 0.72,
        hearthColor: "#FB923C",
        hearthIntensity: 1.85,
        fogColor: "#1B1633",
    },
    night: {
        skyTop: "#060B24",
        skyBottom: "#172554",
        ambientColor: "#93C5FD",
        ambientIntensity: 0.36,
        keyColor: "#BFDBFE",
        keyIntensity: 0.45,
        hearthColor: "#F97316",
        hearthIntensity: 2.2,
        fogColor: "#0B1026",
    },
};

const DEFAULT_CAMERA_RIG: SceneCameraRig = {
    position: [0, 1.85, 4.9],
    target: [0, 1.0, -0.4],
    fov: 44,
    minYawDeg: -14,
    maxYawDeg: 14,
    minPitchDeg: -6,
    maxPitchDeg: 8,
};

export const COMPANION_CABIN_MANIFEST: SceneManifest = {
    sceneId: "companion_cabin",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Companion Cabin",
    subtitle: "Warm firelight and quiet company",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "cabin_plate",
    fallbackPoster: "cabin_plate",
    glowColor: "#F59E0B",
    participantCapacity: 1,
    hasStaticFallback: true,
    allowedStates: ["greet", "idle", "listen", "speak", "sit", "rest"],
    anchors: {
        companion: { x: 0.74, y: 0.56 },
        hearthGlow: { x: 0.23, y: 0.58 },
        windowLight: { x: 0.54, y: 0.36 },
    },
    cameraRig: DEFAULT_CAMERA_RIG,
    worldAnchors: {
        companion: [1.35, 0, -0.2],
        hearth: [-1.75, 0.55, -1.55],
        window: [0.15, 1.75, -2.35],
        boutiqueProps: {
            hearth_mantel: [-1.75, 1.55, -1.35],
            side_table: [0.45, 0.58, 0.15],
            window_sill: [0.15, 1.15, -2.15],
        },
    },
    assetBudget: DEFAULT_MOBILE_3D_BUDGET,
    glbAssetRef: {
        uri: "procedural://companion_cabin/v1",
        version: 1,
        compression: "procedural",
        sizeBytes: 0,
    },
    ambientAudioStemId: "cabin_hearth",
    lighting: SHARED_LIGHTING,
    lighting3d: SHARED_LIGHTING_3D,
    hotspots: [
        {
            id: "hearth",
            label: "Warm hearth",
            accessibilityHint: "Tend the cabin fire for a calm moment",
            anchor: { x: 0.23, y: 0.58 },
            worldAnchor: [-1.75, 0.55, -1.55],
            triggersState: "rest",
            feedbackCopy: "The hearth crackles softly. Take a slow breath.",
        },
        {
            id: "companion_wave",
            label: "Wave hello",
            accessibilityHint: "Send a quiet wave to your companion",
            anchor: { x: 0.74, y: 0.56 },
            worldAnchor: [1.35, 1.1, -0.2],
            triggersState: "greet",
            feedbackCopy: "waves warmly from the armchair.",
        },
    ],
};

export const REFLECTION_LAKE_MANIFEST: SceneManifest = {
    sceneId: "reflection_lake",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Reflection Lake",
    subtitle: "Still twilight water for quiet intentions",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "reflection_lake",
    fallbackPoster: "reflection_lake",
    glowColor: "#38BDF8",
    participantCapacity: 1,
    hasStaticFallback: true,
    allowedStates: ["greet", "idle", "listen", "sit", "rest", "toss_pebble"],
    anchors: {
        companion: { x: 0.76, y: 0.55 },
        hearthGlow: { x: 0.36, y: 0.62 },
    },
    cameraRig: DEFAULT_CAMERA_RIG,
    worldAnchors: {
        companion: [1.4, 0, -0.25],
        hearth: [-0.8, 0.1, -1.2],
        boutiqueProps: {
            hearth_mantel: [0.55, 0.25, 0.35],
            side_table: [0.85, 0.22, 0.55],
            window_sill: [-0.25, 0.35, -1.5],
        },
    },
    assetBudget: DEFAULT_MOBILE_3D_BUDGET,
    glbAssetRef: {
        uri: "procedural://reflection_lake/v1",
        version: 1,
        compression: "procedural",
        sizeBytes: 0,
    },
    ambientAudioStemId: "beach_waves",
    lighting: SHARED_LIGHTING,
    lighting3d: SHARED_LIGHTING_3D,
    hotspots: [
        {
            id: "lake_shore",
            label: "Skip a pebble",
            accessibilityHint: "Toss a smooth stone into Reflection Lake",
            anchor: { x: 0.34, y: 0.62 },
            worldAnchor: [-0.8, 0.1, -1.2],
            triggersState: "toss_pebble",
            feedbackCopy: "Soft concentric ripples drift out across the still water.",
        },
    ],
};

export const WORRY_FIRE_MANIFEST: SceneManifest = {
    sceneId: "worry_fire",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Worry Fire",
    subtitle: "Ephemeral release under a quiet sky",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "worry_fire",
    fallbackPoster: "worry_fire",
    glowColor: "#FB923C",
    participantCapacity: 1,
    hasStaticFallback: true,
    allowedStates: ["greet", "idle", "listen", "rest", "release_worry"],
    anchors: {
        companion: { x: 0.76, y: 0.56 },
        hearthGlow: { x: 0.34, y: 0.60 },
    },
    cameraRig: DEFAULT_CAMERA_RIG,
    worldAnchors: {
        companion: [1.4, 0, -0.25],
        hearth: [-0.9, 0.3, -1.1],
        boutiqueProps: {
            hearth_mantel: [-0.15, 0.12, -0.55],
            side_table: [0.65, 0.18, 0.35],
            window_sill: [-1.45, 0.2, -1.4],
        },
    },
    assetBudget: DEFAULT_MOBILE_3D_BUDGET,
    glbAssetRef: {
        uri: "procedural://worry_fire/v1",
        version: 1,
        compression: "procedural",
        sizeBytes: 0,
    },
    ambientAudioStemId: "cabin_hearth",
    lighting: SHARED_LIGHTING,
    lighting3d: SHARED_LIGHTING_3D,
    hotspots: [
        {
            id: "fire_pit",
            label: "Warm embers",
            accessibilityHint: "Watch the embers lift softly into the night sky",
            anchor: { x: 0.34, y: 0.60 },
            worldAnchor: [-0.9, 0.3, -1.1],
            triggersState: "release_worry",
            feedbackCopy: "Warm embers drift upward and fade into cool night air.",
        },
    ],
};

export const SERENITY_GARDEN_MANIFEST: SceneManifest = {
    sceneId: "serenity_garden",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Serenity Garden",
    subtitle: "Soft greenery and unhurried gratitude",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "serenity_garden",
    fallbackPoster: "serenity_garden",
    glowColor: "#34D399",
    participantCapacity: 1,
    hasStaticFallback: true,
    allowedStates: ["greet", "idle", "listen", "sit", "rest"],
    anchors: {
        companion: { x: 0.75, y: 0.55 },
        hearthGlow: { x: 0.30, y: 0.54 },
    },
    cameraRig: DEFAULT_CAMERA_RIG,
    worldAnchors: {
        companion: [1.35, 0, -0.2],
        hearth: [-1.1, 0.35, -1.2],
        boutiqueProps: {
            hearth_mantel: [-0.35, 0.2, -0.8],
            side_table: [0.65, 0.35, 0.25],
            window_sill: [-0.4, 0.45, -1.55],
        },
    },
    assetBudget: DEFAULT_MOBILE_3D_BUDGET,
    glbAssetRef: {
        uri: "procedural://serenity_garden/v1",
        version: 1,
        compression: "procedural",
        sizeBytes: 0,
    },
    ambientAudioStemId: "gentle_rain",
    lighting: SHARED_LIGHTING,
    lighting3d: SHARED_LIGHTING_3D,
    hotspots: [
        {
            id: "fern_bed",
            label: "Tend the ferns",
            accessibilityHint: "Pause by the sunlit garden ferns",
            anchor: { x: 0.30, y: 0.56 },
            worldAnchor: [-1.1, 0.35, -1.2],
            triggersState: "listen",
            feedbackCopy: "Dew shimmers on the leaves. Notice one gentle thing today.",
        },
    ],
};

export const RESTING_ROOM_MANIFEST: SceneManifest = {
    sceneId: "resting_room",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Resting Room",
    subtitle: "Low-stimulation sanctuary for quiet company",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "resting_room",
    fallbackPoster: "resting_room",
    glowColor: "#A78BFA",
    participantCapacity: 1,
    hasStaticFallback: true,
    allowedStates: ["greet", "idle", "sit", "rest"],
    anchors: {
        companion: { x: 0.75, y: 0.56 },
        hearthGlow: { x: 0.28, y: 0.44 },
    },
    cameraRig: DEFAULT_CAMERA_RIG,
    worldAnchors: {
        companion: [1.35, 0, -0.2],
        window: [-1.1, 1.5, -2.0],
        boutiqueProps: {
            hearth_mantel: [-0.5, 0.2, -1.2],
            side_table: [0.5, 0.25, 0.2],
            window_sill: [-1.1, 0.75, -2.05],
        },
    },
    assetBudget: DEFAULT_MOBILE_3D_BUDGET,
    glbAssetRef: {
        uri: "procedural://resting_room/v1",
        version: 1,
        compression: "procedural",
        sizeBytes: 0,
    },
    ambientAudioStemId: "none",
    lighting: SHARED_LIGHTING,
    lighting3d: SHARED_LIGHTING_3D,
    hotspots: [
        {
            id: "window_nook",
            label: "Quiet nook",
            accessibilityHint: "Rest beside the dim moonlit window",
            anchor: { x: 0.28, y: 0.46 },
            worldAnchor: [-1.1, 1.5, -2.0],
            triggersState: "rest",
            feedbackCopy: "No notifications, no expectations. Just quiet presence.",
        },
    ],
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

function isValidVec3(vec: unknown): vec is Vec3 {
    return (
        Array.isArray(vec) &&
        vec.length === 3 &&
        vec.every((n) => typeof n === "number" && Number.isFinite(n))
    );
}

export function validateSceneManifest(manifest: SceneManifest): { ok: true } | { ok: false; error: string } {
    if (!manifest.sceneId || !/^[a-z0-9_-]{3,50}$/.test(manifest.sceneId)) {
        return { ok: false, error: "Invalid sceneId" };
    }
    if (manifest.manifestVersion < 1) {
        return { ok: false, error: "Invalid manifestVersion" };
    }
    if (!manifest.hasStaticFallback || !manifest.fallbackPoster) {
        return { ok: false, error: "Every scene must provide a static reduced-motion fallback and poster" };
    }
    if (manifest.participantCapacity < 1 || manifest.participantCapacity > 4) {
        return { ok: false, error: "Unsupported participantCapacity" };
    }
    if (manifest.allowedStates.length === 0) {
        return { ok: false, error: "Scene must allow at least one companion state" };
    }

    // Validate 3D camera rig bounds
    const rig = manifest.cameraRig;
    if (!rig || !isValidVec3(rig.position) || !isValidVec3(rig.target)) {
        return { ok: false, error: "Invalid cameraRig position or target" };
    }
    if (!Number.isFinite(rig.fov) || rig.fov < 25 || rig.fov > 85) {
        return { ok: false, error: "cameraRig fov must be between 25 and 85 degrees" };
    }
    if (rig.minYawDeg > rig.maxYawDeg || rig.minPitchDeg > rig.maxPitchDeg) {
        return { ok: false, error: "Invalid cameraRig orbit bounds" };
    }

    // Validate 3D world anchors
    if (!manifest.worldAnchors || !isValidVec3(manifest.worldAnchors.companion)) {
        return { ok: false, error: "worldAnchors.companion must be a valid 3D coordinate" };
    }

    // Enforce hard mobile 3D asset budgets (AGENTS.md §4)
    const budget = manifest.assetBudget;
    if (!budget) {
        return { ok: false, error: "Missing assetBudget" };
    }
    if (budget.maxSanctuaryGlbMb <= 0 || budget.maxSanctuaryGlbMb > MAX_SANCTUARY_GLB_MB) {
        return { ok: false, error: `Sanctuary GLB budget exceeds ${MAX_SANCTUARY_GLB_MB} MB limit` };
    }
    if (budget.maxCompanionRigMb <= 0 || budget.maxCompanionRigMb > MAX_COMPANION_RIG_MB) {
        return { ok: false, error: `Companion rig budget exceeds ${MAX_COMPANION_RIG_MB} MB limit` };
    }
    if (budget.maxVisibleTriangles <= 0 || budget.maxVisibleTriangles > MAX_VISIBLE_TRIANGLES) {
        return { ok: false, error: `Triangle budget exceeds ${MAX_VISIBLE_TRIANGLES} limit` };
    }
    if (budget.maxDrawCalls <= 0 || budget.maxDrawCalls > MAX_DRAW_CALLS) {
        return { ok: false, error: `Draw call budget exceeds ${MAX_DRAW_CALLS} limit` };
    }

    if (manifest.glbAssetRef) {
        const maxBytes = budget.maxSanctuaryGlbMb * 1024 * 1024;
        if (
            !manifest.glbAssetRef.uri ||
            manifest.glbAssetRef.version < 1 ||
            manifest.glbAssetRef.sizeBytes < 0 ||
            manifest.glbAssetRef.sizeBytes > maxBytes
        ) {
            return { ok: false, error: "glbAssetRef is invalid or exceeds sanctuary size budget" };
        }
    }

    for (const spot of manifest.hotspots) {
        if (!isAllowedSceneState(manifest, spot.triggersState)) {
            return { ok: false, error: `Hotspot ${spot.id} references disallowed state ${spot.triggersState}` };
        }
        if (spot.anchor.x < 0 || spot.anchor.x > 1 || spot.anchor.y < 0 || spot.anchor.y > 1) {
            return { ok: false, error: `Hotspot ${spot.id} anchor out of normalized bounds` };
        }
        if (spot.worldAnchor && !isValidVec3(spot.worldAnchor)) {
            return { ok: false, error: `Hotspot ${spot.id} worldAnchor must be a valid 3D coordinate` };
        }
    }
    return { ok: true };
}
