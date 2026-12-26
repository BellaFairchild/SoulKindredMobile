import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { JourneyDestinationId } from "../../../convex/lib/journeys";
import {
    CHECK_BADGE_BG,
    LIVING_SANCTUARY_LIST_A11Y,
    LIVING_SANCTUARY_ORDER,
    NUNITO_BOLD,
    livingSanctuaryPalette,
    sanctuaryRadioA11y,
    sanctuaryTitle,
} from "@/lib/livingSanctuariesUi";
import { CheckMarkIcon, SanctuaryLineIcon } from "./JourneyLineIcons";

type LivingSanctuaryPillsProps = {
    selectedId: JourneyDestinationId;
    isDark: boolean;
    onSelect: (id: JourneyDestinationId) => void;
};

export function LivingSanctuaryPills({
    selectedId,
    isDark,
    onSelect,
}: LivingSanctuaryPillsProps) {
    const palette = livingSanctuaryPalette(isDark);

    return (
        <View
            accessibilityRole={LIVING_SANCTUARY_LIST_A11Y.accessibilityRole}
            accessibilityLabel={LIVING_SANCTUARY_LIST_A11Y.accessibilityLabel}
            style={styles.list}
        >
            {LIVING_SANCTUARY_ORDER.map((id) => {
                const selected = selectedId === id;
                const a11y = sanctuaryRadioA11y(selectedId, id);
                const labelColor = selected ? palette.selectedLabel : palette.unselectedLabel;
                const iconColor = selected ? palette.selectedLabel : palette.unselectedIcon;

                const content = (
                    <>
                        <SanctuaryLineIcon destinationId={id} color={iconColor} size={24} />
                        <Text
                            style={[
                                styles.label,
                                { color: labelColor, fontFamily: NUNITO_BOLD },
                            ]}
                        >
                            {sanctuaryTitle(id)}
                        </Text>
                        {selected ? (
                            <View style={styles.checkBadge}>
                                <CheckMarkIcon color="#FFFFFF" size={14} />
                            </View>
                        ) : null}
                    </>
                );

                if (selected) {
                    return (
                        <View
                            key={id}
                            style={[
                                styles.selectedRing,
                                {
                                    borderColor: palette.selectedRing,
                                    backgroundColor: palette.selectedGap,
                                },
                            ]}
                        >
                            <Pressable
                                accessibilityRole={a11y.accessibilityRole}
                                accessibilityState={a11y.accessibilityState}
                                accessibilityLabel={a11y.accessibilityLabel}
                                onPress={() => onSelect(id)}
                                style={styles.pressableFill}
                            >
                                <LinearGradient
                                    colors={[...palette.selectedGradient]}
                                    start={{ x: 0, y: 0.5 }}
                                    end={{ x: 1, y: 0.5 }}
                                    style={styles.selectedFill}
                                >
                                    {content}
                                </LinearGradient>
                            </Pressable>
                        </View>
                    );
                }

                return (
                    <LinearGradient
                        key={id}
                        colors={[...palette.outlineGradient]}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={styles.outline}
                    >
                        <Pressable
                            accessibilityRole={a11y.accessibilityRole}
                            accessibilityState={a11y.accessibilityState}
                            accessibilityLabel={a11y.accessibilityLabel}
                            onPress={() => onSelect(id)}
                            style={[
                                styles.unselectedFill,
                                { backgroundColor: palette.unselectedSurface },
                            ]}
                        >
                            {content}
                        </Pressable>
                    </LinearGradient>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    list: {
        flexDirection: "column",
        gap: 12,
        width: "100%",
    },
    outline: {
        width: "100%",
        borderRadius: 999,
        padding: 1.5,
    },
    selectedRing: {
        width: "100%",
        borderRadius: 999,
        borderWidth: 2,
        padding: 3,
    },
    pressableFill: {
        width: "100%",
        borderRadius: 999,
        overflow: "hidden",
    },
    selectedFill: {
        minHeight: 56,
        borderRadius: 999,
        paddingVertical: 10,
        paddingHorizontal: 52,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
    },
    unselectedFill: {
        minHeight: 56,
        borderRadius: 999,
        paddingVertical: 10,
        paddingHorizontal: 52,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
    },
    label: {
        flexShrink: 1,
        fontSize: 17,
        lineHeight: 22,
        fontWeight: "700",
        textAlign: "center",
    },
    checkBadge: {
        position: "absolute",
        right: 16,
        width: 26,
        height: 26,
        borderRadius: 13,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: CHECK_BADGE_BG,
    },
});
