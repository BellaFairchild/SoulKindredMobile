/**
 * Versioned SceneManifest contract for SoulKindred's Living Sanctuary engine.
 *
 * Built for 2.5D stylized living art first (60 FPS on midrange Android,
 * zero heavy WebGL/GLB dependency) while keeping the manifest schema clean
 * for future Creator World Packs (Horizon 3) and optional 3D/spatial renderers (Horizon 4).
 */

export const SCENE_MANIFEST_VERSION = 1;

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
    lighting: Record<TimeOfDayLighting, LightingPalette>;
    hotspots: readonly SceneHotspot[];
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

export const COMPANION_CABIN_MANIFEST: SceneManifest = {
    sceneId: "companion_cabin",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Companion Cabin",
    subtitle: "Warm firelight and quiet company",
    author: "Geekett Studio",
    rendererType: "living-2.5d",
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
};

export const REFLECTION_LAKE_MANIFEST: SceneManifest = {
    sceneId: "reflection_lake",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Reflection Lake",
    subtitle: "Still twilight water for quiet intentions",
    author: "Geekett Studio",
    rendererType: "living-2.5d",
    backdropKind: "reflection_lake",
    glowColor: "#38BDF8",
    participantCapacity: 1,
    hasStaticFallback: true,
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
};

export const WORRY_FIRE_MANIFEST: SceneManifest = {
    sceneId: "worry_fire",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Worry Fire",
    subtitle: "Ephemeral release under a quiet sky",
    author: "Geekett Studio",
    rendererType: "living-2.5d",
    backdropKind: "worry_fire",
    glowColor: "#FB923C",
    participantCapacity: 1,
    hasStaticFallback: true,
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
};

export const RESTING_ROOM_MANIFEST: SceneManifest = {
    sceneId: "resting_room",
    manifestVersion: SCENE_MANIFEST_VERSION,
    title: "Resting Room",
    subtitle: "Low-stimulation sanctuary for quiet company",
    author: "Geekett Studio",
    rendererType: "living-2.5d",
    backdropKind: "resting_room",
    glowColor: "#A78BFA",
    participantCapacity: 1,
    hasStaticFallback: true,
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
    return { ok: true };
}
