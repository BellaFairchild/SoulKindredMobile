/**
 * Versioned SceneManifest contract (v2 — Stylized Real-Time 3D First)
 * for SoulKindred's Living Sanctuary engine.
 *
 * Non-negotiables:
 * - Stylized real-time 3D primary (`rendererType: "spatial-3d"`) via Three.js + Expo GL / WebGL,
 *   targeting 60 FPS on midrange Android (30 FPS battery-saver cap in Quiet Together).
 * - Strict mobile 3D asset budgets enforced at validation time:
 *   <= 8 MB compressed sanctuary GLB, <= 4 MB companion rig, <= 50k visible triangles, <= 60 draw calls.
 * - Mandatory static 2D fallback (`hasStaticFallback: true`) for reduced motion, low-power mode,
 *   WebGL context loss, or low-tier devices. Chat and Get Help never depend on live 3D.
 */

export const SCENE_MANIFEST_VERSION = 2;

export const MOBILE_3D_BUDGETS = {
    maxSanctuaryMb: 8,
    maxCompanionRigMb: 4,
    maxVisibleTriangles: 50_000,
    maxDrawCalls: 60,
    targetFps: 60,
    lowPowerFps: 30,
} as const;

export type SceneRendererType = "spatial-3d" | "living-2.5d";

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
    /** Horizontal percentage (0..1) from left edge (used for 2D fallback) */
    x: number;
    /** Vertical percentage (0..1) from top edge (used for 2D fallback) */
    y: number;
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
    skyHex: string;
    fogHex: string;
    ambientHex: string;
    ambientIntensity: number;
    keyLightHex: string;
    keyLightIntensity: number;
    focalLightIntensity: number;
};

export type SceneBackdropKind =
    | "cabin_plate"
    | "reflection_lake"
    | "worry_fire"
    | "serenity_garden"
    | "resting_room";

export type SceneCameraRig = {
    position: Vec3;
    target: Vec3;
    fov: number;
    /** Maximum horizontal orbit swing in radians so the camera never clips through walls. */
    maxYawRadians: number;
};

export type SceneWorldAnchors = {
    companion: Vec3;
    focalPoint: Vec3;
    propSlot: Vec3;
};

export type SceneAssetBudget = {
    estimatedSanctuaryMb: number;
    estimatedRigMb: number;
    estimatedTriangles: number;
    estimatedDrawCalls: number;
    compression: "procedural" | "draco_ktx2" | "meshopt_webp";
    /** Optional versioned compressed GLB bundle URL/ref (never raw unoptimized 50 MB assets). */
    glbAssetRef?: string;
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
    allowedStates: readonly CompanionVisualState[];
    anchors: {
        companion: NormalizedAnchor;
        hearthGlow?: NormalizedAnchor;
        windowLight?: NormalizedAnchor;
    };
    cameraRig?: SceneCameraRig;
    worldAnchors?: SceneWorldAnchors;
    assetBudget?: SceneAssetBudget;
    lighting: Record<TimeOfDayLighting, LightingPalette>;
    hotspots: readonly SceneHotspot[];
};

const SHARED_LIGHTING: Record<TimeOfDayLighting, LightingPalette> = {
    dawn: {
        topTint: "rgba(251, 191, 146, 0.14)",
        bottomTint: "rgba(15, 23, 42, 0.42)",
        label: "Dawn",
        skyHex: "#31243E",
        fogHex: "#3D2B48",
        ambientHex: "#FDE68A",
        ambientIntensity: 0.72,
        keyLightHex: "#FDBA74",
        keyLightIntensity: 1.15,
        focalLightIntensity: 1.45,
    },
    day: {
        topTint: "rgba(255, 250, 235, 0.06)",
        bottomTint: "rgba(15, 23, 42, 0.34)",
        label: "Day",
        skyHex: "#2A4365",
        fogHex: "#2C4A6E",
        ambientHex: "#F8FAFC",
        ambientIntensity: 0.95,
        keyLightHex: "#FFFBEB",
        keyLightIntensity: 1.35,
        focalLightIntensity: 1.1,
    },
    dusk: {
        topTint: "rgba(139, 92, 246, 0.18)",
        bottomTint: "rgba(15, 23, 42, 0.50)",
        label: "Dusk",
        skyHex: "#1E1B3A",
        fogHex: "#261E42",
        ambientHex: "#C4B5FD",
        ambientIntensity: 0.62,
        keyLightHex: "#F9A8D4",
        keyLightIntensity: 0.85,
        focalLightIntensity: 1.85,
    },
    night: {
        topTint: "rgba(15, 23, 42, 0.34)",
        bottomTint: "rgba(3, 9, 33, 0.62)",
        label: "Night",
        skyHex: "#0B1026",
        fogHex: "#0D132B",
        ambientHex: "#93C5FD",
        ambientIntensity: 0.45,
        keyLightHex: "#BFDBFE",
        keyLightIntensity: 0.58,
        focalLightIntensity: 2.2,
    },
};

export const COMPANION_CABIN_MANIFEST: SceneManifest = {
    sceneId: "companion_cabin",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Companion Cabin",
    subtitle: "Warm 3D firelight and quiet company",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "cabin_plate",
    glowColor: "#F59E0B",
    participantCapacity: 1,
    hasStaticFallback: true,
    allowedStates: ["greet", "idle", "listen", "speak", "sit", "rest"],
    anchors: {
        companion: { x: 0.74, y: 0.56 },
        hearthGlow: { x: 0.23, y: 0.58 },
        windowLight: { x: 0.54, y: 0.36 },
    },
    cameraRig: {
        position: [0.2, 2.05, 5.2],
        target: [0, 0.95, 0],
        fov: 44,
        maxYawRadians: 0.38,
    },
    worldAnchors: {
        companion: [1.25, 0, 0.35],
        focalPoint: [-1.35, 0.65, -0.55],
        propSlot: [-0.25, 0.52, 0.65],
    },
    assetBudget: {
        estimatedSanctuaryMb: 0.2,
        estimatedRigMb: 0.1,
        estimatedTriangles: 1_450,
        estimatedDrawCalls: 22,
        compression: "procedural",
    },
    lighting: SHARED_LIGHTING,
    hotspots: [
        {
            id: "hearth",
            label: "Warm hearth",
            accessibilityHint: "Tend the 3D cabin fire for a calm moment",
            anchor: { x: 0.23, y: 0.58 },
            worldAnchor: [-1.35, 0.65, -0.55],
            triggersState: "rest",
            feedbackCopy: "The hearth crackles softly. Take a slow breath.",
        },
        {
            id: "companion_wave",
            label: "Wave hello",
            accessibilityHint: "Send a quiet wave to your companion",
            anchor: { x: 0.74, y: 0.56 },
            worldAnchor: [1.25, 1.1, 0.35],
            triggersState: "greet",
            feedbackCopy: "waves warmly from the cozy chair.",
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
    glowColor: "#38BDF8",
    participantCapacity: 1,
    hasStaticFallback: true,
    allowedStates: ["greet", "idle", "listen", "sit", "rest", "toss_pebble"],
    anchors: {
        companion: { x: 0.76, y: 0.55 },
        hearthGlow: { x: 0.36, y: 0.62 },
    },
    cameraRig: {
        position: [0.1, 2.2, 5.6],
        target: [0, 0.65, -0.2],
        fov: 45,
        maxYawRadians: 0.42,
    },
    worldAnchors: {
        companion: [1.35, 0.08, 0.55],
        focalPoint: [-0.85, 0.04, -0.35],
        propSlot: [0.25, 0.18, 0.9],
    },
    assetBudget: {
        estimatedSanctuaryMb: 0.2,
        estimatedRigMb: 0.1,
        estimatedTriangles: 1_620,
        estimatedDrawCalls: 24,
        compression: "procedural",
    },
    lighting: SHARED_LIGHTING,
    hotspots: [
        {
            id: "lake_shore",
            label: "Skip a pebble",
            accessibilityHint: "Toss a smooth stone into Reflection Lake",
            anchor: { x: 0.34, y: 0.62 },
            worldAnchor: [-0.85, 0.05, -0.35],
            triggersState: "toss_pebble",
            feedbackCopy: "Soft concentric ripples drift out across the still water.",
        },
    ],
};

export const WORRY_FIRE_MANIFEST: SceneManifest = {
    sceneId: "worry_fire",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Worry Fire",
    subtitle: "Ephemeral release under a starry sky",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "worry_fire",
    glowColor: "#FB923C",
    participantCapacity: 1,
    hasStaticFallback: true,
    allowedStates: ["greet", "idle", "listen", "rest", "release_worry"],
    anchors: {
        companion: { x: 0.76, y: 0.56 },
        hearthGlow: { x: 0.34, y: 0.60 },
    },
    cameraRig: {
        position: [0.0, 2.0, 5.2],
        target: [-0.1, 0.75, 0],
        fov: 45,
        maxYawRadians: 0.44,
    },
    worldAnchors: {
        companion: [1.4, 0, 0.35],
        focalPoint: [-0.7, 0.42, -0.1],
        propSlot: [0.35, 0.22, 0.95],
    },
    assetBudget: {
        estimatedSanctuaryMb: 0.2,
        estimatedRigMb: 0.1,
        estimatedTriangles: 1_580,
        estimatedDrawCalls: 26,
        compression: "procedural",
    },
    lighting: SHARED_LIGHTING,
    hotspots: [
        {
            id: "fire_pit",
            label: "Warm embers",
            accessibilityHint: "Watch the 3D embers lift softly into the night sky",
            anchor: { x: 0.34, y: 0.60 },
            worldAnchor: [-0.7, 0.5, -0.1],
            triggersState: "release_worry",
            feedbackCopy: "Warm embers drift upward and fade into cool night air.",
        },
    ],
};

export const SERENITY_GARDEN_MANIFEST: SceneManifest = {
    sceneId: "serenity_garden",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Serenity Garden",
    subtitle: "Soft 3D botanicals and unhurried gratitude",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "serenity_garden",
    glowColor: "#34D399",
    participantCapacity: 1,
    hasStaticFallback: true,
    allowedStates: ["greet", "idle", "listen", "sit", "rest"],
    anchors: {
        companion: { x: 0.75, y: 0.55 },
        hearthGlow: { x: 0.30, y: 0.54 },
    },
    cameraRig: {
        position: [0.15, 2.15, 5.3],
        target: [0, 0.85, 0],
        fov: 44,
        maxYawRadians: 0.40,
    },
    worldAnchors: {
        companion: [1.28, 0, 0.4],
        focalPoint: [-1.0, 0.55, -0.2],
        propSlot: [-0.05, 0.24, 0.85],
    },
    assetBudget: {
        estimatedSanctuaryMb: 0.2,
        estimatedRigMb: 0.1,
        estimatedTriangles: 1_720,
        estimatedDrawCalls: 25,
        compression: "procedural",
    },
    lighting: SHARED_LIGHTING,
    hotspots: [
        {
            id: "fern_bed",
            label: "Tend the ferns",
            accessibilityHint: "Pause by the sunlit garden ferns",
            anchor: { x: 0.30, y: 0.56 },
            worldAnchor: [-1.0, 0.55, -0.2],
            triggersState: "listen",
            feedbackCopy: "Dew shimmers on the leaves. Notice one gentle thing today.",
        },
    ],
};

export const RESTING_ROOM_MANIFEST: SceneManifest = {
    sceneId: "resting_room",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Resting Room",
    subtitle: "Dim low-stimulation 3D nook for quiet company",
    author: "Geekett Studio",
    rendererType: "spatial-3d",
    backdropKind: "resting_room",
    glowColor: "#A78BFA",
    participantCapacity: 1,
    hasStaticFallback: true,
    allowedStates: ["greet", "idle", "sit", "rest"],
    anchors: {
        companion: { x: 0.75, y: 0.56 },
        hearthGlow: { x: 0.28, y: 0.44 },
    },
    cameraRig: {
        position: [0.0, 1.9, 5.0],
        target: [0, 0.85, 0],
        fov: 42,
        maxYawRadians: 0.30,
    },
    worldAnchors: {
        companion: [1.15, 0, 0.35],
        focalPoint: [-1.15, 1.15, -0.9],
        propSlot: [-0.2, 0.28, 0.65],
    },
    assetBudget: {
        estimatedSanctuaryMb: 0.15,
        estimatedRigMb: 0.1,
        estimatedTriangles: 1_240,
        estimatedDrawCalls: 18,
        compression: "procedural",
    },
    lighting: SHARED_LIGHTING,
    hotspots: [
        {
            id: "window_nook",
            label: "Quiet nook",
            accessibilityHint: "Rest beside the dim moonlit window",
            anchor: { x: 0.28, y: 0.46 },
            worldAnchor: [-1.15, 1.15, -0.9],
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

export function validateSceneManifest(
    manifest: SceneManifest
): { ok: true } | { ok: false; error: string } {
    if (!manifest.sceneId || !/^[a-z0-9_-]{3,50}$/.test(manifest.sceneId)) {
        return { ok: false, error: "Invalid sceneId" };
    }
    if (manifest.manifestVersion < 1) {
        return { ok: false, error: "Invalid manifestVersion" };
    }
    if (!manifest.hasStaticFallback) {
        return { ok: false, error: "Every scene must provide a static reduced-motion fallback" };
    }
    if (manifest.participantCapacity < 1 || manifest.participantCapacity > 4) {
        return { ok: false, error: "Unsupported participantCapacity" };
    }
    if (manifest.allowedStates.length === 0) {
        return { ok: false, error: "Scene must allow at least one companion state" };
    }
    if (manifest.rendererType === "spatial-3d") {
        if (!manifest.cameraRig || !manifest.worldAnchors) {
            return {
                ok: false,
                error: "spatial-3d manifests must define cameraRig and worldAnchors",
            };
        }
        if (manifest.cameraRig.fov < 25 || manifest.cameraRig.fov > 75) {
            return { ok: false, error: "3D cameraRig fov out of comfortable bounds (25..75)" };
        }
        if (manifest.assetBudget) {
            const b = manifest.assetBudget;
            if (b.estimatedSanctuaryMb > MOBILE_3D_BUDGETS.maxSanctuaryMb) {
                return {
                    ok: false,
                    error: `Sanctuary asset (${b.estimatedSanctuaryMb} MB) exceeds ${MOBILE_3D_BUDGETS.maxSanctuaryMb} MB mobile budget`,
                };
            }
            if (b.estimatedRigMb > MOBILE_3D_BUDGETS.maxCompanionRigMb) {
                return {
                    ok: false,
                    error: `Companion rig (${b.estimatedRigMb} MB) exceeds ${MOBILE_3D_BUDGETS.maxCompanionRigMb} MB mobile budget`,
                };
            }
            if (b.estimatedTriangles > MOBILE_3D_BUDGETS.maxVisibleTriangles) {
                return {
                    ok: false,
                    error: `Triangle count (${b.estimatedTriangles}) exceeds ${MOBILE_3D_BUDGETS.maxVisibleTriangles} budget`,
                };
            }
            if (b.estimatedDrawCalls > MOBILE_3D_BUDGETS.maxDrawCalls) {
                return {
                    ok: false,
                    error: `Draw calls (${b.estimatedDrawCalls}) exceed ${MOBILE_3D_BUDGETS.maxDrawCalls} budget`,
                };
            }
        }
    }
    for (const spot of manifest.hotspots) {
        if (!isAllowedSceneState(manifest, spot.triggersState)) {
            return {
                ok: false,
                error: `Hotspot ${spot.id} references disallowed state ${spot.triggersState}`,
            };
        }
        if (
            spot.anchor.x < 0 ||
            spot.anchor.x > 1 ||
            spot.anchor.y < 0 ||
            spot.anchor.y > 1
        ) {
            return { ok: false, error: `Hotspot ${spot.id} anchor out of normalized bounds` };
        }
    }
    return { ok: true };
}
