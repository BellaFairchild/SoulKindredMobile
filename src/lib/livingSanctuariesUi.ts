import {
    JOURNEY_DESTINATION_IDS,
    JOURNEY_DESTINATIONS,
    type JourneyDestinationId,
} from "../../convex/lib/journeys";

/** Vertical Living Sanctuaries order from the Bella-approved mockup. */
export const LIVING_SANCTUARY_ORDER: readonly JourneyDestinationId[] = JOURNEY_DESTINATION_IDS;

export const LIVING_SANCTUARY_LIST_A11Y = {
    accessibilityRole: "radiogroup" as const,
    accessibilityLabel: "Living Sanctuaries",
};

export const SELECTED_PILL_GRADIENT = ["#0878A8", "#2563EB", "#6D28D9"] as const;
export const LIGHT_PILL_OUTLINE = ["#0878A8", "#2563EB", "#6D28D9"] as const;
export const DARK_PILL_OUTLINE = ["#38BDF8", "#8B5CF6", "#A78BFA"] as const;
export const LIGHT_TIMER_BORDER = ["#1A93BA", "#2563EB", "#6D28D9"] as const;
export const DARK_TIMER_BORDER = ["#38BDF8", "#8B5CF6", "#A78BFA"] as const;
export const CHECK_BADGE_BG = "rgba(3,9,33,0.28)";
export const LIGHT_UNSELECTED_SURFACE = "#FFFFFF";
export const DARK_UNSELECTED_SURFACE = "#1E2F55";
export const NUNITO_BOLD = "Nunito_700Bold";

export function sanctuaryTitle(id: JourneyDestinationId): string {
    return JOURNEY_DESTINATIONS[id].title;
}

export function sanctuaryRadioA11y(selectedId: JourneyDestinationId, id: JourneyDestinationId) {
    const checked = selectedId === id;
    return {
        accessibilityRole: "radio" as const,
        accessibilityState: { checked },
        accessibilityLabel: sanctuaryTitle(id),
        checked,
    };
}

export function durationRadioA11y(selectedMinutes: number, minutes: number) {
    const checked = selectedMinutes === minutes;
    return {
        accessibilityRole: "radio" as const,
        accessibilityState: { checked },
        accessibilityLabel: `${minutes} min`,
        checked,
    };
}

export function livingSanctuaryPalette(isDark: boolean) {
    return {
        selectedGradient: SELECTED_PILL_GRADIENT,
        outlineGradient: isDark ? DARK_PILL_OUTLINE : LIGHT_PILL_OUTLINE,
        timerBorder: isDark ? DARK_TIMER_BORDER : LIGHT_TIMER_BORDER,
        unselectedSurface: isDark ? DARK_UNSELECTED_SURFACE : LIGHT_UNSELECTED_SURFACE,
        unselectedLabel: isDark ? "#F6FBFF" : "#0F2A44",
        unselectedIcon: isDark ? "#73F4FF" : "#0878A8",
        selectedLabel: "#FFFFFF",
        selectedRing: isDark ? "#F6FBFF" : "#6D28D9",
        selectedGap: isDark ? "#162034" : "#FFFFFF",
        timerInner: isDark ? "#101A2E" : "#F8FBFF",
        timerLabel: isDark ? "#C5D2E3" : "#3D4A5C",
        timerDigits: isDark ? "#F6FBFF" : "#0F2A44",
        timerCue: isDark ? "#73F4FF" : "#075E86",
        settingsSurface: isDark ? "#101A2E" : "#F6F8FF",
        settingsBorder: isDark ? "rgba(56,189,248,0.35)" : "rgba(35,150,224,0.25)",
        settingsDivider: isDark ? "rgba(56,189,248,0.25)" : "rgba(35,150,224,0.22)",
        settingsIcon: isDark ? "#73F4FF" : "#0878A8",
        settingsName: isDark ? "#F6FBFF" : "#0F2A44",
        settingsState: isDark ? "#C5D2E3" : "#3D4A5C",
        switchOn: isDark ? "#38BDF8" : "#0878A8",
        switchOffTrack: isDark ? "#162034" : "#FFFFFF",
        switchOffBorder: isDark ? "#9FB0C6" : "#5B6477",
        switchOnKnob: isDark ? "#030921" : "#FFFFFF",
        switchOffKnob: isDark ? "#C5D2E3" : "#5B6477",
        switchOnCheck: isDark ? "#38BDF8" : "#0878A8",
    };
}
