import { FOCUS_HEARTH_STILLS } from "./focusHearthAssets";

/** Static requires so Metro packages the Focus Hearth stills with the app bundle. */
export const FOCUS_HEARTH_STILL_MODULES = {
    dawn: require("../../assets/images/sanctuaries/focus-hearth/focus_hearth_dawn.jpg"),
    day: require("../../assets/images/sanctuaries/focus-hearth/focus_hearth_day.jpg"),
    dusk: require("../../assets/images/sanctuaries/focus-hearth/focus_hearth_dusk.jpg"),
    night: require("../../assets/images/sanctuaries/focus-hearth/focus_hearth_night.jpg"),
} as const;

export function resolveFocusHearthStillModule(
    timeOfDay: keyof typeof FOCUS_HEARTH_STILL_MODULES
): number {
    return FOCUS_HEARTH_STILL_MODULES[timeOfDay];
}

export function focusHearthStillAssetRef(
    timeOfDay: keyof typeof FOCUS_HEARTH_STILLS
): string {
    return FOCUS_HEARTH_STILLS[timeOfDay].assetRef;
}
