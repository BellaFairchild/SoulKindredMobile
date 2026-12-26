/**
 * Static requires so Metro packages the approved CC0 loops offline.
 * Keep every path literal. Do not stream from Freesound or any remote host.
 */

import type { SanctuaryAmbientLoopId } from "./sanctuaryAmbientCatalog";

export const SANCTUARY_AMBIENT_MODULES: Record<SanctuaryAmbientLoopId, number> = {
    companion_cabin: require("../../assets/audio/sanctuaries/Focus_Hearth_Cabin_Ganilder_Loop.mp3"),
    worry_fire: require("../../assets/audio/sanctuaries/Worry_Fire_Lakeside_Embers_v3.mp3"),
    reflection_lake: require("../../assets/audio/sanctuaries/Reflection_Lake_Quiet_Dock_v1.mp3"),
    cozy_desk: require("../../assets/audio/sanctuaries/Cozy_Desk_MaxOnStims_Rain_Loop.mp3"),
};
