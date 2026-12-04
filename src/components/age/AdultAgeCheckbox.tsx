import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
    ADULT_CONFIRM_HELP,
    ADULT_CONFIRM_HINT,
    ADULT_CONFIRM_LABEL,
    ADULT_CONFIRM_ERROR,
} from "@/constants/age";

type Props = {
    checked: boolean;
    onChange: (checked: boolean) => void;
    tone: "light" | "dark";
    invalid?: boolean;
};

/**
 * Required "I am 18 or older" box.
 * The whole row is the control so a 320pt-wide phone still has a large target.
 */
export default function AdultAgeCheckbox({ checked, onChange, tone, invalid = false }: Props) {
    const dark = tone === "dark";
    const help = checked ? "Thank you. You can keep going." : ADULT_CONFIRM_HELP;
    const hint = invalid
        ? ADULT_CONFIRM_ERROR
        : checked
            ? "Checked. You can keep going."
            : ADULT_CONFIRM_HINT;

    return (
        <Pressable
            accessible
            accessibilityRole="checkbox"
            accessibilityLabel={ADULT_CONFIRM_LABEL}
            accessibilityHint={hint}
            accessibilityState={{ checked }}
            onPress={() => onChange(!checked)}
            hitSlop={4}
            style={({ pressed }) => [
                styles.row,
                dark ? styles.rowDark : styles.rowLight,
                checked && (dark ? styles.rowDarkOn : styles.rowLightOn),
                invalid && !checked && (dark ? styles.rowDarkInvalid : styles.rowLightInvalid),
                pressed && styles.pressed,
            ]}
        >
            <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={[
                    styles.box,
                    dark ? styles.boxDark : styles.boxLight,
                    checked && styles.boxOn,
                ]}
            >
                {checked ? <Text style={styles.check}>✓</Text> : null}
            </View>
            <View style={styles.copy}>
                <Text style={[styles.label, dark ? styles.labelDark : styles.labelLight]}>
                    {ADULT_CONFIRM_LABEL}
                </Text>
                <Text style={[styles.help, dark ? styles.helpDark : styles.helpLight]}>
                    {help}
                </Text>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: {
        width: "100%",
        minHeight: 48,
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 16,
        borderWidth: 2,
    },
    rowLight: {
        backgroundColor: "#F8FAFC",
        borderColor: "#0F172A",
    },
    rowDark: {
        backgroundColor: "rgba(255,255,255,0.08)",
        borderColor: "#F8FAFC",
    },
    rowLightOn: {
        borderColor: "#047857",
        backgroundColor: "#ECFDF5",
    },
    rowDarkOn: {
        borderColor: "#6EE7B7",
        backgroundColor: "rgba(4, 120, 87, 0.35)",
    },
    rowLightInvalid: {
        borderColor: "#9F1239",
        backgroundColor: "#FFF1F2",
    },
    rowDarkInvalid: {
        borderColor: "#FECDD3",
        backgroundColor: "rgba(159, 18, 57, 0.35)",
    },
    pressed: {
        opacity: 0.85,
    },
    box: {
        width: 28,
        height: 28,
        marginTop: 1,
        borderRadius: 8,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
    },
    boxLight: {
        borderColor: "#0F172A",
        backgroundColor: "#FFFFFF",
    },
    boxDark: {
        borderColor: "#F8FAFC",
        backgroundColor: "transparent",
    },
    boxOn: {
        borderColor: "#047857",
        backgroundColor: "#047857",
    },
    check: {
        color: "#FFFFFF",
        fontSize: 18,
        lineHeight: 22,
        fontWeight: "800",
    },
    copy: {
        flex: 1,
        flexShrink: 1,
        minWidth: 0,
    },
    label: {
        fontSize: 16,
        lineHeight: 22,
        fontWeight: "800",
    },
    labelLight: {
        color: "#0F172A",
    },
    labelDark: {
        color: "#F8FAFC",
    },
    help: {
        marginTop: 4,
        fontSize: 15,
        lineHeight: 22,
    },
    helpLight: {
        color: "#334155",
    },
    helpDark: {
        color: "#E2E8F0",
    },
});
