/**
 * Focus Hearth (Quiet Together / Cozy Desk V1) camera, companion seat, and
 * time-of-day stills. Pure data + helpers so tests and share-card code can
 * resolve assets without booting the 3D viewport.
 */

import {
    COMPANION_CABIN_MANIFEST,
    resolveTimeOfDay,
    type CameraRig,
    type SceneManifest,
    type TimeOfDayLighting,
    type Vec3,
} from "./sceneManifest";

/** Front-facing armchair seat in glTF Y-up, from the verified Focus Hearth layout. */
export const FOCUS_HEARTH_COMPANION_ANCHOR: Vec3 = [0.159, 0.55, -1.48];

/** SK_FocusHearthCam in glTF Y-up, matching the portrait stills. */
export const FOCUS_HEARTH_CAMERA_RIG: CameraRig =
    COMPANION_CABIN_MANIFEST.focusHearthCameraRig ?? COMPANION_CABIN_MANIFEST.cameraRig!;

export type FocusHearthStill = {
    timeOfDay: TimeOfDayLighting;
    assetRef: string;
    width: 1080;
    height: 1920;
    format: "JPEG";
};

export const FOCUS_HEARTH_STILLS: Record<TimeOfDayLighting, FocusHearthStill> = {
    dawn: {
        timeOfDay: "dawn",
        assetRef: "assets/images/sanctuaries/focus-hearth/focus_hearth_dawn.jpg",
        width: 1080,
        height: 1920,
        format: "JPEG",
    },
    day: {
        timeOfDay: "day",
        assetRef: "assets/images/sanctuaries/focus-hearth/focus_hearth_day.jpg",
        width: 1080,
        height: 1920,
        format: "JPEG",
    },
    dusk: {
        timeOfDay: "dusk",
        assetRef: "assets/images/sanctuaries/focus-hearth/focus_hearth_dusk.jpg",
        width: 1080,
        height: 1920,
        format: "JPEG",
    },
    night: {
        timeOfDay: "night",
        assetRef: "assets/images/sanctuaries/focus-hearth/focus_hearth_night.jpg",
        width: 1080,
        height: 1920,
        format: "JPEG",
    },
};

export const FOCUS_HEARTH_STILL_ORDER: readonly TimeOfDayLighting[] = [
    "dawn",
    "day",
    "dusk",
    "night",
];

/** Pick the Focus Hearth still for a lighting bucket or a 24-hour clock hour. */
export function pickFocusHearthStill(
    timeOfDayOrHour: TimeOfDayLighting | number
): FocusHearthStill {
    const timeOfDay =
        typeof timeOfDayOrHour === "number"
            ? resolveTimeOfDay(timeOfDayOrHour)
            : timeOfDayOrHour;
    return FOCUS_HEARTH_STILLS[timeOfDay];
}

export function isCabinSanctuary(manifest: SceneManifest): boolean {
    return manifest.sceneId === "companion_cabin" || manifest.sceneId === "cozy-cabin";
}

/** Use the Focus Hearth camera while Quiet Together is active on the cabin. */
export function resolveSanctuaryCameraRig(
    manifest: SceneManifest,
    quietTogether = false
): CameraRig | undefined {
    if (quietTogether && isCabinSanctuary(manifest) && manifest.focusHearthCameraRig) {
        return manifest.focusHearthCameraRig;
    }
    return manifest.cameraRig;
}
