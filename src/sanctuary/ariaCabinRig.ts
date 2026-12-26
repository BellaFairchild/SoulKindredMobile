/**
 * Optional Aria cabin preview: armchair placement, Show/Hide state, and
 * greeting-to-seated clip resolution. Default is OFF. Missing private assets
 * stay hidden. The armchair, mantel, and camera stay still.
 */

import * as THREE from "three";
import { clone as cloneSkinnedHierarchy } from "three/examples/jsm/utils/SkeletonUtils.js";
import {
    CABIN_EMBER_FADE_Y,
    CABIN_FIREPLACE_NODE,
    CABIN_FLAME_NODE,
    CABIN_HEARTH_GLOW_POSITION,
    CABIN_HEARTH_GLOW_RADIUS,
} from "./cabinFireplaceMotion";
import { FOCUS_HEARTH_COMPANION_ANCHOR } from "./focusHearthAssets";
import { CABIN_RUG_BOUNDS, GIZMO_CABIN_PLACEMENT } from "./gizmoCabinPreview";
import { COMPANION_CABIN_MANIFEST, type Vec3 } from "./sceneManifest";
import { CABIN_MANTEL_SHELF_BOUNDS, WARM_HEARTH_EMBER_PLACEMENT } from "./warmHearthEmberCabin";
import {
    calibrateAriaMaterialsForUnlitCabin,
    disposeAriaRuntime,
} from "./ariaMaterials";

export const ARIA_DEFAULT_VISIBLE = false;
export const ARIA_CABIN_SCALE = 1;
export const ARIA_MIXER_DELTA_MIN = 0;
export const ARIA_MIXER_DELTA_MAX = 0.05;
export const ARIA_GREETING_CROSSFADE_SECONDS = 0.4;
export const ARIA_CABIN_FLOOR_Y = 0.05;

export const ARIA_GREETING_CLIP_PATTERNS = ["greet", "wave", "hello", "welcome"] as const;
export const ARIA_SEATED_CLIP_PATTERNS = ["sit", "idle", "breathe", "rest"] as const;

/** SK_armchair bounds from cozy_cabin_baked_jpeg_v3.glb. The chair mesh stays still. */
export const CABIN_ARMCHAIR_BOUNDS = {
    node: "SK_armchair",
    minX: -0.8288682699203491,
    maxX: 1.0601798295974731,
    minY: 0.05032152310013771,
    maxY: 1.589740514755249,
    minZ: -2.3535702228546143,
    maxZ: -0.4993552565574646,
} as const;

/** SK_roundtable bounds from cozy_cabin_baked_jpeg_v3.glb. */
export const CABIN_ROUND_TABLE_BOUNDS = {
    node: "SK_roundtable",
    minX: -1.8372383117675781,
    maxX: -0.8627617359161377,
    minY: 0.05000000074505806,
    maxY: 0.4919753670692444,
    minZ: -0.037238240242004395,
    maxZ: 0.9372382164001465,
} as const;

export const CABIN_DEFAULT_CAMERA_POSITION: Vec3 =
    COMPANION_CABIN_MANIFEST.cameraRig?.position ?? [-1.5, 1.55, 2.3];

export function resolveAriaFacingCameraYaw(
    seat: Vec3 = FOCUS_HEARTH_COMPANION_ANCHOR,
    camera: Vec3 = CABIN_DEFAULT_CAMERA_POSITION
): number {
    return Math.atan2(camera[0] - seat[0], camera[2] - seat[2]);
}

/**
 * Seat Aria on the approved Focus Hearth armchair. Root stays on the cabin
 * floor under the seat so a ground-rooted sit clip can settle into the chair.
 */
export const ARIA_CABIN_PLACEMENT = {
    position: [
        FOCUS_HEARTH_COMPANION_ANCHOR[0],
        ARIA_CABIN_FLOOR_Y,
        FOCUS_HEARTH_COMPANION_ANCHOR[2],
    ] as Vec3,
    rotationY: resolveAriaFacingCameraYaw(),
    scale: ARIA_CABIN_SCALE,
    seatAnchor: FOCUS_HEARTH_COMPANION_ANCHOR,
    armchairNode: CABIN_ARMCHAIR_BOUNDS.node,
    movesArmchair: false,
    movesMantel: false,
    movesCamera: false,
} as const;

export type AriaCabinPreviewState = {
    sceneId: string;
    assetAvailable: boolean;
    showToggle: boolean;
    visible: boolean;
    scale: number;
    position: Vec3;
};

export type AriaClipResolution = {
    greeting: THREE.AnimationClip | null;
    seated: THREE.AnimationClip | null;
    fallback: THREE.AnimationClip | null;
};

export type AriaRigPlayback = {
    mixer: THREE.AnimationMixer;
    greetingAction: THREE.AnimationAction | null;
    seatedAction: THREE.AnimationAction | null;
    clips: AriaClipResolution;
    animate: boolean;
    greetingPlayed: boolean;
    started: boolean;
    setAnimate: (animate: boolean) => void;
    update: (delta: number) => void;
    dispose: () => void;
};

export function isAriaCabinPreviewScene(sceneId: string): boolean {
    return sceneId === "companion_cabin" || sceneId === "cozy-cabin";
}

export function resolveAriaCabinPreview(input: {
    sceneId: string;
    assetAvailable: boolean;
    visible: boolean;
}): AriaCabinPreviewState {
    const cabin = isAriaCabinPreviewScene(input.sceneId);
    const assetAvailable = Boolean(input.assetAvailable) && cabin;
    const showToggle = assetAvailable;
    const visible = showToggle && Boolean(input.visible);
    return {
        sceneId: input.sceneId,
        assetAvailable,
        showToggle,
        visible,
        scale: ARIA_CABIN_SCALE,
        position: ARIA_CABIN_PLACEMENT.position,
    };
}

export function shouldRenderAriaInCabin(state: AriaCabinPreviewState): boolean {
    return state.visible && state.assetAvailable && isAriaCabinPreviewScene(state.sceneId);
}

export function toggleAriaVisibility(state: AriaCabinPreviewState): AriaCabinPreviewState {
    if (!state.showToggle) {
        return { ...state, visible: false };
    }
    return { ...state, visible: !state.visible };
}

export function clampAriaMixerDelta(delta: number): number {
    if (!Number.isFinite(delta)) return ARIA_MIXER_DELTA_MIN;
    return Math.min(ARIA_MIXER_DELTA_MAX, Math.max(ARIA_MIXER_DELTA_MIN, delta));
}

function clipNameMatches(name: string, patterns: readonly string[]): boolean {
    const lowered = name.toLowerCase();
    return patterns.some((pattern) => lowered.includes(pattern));
}

function findClipByPatterns(
    clips: readonly THREE.AnimationClip[],
    patterns: readonly string[],
    exclude?: THREE.AnimationClip | null
): THREE.AnimationClip | null {
    for (const pattern of patterns) {
        const match = clips.find(
            (clip) => clip !== exclude && clip.name.toLowerCase().includes(pattern)
        );
        if (match) return match;
    }
    return null;
}

export function resolveAriaAnimationClips(
    clips: readonly THREE.AnimationClip[] | null | undefined
): AriaClipResolution {
    const available = Array.isArray(clips) ? clips.filter((clip) => clip && clip.name) : [];
    const greeting = findClipByPatterns(available, ARIA_GREETING_CLIP_PATTERNS);
    const seatedDistinct = findClipByPatterns(available, ARIA_SEATED_CLIP_PATTERNS, greeting);
    const seated =
        seatedDistinct ??
        (available.length === 1 && greeting && clipNameMatches(greeting.name, ARIA_SEATED_CLIP_PATTERNS)
            ? greeting
            : null) ??
        available.find((clip) => clip !== greeting) ??
        greeting ??
        available[0] ??
        null;
    return {
        greeting,
        seated,
        fallback: seated ?? greeting ?? available[0] ?? null,
    };
}

function freezeAction(action: THREE.AnimationAction | null, time = 0) {
    if (!action) return;
    action.enabled = true;
    action.reset();
    action.setEffectiveWeight(1);
    action.play();
    action.paused = true;
    action.time = time;
}

export function applyAriaRestingSeatedPose(
    mixer: THREE.AnimationMixer,
    clips: AriaClipResolution
): void {
    mixer.stopAllAction();
    const restClip = clips.seated ?? clips.fallback;
    if (!restClip) {
        mixer.update(0);
        return;
    }
    const action = mixer.clipAction(restClip);
    freezeAction(action, 0);
    mixer.update(0);
}

export function createAriaRigPlayback(options: {
    root: THREE.Object3D;
    clips: readonly THREE.AnimationClip[] | null | undefined;
    animate: boolean;
}): AriaRigPlayback {
    const mixer = new THREE.AnimationMixer(options.root);
    const clips = resolveAriaAnimationClips(options.clips);
    const greetingAction = clips.greeting ? mixer.clipAction(clips.greeting) : null;
    const seatedAction = clips.seated ? mixer.clipAction(clips.seated) : null;

    const playback: AriaRigPlayback = {
        mixer,
        greetingAction,
        seatedAction,
        clips,
        animate: Boolean(options.animate),
        greetingPlayed: false,
        started: false,
        setAnimate(animate: boolean) {
            const next = Boolean(animate);
            if (playback.started && playback.animate === next) {
                return;
            }
            playback.started = true;
            playback.animate = next;
            if (!playback.animate) {
                applyAriaRestingSeatedPose(mixer, clips);
                return;
            }
            startAriaAnimatedPlayback(playback);
        },
        update(delta: number) {
            if (!playback.animate) return;
            mixer.update(clampAriaMixerDelta(delta));
        },
        dispose() {
            mixer.stopAllAction();
            mixer.uncacheRoot(options.root);
        },
    };

    const onFinished = (event: { action: THREE.AnimationAction }) => {
        if (!playback.animate) return;
        if (!greetingAction || event.action !== greetingAction) return;
        if (!seatedAction || seatedAction === greetingAction) {
            greetingAction.paused = true;
            return;
        }
        greetingAction.crossFadeTo(seatedAction, ARIA_GREETING_CROSSFADE_SECONDS, false);
        seatedAction.enabled = true;
        seatedAction.setLoop(THREE.LoopRepeat, Infinity);
        seatedAction.play();
    };
    mixer.addEventListener("finished", onFinished as never);

    const originalDispose = playback.dispose;
    playback.dispose = () => {
        mixer.removeEventListener("finished", onFinished as never);
        originalDispose();
    };

    playback.setAnimate(playback.animate);
    return playback;
}

function startAriaAnimatedPlayback(playback: AriaRigPlayback) {
    const { mixer, greetingAction, seatedAction, clips } = playback;
    mixer.stopAllAction();

    if (greetingAction && !playback.greetingPlayed) {
        playback.greetingPlayed = true;
        greetingAction.reset();
        greetingAction.enabled = true;
        greetingAction.setLoop(THREE.LoopOnce, 1);
        greetingAction.clampWhenFinished = true;
        greetingAction.play();
        if (seatedAction && seatedAction !== greetingAction) {
            seatedAction.reset();
            seatedAction.enabled = true;
            seatedAction.setLoop(THREE.LoopRepeat, Infinity);
            seatedAction.setEffectiveWeight(0);
        }
        return;
    }

    const loopAction = seatedAction ?? greetingAction;
    if (!loopAction) {
        applyAriaRestingSeatedPose(mixer, clips);
        playback.animate = true;
        return;
    }
    loopAction.reset();
    loopAction.enabled = true;
    loopAction.setEffectiveWeight(1);
    loopAction.setLoop(
        loopAction === greetingAction && !seatedAction ? THREE.LoopOnce : THREE.LoopRepeat,
        loopAction === greetingAction && !seatedAction ? 1 : Infinity
    );
    loopAction.clampWhenFinished = loopAction === greetingAction && !seatedAction;
    loopAction.play();
}

export function cloneAriaForRuntime(source: THREE.Object3D): THREE.Object3D {
    const cloned = cloneSkinnedHierarchy(source);
    cloned.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        if (mesh.geometry) mesh.geometry = mesh.geometry.clone();
        if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((material) => material.clone());
        } else if (mesh.material) {
            mesh.material = mesh.material.clone();
        }
    });
    calibrateAriaMaterialsForUnlitCabin(cloned);
    return cloned;
}

export function ariaRuntimeKeepsSkinnedBindings(root: THREE.Object3D): boolean {
    let sawSkinned = false;
    let intact = true;
    root.traverse((obj) => {
        const mesh = obj as THREE.SkinnedMesh;
        if (!mesh.isSkinnedMesh) return;
        sawSkinned = true;
        if (!mesh.skeleton || mesh.skeleton.bones.length === 0) {
            intact = false;
        }
    });
    return sawSkinned ? intact : true;
}

export function disposeAriaPlaybackAndRuntime(
    playback: AriaRigPlayback | null,
    root: THREE.Object3D | null
) {
    playback?.dispose();
    if (root) disposeAriaRuntime(root);
}

function xzInside(
    position: Vec3,
    bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
): boolean {
    return (
        position[0] >= bounds.minX &&
        position[0] <= bounds.maxX &&
        position[2] >= bounds.minZ &&
        position[2] <= bounds.maxZ
    );
}

export function isAriaSeatedInCabinArmchair(
    position: Vec3 = ARIA_CABIN_PLACEMENT.position
): boolean {
    return (
        xzInside(position, CABIN_ARMCHAIR_BOUNDS) &&
        position[1] >= CABIN_RUG_BOUNDS.minY - 0.001 &&
        position[1] <= FOCUS_HEARTH_COMPANION_ANCHOR[1] + 0.001 &&
        Math.abs(position[0] - FOCUS_HEARTH_COMPANION_ANCHOR[0]) < 0.05 &&
        Math.abs(position[2] - FOCUS_HEARTH_COMPANION_ANCHOR[2]) < 0.05
    );
}

export function isAriaClearOfCabinObstacles(
    position: Vec3 = ARIA_CABIN_PLACEMENT.position
): boolean {
    const glowTop = CABIN_HEARTH_GLOW_POSITION[1] + CABIN_HEARTH_GLOW_RADIUS;
    const gizmo = GIZMO_CABIN_PLACEMENT.position;
    const dx = position[0] - gizmo[0];
    const dz = position[2] - gizmo[2];
    const distanceToGizmo = Math.hypot(dx, dz);
    return (
        isAriaSeatedInCabinArmchair(position) &&
        !xzInside(position, CABIN_ROUND_TABLE_BOUNDS) &&
        distanceToGizmo > 1.2 &&
        position[2] > CABIN_ARMCHAIR_BOUNDS.minZ &&
        position[2] < GIZMO_CABIN_PLACEMENT.position[2] - 0.6 &&
        position[1] < CABIN_EMBER_FADE_Y &&
        position[1] < glowTop + 0.2 &&
        position[1] < CABIN_MANTEL_SHELF_BOUNDS.minY - 0.8 &&
        position[1] < WARM_HEARTH_EMBER_PLACEMENT.position[1] - 1
    );
}

export function cabinArmchairKeepsFurnitureStill(): {
    armchairNode: typeof CABIN_ARMCHAIR_BOUNDS.node;
    fireplaceNode: typeof CABIN_FIREPLACE_NODE;
    flameNode: typeof CABIN_FLAME_NODE;
    movesArmchair: false;
    movesMantel: false;
    movesCamera: false;
} {
    return {
        armchairNode: CABIN_ARMCHAIR_BOUNDS.node,
        fireplaceNode: CABIN_FIREPLACE_NODE,
        flameNode: CABIN_FLAME_NODE,
        movesArmchair: false,
        movesMantel: false,
        movesCamera: false,
    };
}
