import { WORRY_FIRE_STILLS } from "./worryFireAssets";

/** Static requires so Metro packages the Worry Fire stills with the app bundle. */
export const WORRY_FIRE_STILL_MODULES = {
    dawn: require("../../assets/images/sanctuaries/worry-fire/worry_fire_dawn.jpg"),
    day: require("../../assets/images/sanctuaries/worry-fire/worry_fire_day.jpg"),
    dusk: require("../../assets/images/sanctuaries/worry-fire/worry_fire_dusk.jpg"),
    night: require("../../assets/images/sanctuaries/worry-fire/worry_fire_night.jpg"),
} as const;

export function resolveWorryFireStillModule(
    timeOfDay: keyof typeof WORRY_FIRE_STILL_MODULES
): number {
    return WORRY_FIRE_STILL_MODULES[timeOfDay];
}

export function worryFireStillAssetRef(
    timeOfDay: keyof typeof WORRY_FIRE_STILLS
): string {
    return WORRY_FIRE_STILLS[timeOfDay].assetRef;
}
