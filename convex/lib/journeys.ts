/**
 * Pure server-owned rules for Phase 6: Calm Journeys, Co-Presence, Keepsakes,
 * Earned-Only Sparks Ledger, and Kindred Boutique.
 *
 * Non-negotiables:
 * - Sparks are earned-only (40/day routine cap + one-time discovery/milestone bonuses).
 * - No cash conversion, no loot boxes, no paid streak repairs, no leaderboards.
 * - Worry Fire is strictly ephemeral: raw worry text is never accepted or persisted.
 * - Crisis support, privacy controls, memory erasure, Rest Mode, and wellness stay free.
 */

export const JOURNEYS_RULE_VERSION = 1;
export const DAILY_ROUTINE_SPARKS_CAP = 40;
export const DISCOVERY_BONUS_SPARKS = 15;

export const JOURNEY_DESTINATION_IDS = [
    "companion_cabin",
    "reflection_lake",
    "worry_fire",
    "serenity_garden",
    "resting_room",
] as const;

export type JourneyDestinationId = (typeof JOURNEY_DESTINATION_IDS)[number];

export type JourneyDestination = {
    id: JourneyDestinationId;
    title: string;
    subtitle: string;
    ritualTitle: string;
    ritualPrompt: string;
    activityType: RoutineSparksActivity;
    keepsakeId?: KeepsakeId;
    discoveryBonusEligible: boolean;
    ephemeralOnly?: boolean;
};

export const ROUTINE_SPARKS_ACTIVITIES = [
    "daily_checkin",
    "mindful_moment",
    "reflect_release",
    "journey_together",
    "gratitude",
    "quiet_together",
] as const;

export type RoutineSparksActivity = (typeof ROUTINE_SPARKS_ACTIVITIES)[number];

export type SparksActivityType =
    | RoutineSparksActivity
    | "discover_destination"
    | "milestone_grant"
    | "boutique_redemption";

export const ROUTINE_SPARKS_AMOUNTS: Record<RoutineSparksActivity, number> = {
    daily_checkin: 10,
    mindful_moment: 8,
    reflect_release: 10,
    journey_together: 10,
    gratitude: 8,
    quiet_together: 12,
};

export const KEEPSAKE_IDS = [
    "smooth_lake_pebble",
    "warm_ember_ash",
    "pressed_fern_leaf",
    "soft_starlight_bell",
] as const;

export type KeepsakeId = (typeof KEEPSAKE_IDS)[number];

export type KeepsakeDefinition = {
    id: KeepsakeId;
    title: string;
    destinationId: JourneyDestinationId;
    description: string;
    badgeSymbol: string;
};

export const KEEPSAKE_CATALOG: Record<KeepsakeId, KeepsakeDefinition> = {
    smooth_lake_pebble: {
        id: "smooth_lake_pebble",
        title: "Smooth Lake Pebble",
        destinationId: "reflection_lake",
        description: "Earned on your first stone toss at Reflection Lake.",
        badgeSymbol: "◎",
    },
    warm_ember_ash: {
        id: "warm_ember_ash",
        title: "Warm Hearth Ember",
        destinationId: "worry_fire",
        description: "Earned on your first ephemeral release at the Worry Fire.",
        badgeSymbol: "✦",
    },
    pressed_fern_leaf: {
        id: "pressed_fern_leaf",
        title: "Pressed Fern Leaf",
        destinationId: "serenity_garden",
        description: "Earned on your first calm moment tending Serenity Garden.",
        badgeSymbol: "❀",
    },
    soft_starlight_bell: {
        id: "soft_starlight_bell",
        title: "Quiet Starlight Bell",
        destinationId: "resting_room",
        description: "Earned after resting or completing a Quiet Together session.",
        badgeSymbol: "☾",
    },
};

export const JOURNEY_DESTINATIONS: Record<JourneyDestinationId, JourneyDestination> = {
    companion_cabin: {
        id: "companion_cabin",
        title: "Companion Cabin",
        subtitle: "Warm firelight and gentle company",
        ritualTitle: "Pause by the Hearth",
        ritualPrompt: "Take three unhurried breaths beside the cabin fire.",
        activityType: "mindful_moment",
        discoveryBonusEligible: false,
    },
    reflection_lake: {
        id: "reflection_lake",
        title: "Reflection Lake",
        subtitle: "Still twilight water for quiet intentions",
        ritualTitle: "Toss a Pebble",
        ritualPrompt: "Watch a gentle ripple carry one calm intention across the water.",
        activityType: "journey_together",
        keepsakeId: "smooth_lake_pebble",
        discoveryBonusEligible: true,
    },
    worry_fire: {
        id: "worry_fire",
        title: "Worry Fire",
        subtitle: "Ephemeral release under a quiet sky",
        ritualTitle: "Release to the Fire",
        ritualPrompt: "Write something heavy locally and watch it lift away. Nothing you type here is saved.",
        activityType: "reflect_release",
        keepsakeId: "warm_ember_ash",
        discoveryBonusEligible: true,
        ephemeralOnly: true,
    },
    serenity_garden: {
        id: "serenity_garden",
        title: "Serenity Garden",
        subtitle: "Soft greenery and unhurried gratitude",
        ritualTitle: "Tend the Garden",
        ritualPrompt: "Notice one small steady thing from today while watering the ferns.",
        activityType: "gratitude",
        keepsakeId: "pressed_fern_leaf",
        discoveryBonusEligible: true,
    },
    resting_room: {
        id: "resting_room",
        title: "Resting Room",
        subtitle: "Low-stimulation sanctuary for quiet company",
        ritualTitle: "Rest Together",
        ritualPrompt: "Dim the light and sit quietly. No typing, no goals, no pressure.",
        activityType: "mindful_moment",
        keepsakeId: "soft_starlight_bell",
        discoveryBonusEligible: true,
    },
};

export type BoutiqueCategory = "room_decor" | "companion_style" | "sanctuary_ambient";

export type BoutiqueItem = {
    id: string;
    title: string;
    description: string;
    category: BoutiqueCategory;
    sparksCost: number;
    previewAccent: string;
};

// Direct transparent cosmetic catalog — earned Sparks only, zero loot boxes, zero real-money gating.
export const BOUTIQUE_CATALOG: readonly BoutiqueItem[] = [
    {
        id: "lantern_amber",
        title: "Amber Hearth Lantern",
        description: "Soft honey-toned lantern glow for your evening cabin corner.",
        category: "room_decor",
        sparksCost: 30,
        previewAccent: "#F59E0B",
    },
    {
        id: "tea_kettle_clay",
        title: "Clay Matcha Kettle",
        description: "A warm hand-thrown kettle steaming quietly on the hearth table.",
        category: "room_decor",
        sparksCost: 40,
        previewAccent: "#D97706",
    },
    {
        id: "knit_throw_sage",
        title: "Sage Knit Throw",
        description: "Cozy moss-colored woven throw draped across the reading chair.",
        category: "companion_style",
        sparksCost: 50,
        previewAccent: "#10B981",
    },
    {
        id: "firefly_jar",
        title: "Twilight Firefly Jar",
        description: "Gentle drifting fireflies along the lakeside window sill.",
        category: "sanctuary_ambient",
        sparksCost: 60,
        previewAccent: "#38BDF8",
    },
    {
        id: "rain_chime_copper",
        title: "Copper Rain Chime",
        description: "Quiet raindrop shimmer beneath the Serenity Garden eaves.",
        category: "sanctuary_ambient",
        sparksCost: 75,
        previewAccent: "#8B5CF6",
    },
    {
        id: "stargazer_scarf",
        title: "Stargazer Scarf",
        description: "Deep indigo woven scarf dotted with pale silver starlight.",
        category: "companion_style",
        sparksCost: 90,
        previewAccent: "#6366F1",
    },
] as const;

export const ALLOWED_COPRESENCE_MINUTES = [5, 15, 25, 45] as const;
export type CoPresencePresetMinutes = (typeof ALLOWED_COPRESENCE_MINUTES)[number];

export function isValidDestinationId(value: string): value is JourneyDestinationId {
    return (JOURNEY_DESTINATION_IDS as readonly string[]).includes(value);
}

export function isRoutineSparksActivity(value: string): value is RoutineSparksActivity {
    return (ROUTINE_SPARKS_ACTIVITIES as readonly string[]).includes(value);
}

export function getBoutiqueItem(itemId: string): BoutiqueItem | null {
    return BOUTIQUE_CATALOG.find((item) => item.id === itemId) ?? null;
}

/**
 * Computes the capped Sparks grant for a routine activity on a given localDate.
 * Never exceeds DAILY_ROUTINE_SPARKS_CAP (40/day) and never returns negative numbers.
 */
export function computeCappedRoutineSparks(params: {
    activityType: RoutineSparksActivity;
    routineEarnedToday: number;
}): { granted: number; capped: boolean; remainingToday: number } {
    const earned = Math.max(0, Math.floor(params.routineEarnedToday));
    const remainingBefore = Math.max(0, DAILY_ROUTINE_SPARKS_CAP - earned);
    const baseReward = ROUTINE_SPARKS_AMOUNTS[params.activityType];
    const granted = Math.min(baseReward, remainingBefore);
    return {
        granted,
        capped: granted < baseReward,
        remainingToday: Math.max(0, remainingBefore - granted),
    };
}
