import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ALLOWED_COPRESENCE_MINUTES } from "../../../convex/lib/journeys";
import {
    NUNITO_BOLD,
    durationRadioA11y,
    livingSanctuaryPalette,
} from "@/lib/livingSanctuariesUi";
import {
    formatQuietTogetherClock,
    primarySessionLabel,
    remainingSeconds,
    timerCueLabel,
    type QuietTogetherTimerState,
} from "@/lib/quietTogetherTimer";
import {
    AmbientWavesIcon,
    BatterySaverIcon,
    CheckMarkIcon,
    PauseCueIcon,
    PlayCueIcon,
} from "./JourneyLineIcons";

type QuietTogetherWidgetProps = {
    timer: QuietTogetherTimerState;
    isDark: boolean;
    busy: boolean;
    lowPowerMode: boolean;
    ambientOn: boolean;
    onTimerPress: () => void;
    onPrimaryPress: () => void;
    onSelectMinutes: (minutes: number) => void;
    onToggleBatterySaver: () => void;
    onToggleAmbient: () => void;
};

export function QuietTogetherWidget({
    timer,
    isDark,
    busy,
    lowPowerMode,
    ambientOn,
    onTimerPress,
    onPrimaryPress,
    onSelectMinutes,
    onToggleBatterySaver,
    onToggleAmbient,
}: QuietTogetherWidgetProps) {
    const palette = livingSanctuaryPalette(isDark);
    const cue = timerCueLabel(timer.phase, remainingSeconds(timer));
    const primaryLabel = primarySessionLabel(timer.phase);
    const clock = formatQuietTogetherClock(remainingSeconds(timer));
    const sessionLocked = timer.phase !== "ready" || timer.startInFlight || busy;
    const CueIcon = timer.phase === "running" ? PauseCueIcon : PlayCueIcon;

    return (
        <View style={styles.wrap}>
            <LinearGradient
                colors={[...palette.timerBorder]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.timerFrame}
            >
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${clock}. ${cue}`}
                    accessibilityState={{ disabled: busy || timer.startInFlight || timer.completeInFlight }}
                    disabled={busy || timer.startInFlight || timer.completeInFlight}
                    onPress={onTimerPress}
                    style={[styles.timerInner, { backgroundColor: palette.timerInner }]}
                >
                    <Text style={[styles.timerEyebrow, { color: palette.timerLabel, fontFamily: NUNITO_BOLD }]}>
                        TIMER
                    </Text>
                    <Text
                        style={[
                            styles.timerDigits,
                            { color: palette.timerDigits, fontFamily: NUNITO_BOLD },
                        ]}
                    >
                        {clock}
                    </Text>
                    <View style={styles.cueRow}>
                        <CueIcon color={palette.timerCue} size={14} />
                        <Text style={[styles.cueText, { color: palette.timerCue, fontFamily: NUNITO_BOLD }]}>
                            {cue}
                        </Text>
                    </View>
                </Pressable>
            </LinearGradient>

            <Pressable
                accessibilityRole="button"
                accessibilityLabel={primaryLabel}
                accessibilityState={{ disabled: busy || timer.startInFlight || timer.completeInFlight }}
                disabled={busy || timer.startInFlight || timer.completeInFlight}
                onPress={onPrimaryPress}
                style={styles.primaryPress}
            >
                <LinearGradient
                    colors={["#0878A8", "#2563EB", "#6D28D9"]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.primaryFill}
                >
                    {timer.phase === "ready" ? (
                        <PlayCueIcon color="#FFFFFF" size={16} />
                    ) : null}
                    <Text style={[styles.primaryLabel, { fontFamily: NUNITO_BOLD }]}>{primaryLabel}</Text>
                </LinearGradient>
            </Pressable>

            <View
                accessibilityRole="radiogroup"
                accessibilityLabel="Session length"
                style={styles.presetRow}
            >
                {ALLOWED_COPRESENCE_MINUTES.map((mins) => {
                    const selected = timer.presetMinutes === mins;
                    const a11y = durationRadioA11y(timer.presetMinutes, mins);
                    const label = (
                        <>
                            {selected ? <CheckMarkIcon color="#FFFFFF" size={12} /> : null}
                            <Text
                                style={[
                                    styles.presetLabel,
                                    {
                                        color: selected ? "#FFFFFF" : palette.unselectedLabel,
                                        fontFamily: NUNITO_BOLD,
                                    },
                                ]}
                            >
                                {mins} min
                            </Text>
                        </>
                    );

                    if (selected) {
                        return (
                            <View
                                key={mins}
                                style={[
                                    styles.presetSelectedRing,
                                    {
                                        borderColor: palette.selectedRing,
                                        backgroundColor: palette.selectedGap,
                                    },
                                ]}
                            >
                                <Pressable
                                    accessibilityRole={a11y.accessibilityRole}
                                    accessibilityState={{
                                        ...a11y.accessibilityState,
                                        disabled: sessionLocked,
                                    }}
                                    accessibilityLabel={a11y.accessibilityLabel}
                                    disabled={sessionLocked}
                                    onPress={() => onSelectMinutes(mins)}
                                    style={styles.presetPress}
                                >
                                    <LinearGradient
                                        colors={["#0878A8", "#2563EB", "#6D28D9"]}
                                        start={{ x: 0, y: 0.5 }}
                                        end={{ x: 1, y: 0.5 }}
                                        style={styles.presetSelectedFill}
                                    >
                                        {label}
                                    </LinearGradient>
                                </Pressable>
                            </View>
                        );
                    }

                    return (
                        <LinearGradient
                            key={mins}
                            colors={[...palette.outlineGradient]}
                            start={{ x: 0, y: 0.5 }}
                            end={{ x: 1, y: 0.5 }}
                            style={styles.presetOutline}
                        >
                            <Pressable
                                accessibilityRole={a11y.accessibilityRole}
                                accessibilityState={{
                                    ...a11y.accessibilityState,
                                    disabled: sessionLocked,
                                }}
                                accessibilityLabel={a11y.accessibilityLabel}
                                disabled={sessionLocked}
                                onPress={() => onSelectMinutes(mins)}
                                style={[
                                    styles.presetUnselected,
                                    { backgroundColor: palette.unselectedSurface },
                                ]}
                            >
                                {label}
                            </Pressable>
                        </LinearGradient>
                    );
                })}
            </View>

            <View
                style={[
                    styles.settings,
                    {
                        backgroundColor: palette.settingsSurface,
                        borderColor: palette.settingsBorder,
                    },
                ]}
            >
                <View style={styles.setRow}>
                    <BatterySaverIcon color={palette.settingsIcon} />
                    <View style={styles.setText}>
                        <Text style={[styles.setName, { color: palette.settingsName, fontFamily: NUNITO_BOLD }]}>
                            Battery saver (30 fps)
                        </Text>
                        <Text style={[styles.setState, { color: palette.settingsState }]}>
                            {lowPowerMode ? "On" : "Off"}
                        </Text>
                    </View>
                    <Pressable
                        accessibilityRole="switch"
                        accessibilityLabel="Battery saver, 30 frames per second"
                        accessibilityState={{ checked: lowPowerMode }}
                        onPress={onToggleBatterySaver}
                        style={styles.toggleHit}
                    >
                        <View
                            style={[
                                styles.toggle,
                                lowPowerMode
                                    ? { backgroundColor: palette.switchOn, borderColor: palette.switchOn }
                                    : {
                                          backgroundColor: palette.switchOffTrack,
                                          borderColor: palette.switchOffBorder,
                                      },
                            ]}
                        >
                            <View
                                style={[
                                    styles.knob,
                                    lowPowerMode ? styles.knobOn : styles.knobOff,
                                    {
                                        backgroundColor: lowPowerMode
                                            ? palette.switchOnKnob
                                            : palette.switchOffKnob,
                                    },
                                ]}
                            >
                                {lowPowerMode ? (
                                    <CheckMarkIcon color={palette.switchOnCheck} size={12} />
                                ) : null}
                            </View>
                        </View>
                    </Pressable>
                </View>
                <View style={[styles.setRow, styles.setRowDivider, { borderTopColor: palette.settingsDivider }]}>
                    <AmbientWavesIcon color={palette.settingsIcon} />
                    <View style={styles.setText}>
                        <Text style={[styles.setName, { color: palette.settingsName, fontFamily: NUNITO_BOLD }]}>
                            Ambient waves
                        </Text>
                        <Text style={[styles.setState, { color: palette.settingsState }]}>
                            {ambientOn ? "On" : "Off"}
                        </Text>
                    </View>
                    <Pressable
                        accessibilityRole="switch"
                        accessibilityLabel="Ambient waves"
                        accessibilityState={{ checked: ambientOn }}
                        onPress={onToggleAmbient}
                        style={styles.toggleHit}
                    >
                        <View
                            style={[
                                styles.toggle,
                                ambientOn
                                    ? { backgroundColor: palette.switchOn, borderColor: palette.switchOn }
                                    : {
                                          backgroundColor: palette.switchOffTrack,
                                          borderColor: palette.switchOffBorder,
                                      },
                            ]}
                        >
                            <View
                                style={[
                                    styles.knob,
                                    ambientOn ? styles.knobOn : styles.knobOff,
                                    {
                                        backgroundColor: ambientOn
                                            ? palette.switchOnKnob
                                            : palette.switchOffKnob,
                                    },
                                ]}
                            >
                                {ambientOn ? (
                                    <CheckMarkIcon color={palette.switchOnCheck} size={12} />
                                ) : null}
                            </View>
                        </View>
                    </Pressable>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        width: "100%",
        gap: 12,
    },
    timerFrame: {
        width: "100%",
        borderRadius: 30,
        padding: 8,
        minHeight: 196,
    },
    timerInner: {
        flex: 1,
        minHeight: 180,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 18,
        paddingHorizontal: 16,
        gap: 2,
    },
    timerEyebrow: {
        fontSize: 13,
        fontWeight: "700",
        letterSpacing: 0.8,
    },
    timerDigits: {
        fontSize: 60,
        lineHeight: 64,
        fontWeight: "700",
        letterSpacing: -0.5,
        fontVariant: ["tabular-nums"],
    },
    cueRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        marginTop: 4,
        minHeight: 24,
    },
    cueText: {
        fontSize: 16,
        lineHeight: 20,
        fontWeight: "700",
    },
    primaryPress: {
        width: "100%",
        minHeight: 52,
        borderRadius: 999,
        overflow: "hidden",
    },
    primaryFill: {
        minHeight: 52,
        borderRadius: 999,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingHorizontal: 16,
    },
    primaryLabel: {
        color: "#FFFFFF",
        fontSize: 17,
        fontWeight: "700",
    },
    presetRow: {
        flexDirection: "row",
        flexWrap: "nowrap",
        gap: 8,
        width: "100%",
    },
    presetOutline: {
        flex: 1,
        minWidth: 0,
        borderRadius: 999,
        padding: 1.5,
    },
    presetSelectedRing: {
        flex: 1,
        minWidth: 0,
        borderRadius: 999,
        borderWidth: 2,
        padding: 2,
    },
    presetPress: {
        width: "100%",
        borderRadius: 999,
        overflow: "hidden",
    },
    presetSelectedFill: {
        minHeight: 48,
        borderRadius: 999,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        paddingHorizontal: 4,
    },
    presetUnselected: {
        minHeight: 48,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 4,
    },
    presetLabel: {
        fontSize: 13,
        fontWeight: "700",
        textAlign: "center",
    },
    settings: {
        borderRadius: 14,
        borderWidth: 1,
        overflow: "hidden",
    },
    setRow: {
        minHeight: 52,
        paddingHorizontal: 12,
        paddingVertical: 6,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    setRowDivider: {
        borderTopWidth: 1,
    },
    setText: {
        flex: 1,
        minWidth: 0,
        flexDirection: "row",
        alignItems: "baseline",
        justifyContent: "space-between",
        gap: 8,
    },
    setName: {
        flexShrink: 1,
        fontSize: 15,
        fontWeight: "700",
    },
    setState: {
        fontSize: 14,
        fontWeight: "700",
    },
    toggleHit: {
        minWidth: 52,
        minHeight: 44,
        alignItems: "center",
        justifyContent: "center",
    },
    toggle: {
        width: 52,
        height: 32,
        borderRadius: 999,
        borderWidth: 2,
        justifyContent: "center",
    },
    knob: {
        position: "absolute",
        top: 3,
        width: 22,
        height: 22,
        borderRadius: 11,
        alignItems: "center",
        justifyContent: "center",
    },
    knobOn: {
        right: 3,
    },
    knobOff: {
        left: 3,
    },
});
