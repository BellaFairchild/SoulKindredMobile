import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import type { Id } from "../../../convex/_generated/dataModel";
import { api } from "../../../convex/_generated/api";
import {
    JOURNEY_DESTINATION_IDS,
    JOURNEY_DESTINATIONS,
    type JourneyDestinationId,
} from "../../../convex/lib/journeys";
import { useTheme } from "@/context/AppTheme";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import { getDeviceTimeZone } from "@/lib/checkinQueue";
import { LivingSanctuaryViewport } from "@/sanctuary/LivingSanctuaryViewport";
import { useAuroraAccountData } from "@/hooks/useAuroraAccountData";
import {
    getSceneManifest,
    type CompanionVisualState,
} from "@/sanctuary/sceneManifest";
import { AmbientSoundscapePlayer } from "@/services/voice/livekitTransport";
import { LivingSanctuaryPills } from "@/components/journeys/LivingSanctuaryPills";
import { QuietTogetherWidget } from "@/components/journeys/QuietTogetherWidget";
import {
    canShowCompletionRewards,
    confirmComplete,
    confirmStart,
    createQuietTogetherTimer,
    failComplete,
    failStart,
    isQuietTogetherSessionActive,
    isolateQuietTogetherAccount,
    pauseTimer,
    remainingSeconds,
    requestComplete,
    requestStart,
    resumeTimer,
    selectPresetMinutes,
    shouldAutoComplete,
    tickTimer,
    timerResultBelongsToAccount,
    type QuietTogetherTimerState,
} from "@/lib/quietTogetherTimer";

function makeEventId(prefix: string): string {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function destinationCueState(destinationId: JourneyDestinationId): CompanionVisualState {
    if (destinationId === "reflection_lake") return "toss_pebble";
    if (destinationId === "worry_fire") return "release_worry";
    if (destinationId === "serenity_garden") return "listen";
    return "rest";
}

export function JourneysHubScreen() {
    const router = useRouter();
    const { theme } = useTheme();
    const timeZone = useMemo(() => getDeviceTimeZone(), []);

    const profile = useQuery(api.users.getUser);
    const activeCompanion = useQuery(api.companions.getActive);
    const hub = useQuery(api.journeys.getHubSummary, { timeZone });
    const account = useAuroraAccountData();

    const recordRitual = useMutation(api.journeys.recordJourneyRitual);
    const startCoPresence = useMutation(api.journeys.startCoPresence);
    const completeCoPresence = useMutation(api.journeys.completeCoPresence);

    const { destination: requestedDestination } = useLocalSearchParams<{ destination?: string }>();
    const selectedDest = JOURNEY_DESTINATION_IDS.find((id) => id === requestedDestination) ?? "reflection_lake";
    // Local-only ephemeral Worry Fire draft: NEVER sent to Convex or analytics.
    const [ephemeralWorry, setEphemeralWorry] = useState("");
    const [cue, setCue] = useState<{ state: CompanionVisualState; copy: string; seq: number } | null>(null);

    const [lowPowerMode, setLowPowerMode] = useState(true);
    const [ambientOn, setAmbientOn] = useState(false);
    const [timer, setTimer] = useState<QuietTogetherTimerState>(() =>
        createQuietTogetherTimer(account.userId ?? null),
    );
    const timerRef = useRef(timer);
    timerRef.current = timer;
    const accountUserIdRef = useRef(account.userId ?? null);
    accountUserIdRef.current = account.userId ?? null;

    const [busy, setBusy] = useState(false);
    const busyRef = useRef(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const ambientRef = useRef<AmbientSoundscapePlayer | null>(null);

    function setBusyState(next: boolean) {
        busyRef.current = next;
        setBusy(next);
    }

    function commitTimer(next: QuietTogetherTimerState) {
        timerRef.current = next;
        setTimer(next);
    }

    useEffect(() => {
        ambientRef.current = new AmbientSoundscapePlayer();
        return () => {
            void ambientRef.current?.stop();
        };
    }, []);

    useEffect(() => {
        const isolated = isolateQuietTogetherAccount(timerRef.current, account.userId ?? null);
        if (isolated === timerRef.current) return;
        commitTimer(isolated);
        setAmbientOn(false);
        void ambientRef.current?.stop();
        setNotice("");
        setError("");
        setCue(null);
    }, [account.userId]);

    useEffect(() => {
        if (timer.phase !== "running") return;
        const interval = setInterval(() => {
            const ticked = tickTimer(timerRef.current);
            commitTimer(ticked);
            if (shouldAutoComplete(ticked)) {
                void handleFinishCoPresence();
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [timer.phase]);

    const companionName = activeCompanion?.name || profile?.companion?.name || "Kindred";
    const manifest = useMemo(() => getSceneManifest(selectedDest), [selectedDest]);
    const destination = JOURNEY_DESTINATIONS[selectedDest];
    const sessionActive = isQuietTogetherSessionActive(timer);

    const isDark = theme.mode === "dark";
    const cardStyle = [
        styles.card,
        {
            backgroundColor: isDark ? "rgba(30, 41, 59, 0.72)" : theme.neutral,
            borderColor: theme.userBubbleBorder,
        },
    ];

    async function handleToggleAmbient() {
        const next = !ambientOn;
        setAmbientOn(next);
        if (!ambientRef.current) return;
        if (next) {
            await ambientRef.current.play("beach_waves", 0.22);
        } else {
            await ambientRef.current.stop();
        }
    }

    async function handleCompleteRitual() {
        if (busyRef.current) return;
        setBusyState(true);
        setError("");
        setNotice("");
        try {
            // Worry Fire: clear local text immediately and NEVER transmit it anywhere.
            if (selectedDest === "worry_fire") {
                setEphemeralWorry("");
            }

            const res = await recordRitual({
                destinationId: selectedDest,
                eventId: makeEventId(`ritual_${selectedDest}`),
                timeZone,
                source: "online",
            });

            const totalEarned = res.routineSparksGranted + res.discoverySparksGranted;
            const cueCopy =
                selectedDest === "worry_fire"
                    ? "Released into warm embers. Nothing was saved."
                    : selectedDest === "reflection_lake"
                      ? "Your pebble sent quiet ripples across the water."
                      : selectedDest === "serenity_garden"
                        ? "You paused to tend the quiet garden."
                        : "Resting quietly together.";

            setCue({
                state: destinationCueState(selectedDest),
                copy: cueCopy,
                seq: Date.now(),
            });

            const parts: string[] = [cueCopy];
            if (totalEarned > 0) parts.push(`+${totalEarned} earned Sparks.`);
            else if (res.cappedToday) parts.push("Daily Sparks cap (40) reached. Rituals remain open anytime.");
            if (res.unlockedKeepsakeId) parts.push("New Keepsake unlocked in Soul Vault!");
            setNotice(parts.join(" "));
        } catch (e) {
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t record that calm moment. Try again."
            );
        } finally {
            setBusyState(false);
        }
    }

    async function handleStartCoPresence() {
        if (busyRef.current) return;
        const started = requestStart(timerRef.current);
        if (!started.shouldStart) return;
        commitTimer(started.state);
        setBusyState(true);
        setError("");
        setNotice("");
        const requestOwnerUserId = accountUserIdRef.current;
        try {
            const res = await startCoPresence({
                destinationId: selectedDest,
                plannedMinutes: started.state.presetMinutes,
                lowPowerMode,
                eventId: makeEventId("copresence_start"),
            });
            if (!timerResultBelongsToAccount(requestOwnerUserId, accountUserIdRef.current)) {
                return;
            }
            commitTimer(confirmStart(timerRef.current, res.sessionId, requestOwnerUserId));
            setCue({
                state: "rest",
                copy: `Quiet Together started (${started.state.presetMinutes} min). No need to type.`,
                seq: Date.now(),
            });
            setNotice(
                lowPowerMode
                    ? "Quiet Together started in battery-friendly low-motion mode."
                    : "Quiet Together started."
            );
        } catch (e) {
            if (!timerResultBelongsToAccount(requestOwnerUserId, accountUserIdRef.current)) {
                return;
            }
            commitTimer(failStart(timerRef.current));
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t start Quiet Together right now."
            );
        } finally {
            setBusyState(false);
        }
    }

    function handlePauseCoPresence() {
        if (busyRef.current || timerRef.current.completeInFlight) return;
        commitTimer(pauseTimer(timerRef.current));
    }

    function handleResumeCoPresence() {
        if (busyRef.current || timerRef.current.completeInFlight) return;
        commitTimer(resumeTimer(timerRef.current));
    }

    async function handleFinishCoPresence() {
        if (busyRef.current) return;
        const before = timerRef.current;
        const finishing = requestComplete(before);
        if (!finishing.shouldComplete || !finishing.sessionId) return;
        commitTimer(finishing.state);
        setBusyState(true);
        setError("");
        const requestOwnerUserId = accountUserIdRef.current;
        try {
            const res = await completeCoPresence({
                sessionId: finishing.sessionId as Id<"coPresenceSessions">,
                completedSeconds: finishing.completedSeconds,
                timeZone,
                finishEventId: makeEventId("copresence_end"),
            });
            if (!timerResultBelongsToAccount(requestOwnerUserId, accountUserIdRef.current)) {
                return;
            }
            commitTimer(confirmComplete(timerRef.current));
            const msgParts = [
                res.alreadyFinalized
                    ? "Quiet Together session already saved."
                    : res.status === "completed"
                      ? "Quiet Together session complete."
                      : "Ended gently. No pressure or penalty.",
            ];
            if (
                canShowCompletionRewards({
                    alreadyFinalized: Boolean(res.alreadyFinalized),
                    sparksGranted: res.sparksGranted,
                    unlockedKeepsakeId: res.unlockedKeepsakeId,
                })
            ) {
                if (res.sparksGranted > 0) msgParts.push(`+${res.sparksGranted} earned Sparks.`);
                if (res.unlockedKeepsakeId) msgParts.push("Earned the Quiet Starlight Bell keepsake!");
            }
            setNotice(msgParts.join(" "));
        } catch (e) {
            if (!timerResultBelongsToAccount(requestOwnerUserId, accountUserIdRef.current)) {
                return;
            }
            commitTimer(failComplete(timerRef.current, finishing.previousPhase));
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t finish that session cleanly."
            );
        } finally {
            setBusyState(false);
        }
    }

    function handleTimerBoxPress() {
        if (timerRef.current.phase === "ready") {
            void handleStartCoPresence();
            return;
        }
        if (timerRef.current.phase === "running") {
            handlePauseCoPresence();
            return;
        }
        if (timerRef.current.phase === "paused") {
            if (remainingSeconds(timerRef.current) <= 0) {
                void handleFinishCoPresence();
                return;
            }
            handleResumeCoPresence();
        }
    }

    function handlePrimarySessionPress() {
        if (timerRef.current.phase === "ready") {
            void handleStartCoPresence();
            return;
        }
        void handleFinishCoPresence();
    }

    return (
        <Screen title="Calm Journeys">
            <LivingSanctuaryViewport
                companionName={companionName}
                appearancePresetId={
                    activeCompanion?.appearancePresetId ?? profile?.companion?.appearancePresetId
                }
                personaPreset={activeCompanion?.personaPreset ?? profile?.companion?.personaPreset}
                manifest={manifest}
                lowPowerMode={lowPowerMode && sessionActive}
                quietTogether={sessionActive}
                equippedPropIds={
                    hub?.boutique.filter((item) => item.equipped).map((item) => item.id) ?? []
                }
                signedInUserId={account.userId}
                hubUserId={account.hub?.userId ?? null}
                ownedKeepsakes={account.hub?.keepsakes ?? null}
                externalStateCue={cue}
            />

            {/* Sanctuary Destination Switcher */}
            <View style={cardStyle}>
                <Text style={[styles.eyebrow, { color: theme.accentText }]}>
                    LIVING SANCTUARIES
                </Text>
                <LivingSanctuaryPills
                    selectedId={selectedDest}
                    isDark={isDark}
                    onSelect={(id) => {
                        router.setParams({ destination: id });
                        setNotice("");
                        setError("");
                    }}
                />
            </View>

            {/* Interactive Ritual Card */}
            <View style={cardStyle}>
                <Text style={[styles.eyebrow, { color: theme.accentText }]}>
                    {destination.title.toUpperCase()} • {destination.ephemeralOnly ? "EPHEMERAL BY DEFAULT" : "SHARED RITUAL"}
                </Text>
                <Text style={[styles.heading, { color: theme.primaryText }]}>
                    {destination.ritualTitle}
                </Text>
                <Text style={[styles.body, { color: theme.secondaryText }]}>
                    {destination.ritualPrompt}
                </Text>

                {selectedDest === "worry_fire" ? (
                    <TextInput
                        accessibilityLabel="Ephemeral worry note, never saved"
                        placeholder="Type what you want to let go of. Stays only on this screen."
                        placeholderTextColor={theme.secondaryText}
                        value={ephemeralWorry}
                        onChangeText={setEphemeralWorry}
                        multiline
                        editable={!busy}
                        style={[
                            styles.worryInput,
                            {
                                color: theme.primaryText,
                                borderColor: theme.userBubbleBorder,
                            },
                        ]}
                    />
                ) : null}

                <Action
                    disabled={busy}
                    label={busy ? "Saving calm moment…" : destination.ritualTitle}
                    onPress={() => void handleCompleteRitual()}
                />
            </View>

            {/* Quiet Together / Focus Co-Presence Timer */}
            <View style={cardStyle}>
                <Text style={[styles.eyebrow, { color: theme.accentText }]}>
                    QUIET TOGETHER • CO-PRESENCE TIMER
                </Text>
                <Text style={[styles.body, { color: theme.secondaryText }]}>
                    Sit quietly beside {companionName} while studying, resting, or winding down. No typing required.
                </Text>
                <QuietTogetherWidget
                    timer={timer}
                    isDark={isDark}
                    busy={busy}
                    lowPowerMode={lowPowerMode}
                    ambientOn={ambientOn}
                    onTimerPress={handleTimerBoxPress}
                    onPrimaryPress={handlePrimarySessionPress}
                    onSelectMinutes={(mins) => {
                        commitTimer(selectPresetMinutes(timerRef.current, mins));
                        if (mins >= 15) setLowPowerMode(true);
                    }}
                    onToggleBatterySaver={() => setLowPowerMode((v) => !v)}
                    onToggleAmbient={() => void handleToggleAmbient()}
                />
            </View>

            {!!notice && <Copy>{notice}</Copy>}
            {!!error && <Copy alert>{error}</Copy>}

            <Action subtle label="Get Help" onPress={() => router.push("/get-help")} />
            <Action subtle label="Back to Home" onPress={() => router.back()} />
        </Screen>
    );
}

const styles = StyleSheet.create({
    card: {
        borderWidth: 1,
        borderRadius: 16,
        padding: 16,
        gap: 10,
    },
    eyebrow: {
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 0.7,
    },
    heading: {
        fontSize: 19,
        fontWeight: "700",
    },
    body: {
        fontSize: 14,
        lineHeight: 20,
    },
    worryInput: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
        minHeight: 78,
        fontSize: 15,
        textAlignVertical: "top",
    },
});
