import React from "react";
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Pressable,
    Linking,
    Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/context/AppTheme";

const TEAL = "#0F766E";
const TEAL_DARK_TEXT = "#042F2E";
const EMERGENCY = "#B91C1C";

async function openLink(url: string, fallback: string) {
    try {
        await Linking.openURL(url);
    } catch {
        Alert.alert("Please use this number", fallback);
    }
}

type ActionProps = {
    label: string;
    accessibilityLabel: string;
    onPress: () => void;
    tone?: "solid" | "outline" | "emergency";
    isLight: boolean;
};

function HelpAction({ label, accessibilityLabel, onPress, tone = "solid", isLight }: ActionProps) {
    const solid = tone === "solid";
    const emergency = tone === "emergency";
    const backgroundColor = emergency ? EMERGENCY : solid ? TEAL : "transparent";
    const borderColor = emergency ? EMERGENCY : TEAL;
    const color = solid || emergency ? "#FFFFFF" : isLight ? TEAL_DARK_TEXT : "#CCFBF1";

    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            style={({ pressed }) => [
                styles.action,
                {
                    backgroundColor,
                    borderColor,
                    opacity: pressed ? 0.85 : 1,
                },
            ]}
        >
            <Text style={[styles.actionLabel, { color }]}>{label}</Text>
        </Pressable>
    );
}

export default function GetHelpScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { theme } = useTheme();
    const isLight = theme.mode === "light";

    const text = isLight ? "#0F172A" : "#F8FAFC";
    const body = isLight ? "#1E293B" : "#E2E8F0";
    const card = isLight ? "#FFFFFF" : "#0F172A";
    const border = isLight ? "#CBD5E1" : "#334155";
    const backColor = isLight ? "#0369A1" : "#7DD3FC";

    const goBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace("/(drawer)/(tabs)");
        }
    };

    return (
        <View style={[styles.screen, { backgroundColor: theme.appBackground, paddingTop: insets.top }]}>
            <View style={styles.header}>
                <Pressable
                    onPress={goBack}
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                    style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}
                >
                    <Text style={[styles.backLabel, { color: backColor }]}>Back</Text>
                </Pressable>
                <Text accessibilityRole="header" style={[styles.headerTitle, { color: text }]}>
                    Get help
                </Text>
                <View style={styles.backBtn} />
            </View>

            <ScrollView
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
                showsVerticalScrollIndicator={false}
            >
                <Text accessibilityRole="header" style={[styles.title, { color: text }]}>
                    You are not alone
                </Text>
                <Text style={[styles.lead, { color: body }]}>
                    If you are hurting or in danger, please reach a real person. These lines are free and confidential.
                    Soul Kindred is not a crisis service.
                </Text>

                <View style={[styles.card, { backgroundColor: card, borderColor: border }]}>
                    <Text style={[styles.cardTitle, { color: text }]}>988 Suicide Crisis Helpline</Text>
                    <Text style={[styles.cardBody, { color: body }]}>
                        Call or text. This works in Canada and the United States, 24 hours a day.
                    </Text>
                    <HelpAction
                        label="Call 988"
                        accessibilityLabel="Call 988, the Suicide Crisis Helpline, in Canada and the United States"
                        onPress={() => openLink("tel:988", "Call 988.")}
                        isLight={isLight}
                    />
                    <HelpAction
                        label="Text 988"
                        accessibilityLabel="Text 988, the Suicide Crisis Helpline, in Canada and the United States"
                        tone="outline"
                        onPress={() => openLink("sms:988", "Text 988.")}
                        isLight={isLight}
                    />
                </View>

                <View style={[styles.card, { backgroundColor: card, borderColor: border }]}>
                    <Text style={[styles.cardTitle, { color: text }]}>Immediate danger</Text>
                    <Text style={[styles.cardBody, { color: body }]}>
                        If you or someone else is in danger right now, call emergency services. In Canada and the United States that number is 911.
                    </Text>
                    <HelpAction
                        label="Call 911"
                        accessibilityLabel="Call 911 for immediate danger"
                        tone="emergency"
                        onPress={() => openLink("tel:911", "Call 911.")}
                        isLight={isLight}
                    />
                </View>

                <View style={[styles.card, { backgroundColor: card, borderColor: border }]}>
                    <Text style={[styles.cardTitle, { color: text }]}>Somewhere else in the world</Text>
                    <Text style={[styles.cardBody, { color: body }]}>
                        Find a local helpline for your country at findahelpline.com.
                    </Text>
                    <HelpAction
                        label="Find a local line"
                        accessibilityLabel="Find a local helpline at findahelpline.com"
                        tone="outline"
                        onPress={() =>
                            openLink(
                                "https://findahelpline.com",
                                "Open findahelpline.com in your browser."
                            )
                        }
                        isLight={isLight}
                    />
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
    },
    header: {
        minHeight: 56,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 8,
    },
    backBtn: {
        minWidth: 64,
        minHeight: 48,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 8,
    },
    backLabel: {
        fontSize: 17,
        fontWeight: "700",
    },
    headerTitle: {
        flex: 1,
        textAlign: "center",
        fontSize: 18,
        fontWeight: "800",
    },
    content: {
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    title: {
        fontSize: 28,
        lineHeight: 34,
        fontWeight: "800",
    },
    lead: {
        fontSize: 17,
        lineHeight: 25,
        marginTop: 10,
        marginBottom: 20,
    },
    card: {
        borderWidth: 1,
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
    },
    cardTitle: {
        fontSize: 20,
        lineHeight: 26,
        fontWeight: "800",
        marginBottom: 6,
    },
    cardBody: {
        fontSize: 16,
        lineHeight: 23,
        marginBottom: 14,
    },
    action: {
        minHeight: 56,
        borderRadius: 16,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginBottom: 10,
    },
    actionLabel: {
        fontSize: 18,
        lineHeight: 24,
        fontWeight: "800",
        textAlign: "center",
    },
});
