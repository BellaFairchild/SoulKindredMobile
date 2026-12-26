/**
 * Worry Fire campfire time-of-day stills. Pure data + helpers so tests and
 * 2D fallback code can resolve assets without booting the 3D viewport.
 */

import {
    resolveTimeOfDay,
    type SceneBackdropKind,
    type TimeOfDayLighting,
} from "./sceneManifest";

export type WorryFireStill = {
    timeOfDay: TimeOfDayLighting;
    assetRef: string;
    width: 1080;
    height: 1920;
    format: "JPEG";
};

export const WORRY_FIRE_STILLS: Record<TimeOfDayLighting, WorryFireStill> = {
    dawn: {
        timeOfDay: "dawn",
        assetRef: "assets/images/sanctuaries/worry-fire/worry_fire_dawn.jpg",
        width: 1080,
        height: 1920,
        format: "JPEG",
    },
    day: {
        timeOfDay: "day",
        assetRef: "assets/images/sanctuaries/worry-fire/worry_fire_day.jpg",
        width: 1080,
        height: 1920,
        format: "JPEG",
    },
    dusk: {
        timeOfDay: "dusk",
        assetRef: "assets/images/sanctuaries/worry-fire/worry_fire_dusk.jpg",
        width: 1080,
        height: 1920,
        format: "JPEG",
    },
    night: {
        timeOfDay: "night",
        assetRef: "assets/images/sanctuaries/worry-fire/worry_fire_night.jpg",
        width: 1080,
        height: 1920,
        format: "JPEG",
    },
};

export const WORRY_FIRE_STILL_ORDER: readonly TimeOfDayLighting[] = [
    "dawn",
    "day",
    "dusk",
    "night",
];

/** Pick the Worry Fire still for a lighting bucket or a 24-hour clock hour. */
export function pickWorryFireStill(
    timeOfDayOrHour: TimeOfDayLighting | number
): WorryFireStill {
    const timeOfDay =
        typeof timeOfDayOrHour === "number"
            ? resolveTimeOfDay(timeOfDayOrHour)
            : timeOfDayOrHour;
    return WORRY_FIRE_STILLS[timeOfDay];
}

/**
 * 2D fallback still for Worry Fire. Weak phones, reduced motion, web, and
 * WebGL errors all use this lookup so the matching dawn/day/dusk/night
 * campfire still is shown.
 */
export function resolveWorryFireFallbackStill(
    backdropKind: SceneBackdropKind | undefined,
    timeOfDayOrHour: TimeOfDayLighting | number
): WorryFireStill | null {
    if (backdropKind !== "worry_fire") return null;
    return pickWorryFireStill(timeOfDayOrHour);
}
