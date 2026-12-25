import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../../convex/_generated/api";
import { useTheme } from "@/context/AppTheme";
import { Action } from "@/components/beta/Parts";
import { accountOwnedRecord } from "@/lib/accountScope";
import {
    APPEARANCE_PRESETS,
    CREATOR_PERSONALITIES,
    DEFAULT_APPEARANCE_ID,
    DEFAULT_COMPANION_NAME,
    DEFAULT_PERSONALITY_ID,
    DEFAULT_VOICE_ID,
    getAppearancePreset,
    getVoiceProfile,
    isValidAppearancePreset,
    isValidPersonality,
    isValidVoiceProfile,
    MAX_COMPANION_NAME_CHARS,
    VOICE_PROFILES,
} from "../../../convex/lib/companionCatalog";
import {
    clearLocalCreatorDraft,
    loadLocalCreatorDraft,
    saveLocalCreatorDraft,
} from "@/lib/creatorDraft";

type Props = {
    userId: string;
    initialUserName?: string;
    onFinished: () => void;
};

const STEP_TITLES = [
    "Choose a look",
    "Choose a voice",
    "Choose a personality",
    "Name & meet your Kindred",
] as const;

export function KindredCreator({ userId, initialUserName = "", onFinished }: Props) {
    const { theme } = useTheme();
    const isLight = theme.mode === "light";
    const observedDraft = useQuery(api.companions.getDraft);
    const serverDraft = accountOwnedRecord(observedDraft, userId, row => row.userId);
    const saveDraft = useMutation(api.companions.saveDraft);
    const completeCreator = useMutation(api.companions.completeCreator);

    const [step, setStep] = useState<number>(1);
    const [appearancePresetId, setAppearancePresetId] = useState<string>(DEFAULT_APPEARANCE_ID);
    const [voiceProfileId, setVoiceProfileId] = useState<string>(DEFAULT_VOICE_ID);
    const [personaPreset, setPersonaPreset] = useState<string>(DEFAULT_PERSONALITY_ID);
    const [name, setName] = useState<string>(DEFAULT_COMPANION_NAME);
    const [userName, setUserName] = useState<string>(initialUserName);
    // Explicit opt-in: user chooses Yes or Skip on Step 4 (never silently enabled).
    const [memoryConsent, setMemoryConsent] = useState<boolean | null>(null);
    const [previewVoiceId, setPreviewVoiceId] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const hydratedRef = useRef(false);
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        if (hydratedRef.current || serverDraft === undefined) return;
        let cancelled = false;
        void (async () => {
            const local = await loadLocalCreatorDraft(userId);
            if (cancelled) return;
            const source = serverDraft ?? local;
            if (source) {
                if (source.step >= 1 && source.step <= 4) setStep(source.step);
                if (isValidAppearancePreset(source.appearancePresetId)) {
                    setAppearancePresetId(source.appearancePresetId);
                }
                if (isValidVoiceProfile(source.voiceProfileId)) {
                    setVoiceProfileId(source.voiceProfileId);
                }
                if (isValidPersonality(source.personaPreset)) {
                    setPersonaPreset(source.personaPreset);
                }
                if (source.name) setName(source.name);
                if (source.userName) setUserName(source.userName);
                if (typeof source.memoryConsent === "boolean") {
                    setMemoryConsent(source.memoryConsent);
                }
            }
            hydratedRef.current = true;
            setHydrated(true);
        })();
        return () => {
            cancelled = true;
        };
    }, [serverDraft, userId]);

    function persistDraft(nextStep: number, nextMemory: boolean | null = memoryConsent) {
        const localPayload = {
            step: nextStep,
            appearancePresetId,
            voiceProfileId,
            personaPreset,
            name,
            userName,
            memoryConsent: nextMemory,
        };
        void saveLocalCreatorDraft(userId, localPayload);
        void saveDraft({
            step: nextStep,
            appearancePresetId,
            voiceProfileId,
            personaPreset,
            name,
            userName,
            ...(nextMemory !== null ? { memoryConsent: nextMemory } : {}),
        }).catch(() => undefined);
    }

    function goToStep(nextStep: number) {
        setError("");
        setStep(nextStep);
        persistDraft(nextStep);
    }

    async function handleFinish() {
        if (busy || !hydrated || serverDraft === undefined) return;
        const cleanUserName = userName.trim();
        const cleanCompanionName = name.trim();
        if (!cleanUserName) {
            setError("Enter your first name to continue.");
            return;
        }
        if (!cleanCompanionName) {
            setError("Give your Kindred a name to continue.");
            return;
        }
        if (memoryConsent === null) {
            setError("Choose whether to enable memory or skip it for now.");
            return;
        }

        setBusy(true);
        setError("");
        try {
            await completeCreator({
                userName: cleanUserName,
                name: cleanCompanionName,
                appearancePresetId,
                voiceProfileId,
                personaPreset,
                memoryConsent,
            });
            await clearLocalCreatorDraft(userId);
            onFinished();
        } catch (e) {
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t save your Kindred. Please try again."
            );
        } finally {
            setBusy(false);
        }
    }

    const cardBg = isLight ? "#F3F4F8" : "#111A36";
    const cardBorder = isLight ? "#CBD5E1" : "#25325B";
    const selectedBg = isLight ? "#EEF2FF" : "#1D244D";
    const selectedBorder = "#7C6AE6";
    const selectedAppearance = getAppearancePreset(appearancePresetId);
    const selectedVoice = getVoiceProfile(voiceProfileId);
    const previewVoice = previewVoiceId ? getVoiceProfile(previewVoiceId) : null;

    if (!hydrated || serverDraft === undefined) return <ActivityIndicator accessibilityLabel="Loading your Kindred draft" />;

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.appBackground }}>
            <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.progressHeader}>
                    <Text style={[styles.stepKicker, { color: theme.secondaryText }]}>
                        STEP {step} OF 4
                    </Text>
                    <View style={[styles.progressTrack, { backgroundColor: cardBorder }]}>
                        <View
                            style={[
                                styles.progressFill,
                                { width: `${(step / 4) * 100}%` },
                            ]}
                        />
                    </View>
                </View>

                <Text
                    accessibilityRole="header"
                    style={[styles.title, { color: theme.primaryText }]}
                >
                    {STEP_TITLES[step - 1]}
                </Text>

                {step === 1 && (
                    <View style={styles.sectionGap}>
                        <Text style={[styles.copy, { color: theme.secondaryText }]}>
                            Pick a warm living-art style for your Kindred. You can switch anytime without losing chat history.
                        </Text>
                        {APPEARANCE_PRESETS.map((preset) => {
                            const selected = appearancePresetId === preset.id;
                            return (
                                <Pressable
                                    key={preset.id}
                                    accessibilityRole="radio"
                                    accessibilityState={{ checked: selected }}
                                    onPress={() => setAppearancePresetId(preset.id)}
                                    style={[
                                        styles.optionCard,
                                        {
                                            backgroundColor: selected ? selectedBg : cardBg,
                                            borderColor: selected ? selectedBorder : cardBorder,
                                        },
                                    ]}
                                >
                                    <View style={styles.optionRow}>
                                        <View
                                            style={[
                                                styles.swatch,
                                                {
                                                    backgroundColor: preset.badgeBg,
                                                    borderColor: preset.accentColor,
                                                },
                                            ]}
                                        >
                                            <View
                                                style={[
                                                    styles.swatchDot,
                                                    { backgroundColor: preset.accentColor },
                                                ]}
                                            />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={[styles.optionTitle, { color: theme.primaryText }]}>
                                                {preset.label}
                                            </Text>
                                            <Text style={[styles.optionSub, { color: theme.secondaryText }]}>
                                                {preset.subtitle}
                                            </Text>
                                        </View>
                                    </View>
                                </Pressable>
                            );
                        })}
                    </View>
                )}

                {step === 2 && (
                    <View style={styles.sectionGap}>
                        <Text style={[styles.copy, { color: theme.secondaryText }]}>
                            Choose a synthetic voice style for your Kindred. Live voice speaking turns on in a later update—no microphone is used here.
                        </Text>
                        {VOICE_PROFILES.map((voice) => {
                            const selected = voiceProfileId === voice.id;
                            return (
                                <View
                                    key={voice.id}
                                    style={[
                                        styles.optionCard,
                                        {
                                            backgroundColor: selected ? selectedBg : cardBg,
                                            borderColor: selected ? selectedBorder : cardBorder,
                                        },
                                    ]}
                                >
                                    <Pressable
                                        accessibilityRole="radio"
                                        accessibilityState={{ checked: selected }}
                                        onPress={() => setVoiceProfileId(voice.id)}
                                        style={{ gap: 4 }}
                                    >
                                        <Text style={[styles.optionTitle, { color: theme.primaryText }]}>
                                            {voice.label}
                                        </Text>
                                        <Text style={[styles.optionSub, { color: theme.secondaryText }]}>
                                            {voice.tone}
                                        </Text>
                                    </Pressable>
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel={`Preview ${voice.label} voice style`}
                                        onPress={() => {
                                            setVoiceProfileId(voice.id);
                                            setPreviewVoiceId(voice.id);
                                        }}
                                        style={styles.previewBtn}
                                    >
                                        <Text style={[styles.previewBtnText, { color: theme.accentText }]}>
                                            {previewVoiceId === voice.id ? "Showing sample" : "Preview sample"}
                                        </Text>
                                    </Pressable>
                                </View>
                            );
                        })}
                        {previewVoice && (
                            <View
                                accessibilityLiveRegion="polite"
                                style={[styles.noticeCard, { backgroundColor: cardBg, borderColor: selectedBorder }]}
                            >
                                <Text style={[styles.optionTitle, { color: theme.primaryText }]}>
                                    {previewVoice.label} sample
                                </Text>
                                <Text style={[styles.copy, { color: theme.primaryText }]}>
                                    {previewVoice.sampleLine}
                                </Text>
                            </View>
                        )}
                    </View>
                )}

                {step === 3 && (
                    <View style={styles.sectionGap}>
                        <Text style={[styles.copy, { color: theme.secondaryText }]}>
                            Pick how your Kindred shows up in conversation. Personality shapes tone only and never overrides safety or privacy.
                        </Text>
                        {CREATOR_PERSONALITIES.map((item) => {
                            const selected = personaPreset === item.id;
                            return (
                                <Pressable
                                    key={item.id}
                                    accessibilityRole="radio"
                                    accessibilityState={{ checked: selected }}
                                    onPress={() => setPersonaPreset(item.id)}
                                    style={[
                                        styles.optionCard,
                                        {
                                            backgroundColor: selected ? selectedBg : cardBg,
                                            borderColor: selected ? selectedBorder : cardBorder,
                                        },
                                    ]}
                                >
                                    <Text style={[styles.optionTitle, { color: theme.primaryText }]}>
                                        {item.label}
                                    </Text>
                                    <Text style={[styles.optionSub, { color: theme.secondaryText }]}>
                                        {item.description}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                )}

                {step === 4 && (
                    <View style={styles.sectionGap}>
                        <View style={[styles.noticeCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                            <Text style={[styles.optionTitle, { color: theme.primaryText }]}>
                                Preview: {name.trim() || DEFAULT_COMPANION_NAME}
                            </Text>
                            <Text style={[styles.optionSub, { color: theme.secondaryText }]}>
                                Look: {selectedAppearance.label} · Voice: {selectedVoice.label} · Personality: {personaPreset}
                            </Text>
                        </View>

                        <View style={styles.fieldGroup}>
                            <Text style={[styles.fieldLabel, { color: theme.primaryText }]}>
                                Your first name
                            </Text>
                            <TextInput
                                accessibilityLabel="Your first name"
                                value={userName}
                                onChangeText={setUserName}
                                maxLength={MAX_COMPANION_NAME_CHARS}
                                editable={!busy}
                                style={[
                                    styles.input,
                                    { color: theme.primaryText, borderColor: theme.secondaryText },
                                ]}
                            />
                        </View>

                        <View style={styles.fieldGroup}>
                            <Text style={[styles.fieldLabel, { color: theme.primaryText }]}>
                                Your Kindred’s name
                            </Text>
                            <TextInput
                                accessibilityLabel="Your Kindred’s name"
                                value={name}
                                onChangeText={setName}
                                maxLength={MAX_COMPANION_NAME_CHARS}
                                editable={!busy}
                                style={[
                                    styles.input,
                                    { color: theme.primaryText, borderColor: theme.secondaryText },
                                ]}
                            />
                        </View>

                        <View style={styles.fieldGroup}>
                            <Text style={[styles.fieldLabel, { color: theme.primaryText }]}>
                                Memory preference (optional)
                            </Text>
                            <Text style={[styles.optionSub, { color: theme.secondaryText }]}>
                                Memory is never enabled without your choice. Private journals stay excluded by default, and you can erase memories anytime.
                            </Text>
                            <View style={styles.memoryRow}>
                                <Action
                                    label="Remember helpful details"
                                    selected={memoryConsent === true}
                                    subtle={memoryConsent !== true}
                                    disabled={busy}
                                    onPress={() => {
                                        setMemoryConsent(true);
                                        persistDraft(4, true);
                                    }}
                                />
                                <Action
                                    label="Skip for now (off)"
                                    selected={memoryConsent === false}
                                    subtle={memoryConsent !== false}
                                    disabled={busy}
                                    onPress={() => {
                                        setMemoryConsent(false);
                                        persistDraft(4, false);
                                    }}
                                />
                            </View>
                        </View>

                        <View style={[styles.noticeCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                            <Text style={[styles.optionSub, { color: theme.secondaryText }]}>
                                AI companion notice: Your Kindred is an AI companion—not a human, therapist, or crisis service.
                            </Text>
                        </View>
                    </View>
                )}

                {!!error && (
                    <Text accessibilityRole="alert" style={[styles.copy, { color: theme.primaryText }]}>
                        {error}
                    </Text>
                )}

                <View style={styles.navRow}>
                    {step > 1 && (
                        <Action
                            subtle
                            label="Back"
                            disabled={busy}
                            onPress={() => goToStep(step - 1)}
                        />
                    )}
                    {step < 4 ? (
                        <Action
                            label="Continue"
                            disabled={busy}
                            onPress={() => goToStep(step + 1)}
                        />
                    ) : (
                        <Action
                            label={busy ? "Saving…" : "Meet my Kindred"}
                            disabled={
                                busy ||
                                !userName.trim() ||
                                !name.trim() ||
                                memoryConsent === null
                            }
                            onPress={() => void handleFinish()}
                        />
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    scrollContent: {
        padding: 20,
        gap: 16,
        width: "100%",
        maxWidth: 640,
        alignSelf: "center",
    },
    progressHeader: {
        gap: 6,
    },
    stepKicker: {
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 0.9,
    },
    progressTrack: {
        height: 6,
        borderRadius: 999,
        overflow: "hidden",
    },
    progressFill: {
        height: "100%",
        backgroundColor: "#7C6AE6",
        borderRadius: 999,
    },
    title: {
        fontSize: 26,
        fontWeight: "700",
    },
    copy: {
        fontSize: 15,
        lineHeight: 22,
    },
    sectionGap: {
        gap: 12,
    },
    optionCard: {
        borderWidth: 1.5,
        borderRadius: 12,
        padding: 14,
        gap: 6,
    },
    optionRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    swatch: {
        width: 40,
        height: 40,
        borderRadius: 12,
        borderWidth: 1.5,
        alignItems: "center",
        justifyContent: "center",
    },
    swatchDot: {
        width: 14,
        height: 14,
        borderRadius: 7,
    },
    optionTitle: {
        fontSize: 16,
        fontWeight: "700",
    },
    optionSub: {
        fontSize: 14,
        lineHeight: 20,
    },
    previewBtn: {
        alignSelf: "flex-start",
        paddingVertical: 6,
        minHeight: 36,
        justifyContent: "center",
    },
    previewBtnText: {
        fontSize: 14,
        fontWeight: "700",
    },
    noticeCard: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 14,
        gap: 4,
    },
    fieldGroup: {
        gap: 6,
    },
    fieldLabel: {
        fontSize: 15,
        fontWeight: "700",
    },
    input: {
        fontSize: 16,
        borderWidth: 1,
        borderRadius: 8,
        padding: 12,
    },
    memoryRow: {
        gap: 8,
        marginTop: 4,
    },
    navRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 10,
        marginTop: 6,
    },
});
