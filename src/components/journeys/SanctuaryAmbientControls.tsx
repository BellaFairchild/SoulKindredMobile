import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Slider from "@react-native-community/slider";
import { livingSanctuaryPalette, NUNITO_BOLD } from "@/lib/livingSanctuariesUi";
import { AmbientWavesIcon, CheckMarkIcon } from "./JourneyLineIcons";

type SanctuaryAmbientControlsProps = {
    isDark: boolean;
    available: boolean;
    ambientOn: boolean;
    volume: number;
    error?: string;
    onToggle: () => void;
    onVolumeChange: (volume: number) => void;
};

export function SanctuaryAmbientControls({
    isDark,
    available,
    ambientOn,
    volume,
    error,
    onToggle,
    onVolumeChange,
}: SanctuaryAmbientControlsProps) {
    const palette = livingSanctuaryPalette(isDark);
    const stateLabel = !available ? "Quiet" : ambientOn ? "On" : "Off";

    return (
        <View style={styles.wrap}>
            <View style={styles.row}>
                <AmbientWavesIcon color={palette.settingsIcon} />
                <View style={styles.textCol}>
                    <Text style={[styles.name, { color: palette.settingsName, fontFamily: NUNITO_BOLD }]}>
                        Ambient sound
                    </Text>
                    <Text style={[styles.state, { color: palette.settingsState }]}>{stateLabel}</Text>
                </View>
                <Pressable
                    accessibilityRole="switch"
                    accessibilityLabel="Ambient sound"
                    accessibilityState={{ checked: ambientOn, disabled: !available }}
                    disabled={!available}
                    onPress={onToggle}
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

            {available ? (
                <View style={styles.volumeRow}>
                    <Text style={[styles.volumeLabel, { color: palette.settingsState }]}>Volume</Text>
                    <Slider
                        accessibilityLabel="Ambient sound volume"
                        minimumValue={0}
                        maximumValue={1}
                        step={0.05}
                        value={volume}
                        onValueChange={onVolumeChange}
                        minimumTrackTintColor={palette.switchOn}
                        maximumTrackTintColor={palette.switchOffBorder}
                        thumbTintColor={palette.switchOn}
                        style={styles.slider}
                    />
                </View>
            ) : (
                <Text style={[styles.quietCopy, { color: palette.settingsState }]}>
                    This sanctuary stays quiet for now.
                </Text>
            )}

            {error ? (
                <Text accessibilityRole="alert" style={[styles.quietCopy, { color: palette.settingsState }]}>
                    {error}
                </Text>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        width: "100%",
        gap: 8,
    },
    row: {
        minHeight: 52,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    textCol: {
        flex: 1,
        minWidth: 0,
        flexDirection: "row",
        alignItems: "baseline",
        justifyContent: "space-between",
        gap: 8,
    },
    name: {
        flexShrink: 1,
        fontSize: 15,
        fontWeight: "700",
    },
    state: {
        fontSize: 14,
        fontWeight: "700",
    },
    toggleHit: {
        minWidth: 52,
        minHeight: 48,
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
    volumeRow: {
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    volumeLabel: {
        fontSize: 14,
        fontWeight: "700",
        minWidth: 64,
    },
    slider: {
        flex: 1,
        height: 48,
    },
    quietCopy: {
        fontSize: 14,
        lineHeight: 20,
    },
});
