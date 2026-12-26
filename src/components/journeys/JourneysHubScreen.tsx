import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import type { Id } from "../../../convex/_generated/dataModel";
import { api } from "../../../convex/_generated/api";
import {
    ALLOWED_COPRESENCE_MINUTES,
    JOURNEY_DESTINATION_IDS,
    JOURNEY_DESTINATIONS,
    type CoPresencePresetMinutes,
    type JourneyDestinationId,
} from "../../../convex/lib/journeys";
import { useTheme } from "@/context/AppTheme";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import { getDeviceTimeZone } from "@/lib/checkinQueue";
import { LivingSanctuaryViewport } from "@/sanctuary/LivingSanctuaryViewport";
import {
    getSceneManifest,
    type CompanionVisualState,
} from "@/sanctuary/sceneManifest";
import { AmbientSoundscapePlayer } from "@/services/voice/livekitTransport";

function makeEventId(prefix: string): string {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function formatTimer(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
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

    const recordRitual = useMutation(api.journeys.recordJourneyRitual);
    const startCoPresence = useMutation(api.journeys.startCoPresence);
    const completeCoPresence = useMutation(api.journeys.completeCoPresence);
    const redeemBoutique = useMutation(api.journeys.redeemBoutiqueItem);
    const toggleEquip = useMutation(api.journeys.toggleEquipItem);

    const { destination: requestedDestination } = useLocalSearchParams<{ destination?: string }>();
    const selectedDest = JOURNEY_DESTINATION_IDS.find((id) => id === requestedDestination) ?? "reflection_lake";
    // Local-only ephemeral Worry Fire draft: NEVER sent to Convex or analytics.
    const [ephemeralWorry, setEphemeralWorry] = useState("");
    const [cue, setCue] = useState<{ state: CompanionVisualState; copy: string; seq: number } | null>(null);

    // Quiet Together / Focus Co-Presence local timer state
    const [presetMinutes, setPresetMinutes] = useState<CoPresencePresetMinutes>(15);
    const [lowPowerMode, setLowPowerMode] = useState(true);
    const [ambientOn, setAmbientOn] = useState(false);
    const [activeSessionId, setActiveSessionId] = useState<Id<"coPresenceSessions"> | null>(null);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [timerRunning, setTimerRunning] = useState(false);

    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const ambientRef = useRef<AmbientSoundscapePlayer | null>(null);

    useEffect(() => {
        ambientRef.current = new AmbientSoundscapePlayer();
        return () => {
            void ambientRef.current?.stop();
        };
    }, []);

    useEffect(() => {
        if (!timerRunning) return;
        const interval = setInterval(() => {
            setElapsedSeconds((prev) => prev + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, [timerRunning]);

    useEffect(() => {
        if (timerRunning && activeSessionId && elapsedSeconds >= presetMinutes * 60) {
            void handleFinishCoPresence();
        }
    }, [elapsedSeconds, timerRunning, activeSessionId, presetMinutes]);

    const companionName = activeCompanion?.name || profile?.companion?.name || "Kindred";
    const manifest = useMemo(() => getSceneManifest(selectedDest), [selectedDest]);
    const destination = JOURNEY_DESTINATIONS[selectedDest];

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
        if (busy) return;
        setBusy(true);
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
                    ? "Released into warm embers — nothing was saved."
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
            else if (res.cappedToday) parts.push("Daily Sparks cap (40) reached — rituals remain open anytime.");
            if (res.unlockedKeepsakeId) parts.push("New Keepsake unlocked in your Passport!");
            setNotice(parts.join(" "));
        } catch (e) {
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t record that calm moment. Try again."
            );
        } finally {
            setBusy(false);
        }
    }

    async function handleStartCoPresence() {
        if (busy || timerRunning) return;
        setBusy(true);
        setError("");
        setNotice("");
        try {
            const res = await startCoPresence({
                destinationId: selectedDest,
                plannedMinutes: presetMinutes,
                lowPowerMode,
                eventId: makeEventId("copresence_start"),
            });
            setActiveSessionId(res.sessionId);
            setElapsedSeconds(0);
            setTimerRunning(true);
            setCue({
                state: "rest",
                copy: `Quiet Together started (${presetMinutes} min) — no need to type.`,
                seq: Date.now(),
            });
            setNotice(
                lowPowerMode
                    ? "Quiet Together started in battery-friendly low-motion mode."
                    : "Quiet Together started."
            );
        } catch (e) {
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t start Quiet Together right now."
            );
        } finally {
            setBusy(false);
        }
    }

    async function handleFinishCoPresence() {
        if (!activeSessionId || busy) return;
        setBusy(true);
        setTimerRunning(false);
        setError("");
        try {
            const res = await completeCoPresence({
                sessionId: activeSessionId,
                completedSeconds: elapsedSeconds,
                timeZone,
                finishEventId: makeEventId("copresence_end"),
            });
            setActiveSessionId(null);
            const msgParts = [
                res.status === "completed"
                    ? "Quiet Together session complete."
                    : "Ended gently — no pressure or penalty.",
            ];
            if (res.sparksGranted > 0) msgParts.push(`+${res.sparksGranted} earned Sparks.`);
            if (res.unlockedKeepsakeId) msgParts.push("Earned the Quiet Starlight Bell keepsake!");
            setNotice(msgParts.join(" "));
        } catch (e) {
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t finish that session cleanly."
            );
        } finally {
            setBusy(false);
        }
    }

    async function handleRedeem(itemId: string, title: string) {
        if (busy) return;
        setBusy(true);
        setError("");
        setNotice("");
        try {
            await redeemBoutique({
                itemId,
                eventId: makeEventId(`boutique_${itemId}`),
                timeZone,
            });
            setNotice(`Unlocked ${title} with earned Sparks.`);
        } catch (e) {
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t unlock that item right now."
            );
        } finally {
            setBusy(false);
        }
    }

    async function handleEquip(itemId: string) {
        if (busy) return;
        setBusy(true);
        setError("");
        try {
            const res = await toggleEquip({ itemId });
            setNotice(res.equipped ? "Item equipped in your sanctuary." : "Item put away.");
        } catch (e) {
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t update equipped item."
            );
        } finally {
            setBusy(false);
        }
    }

    const remainingTimerSec = Math.max(0, presetMinutes * 60 - elapsedSeconds);

    return (
        <Screen title="Calm Journeys">
            <LivingSanctuaryViewport
                companionName={companionName}
                appearancePresetId={
                    activeCompanion?.appearancePresetId ?? profile?.companion?.appearancePresetId
                }
                personaPreset={activeCompanion?.personaPreset ?? profile?.companion?.personaPreset}
                manifest={manifest}
                lowPowerMode={lowPowerMode && timerRunning}
                quietTogether={timerRunning}
                equippedPropIds={
                    hub?.boutique.filter((item) => item.equipped).map((item) => item.id) ?? []
                }
                externalStateCue={cue}
            />

            {/* Sanctuary Destination Switcher */}
            <View style={cardStyle}>
                <Text style={[styles.eyebrow, { color: theme.accentText }]}>
                    LIVING SANCTUARIES
                </Text>
                <View style={styles.chipRow}>
                    {JOURNEY_DESTINATION_IDS.map((id) => {
                        const dest = JOURNEY_DESTINATIONS[id];
                        return (
                            <Action
                                key={id}
                                subtle={selectedDest !== id}
                                selected={selectedDest === id}
                                label={dest.title}
                                onPress={() => {
                                    router.setParams({ destination: id });
                                    setNotice("");
                                    setError("");
                                }}
                            />
                        );
                    })}
                </View>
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
                        placeholder="Type what you want to let go of… (stays only on this screen)"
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

                {!timerRunning ? (
                    <>
                        <View style={styles.chipRow}>
                            {ALLOWED_COPRESENCE_MINUTES.map((mins) => (
                                <Action
                                    key={mins}
                                    subtle={presetMinutes !== mins}
                                    selected={presetMinutes === mins}
                                    label={`${mins} min`}
                                    onPress={() => {
                                        setPresetMinutes(mins);
                                        if (mins >= 15) setLowPowerMode(true);
                                    }}
                                />
                            ))}
                        </View>
                        <View style={styles.chipRow}>
                            <Action
                                subtle
                                selected={lowPowerMode}
                                label={
                                    lowPowerMode
                                        ? "Battery saver motion: On"
                                        : "Battery saver motion: Off"
                                }
                                onPress={() => setLowPowerMode((v) => !v)}
                            />
                            <Action
                                subtle
                                selected={ambientOn}
                                label={ambientOn ? "Ambient waves: On" : "Ambient waves: Off"}
                                onPress={() => void handleToggleAmbient()}
                            />
                        </View>
                        <Action
                            disabled={busy}
                            label={`Start ${presetMinutes}-min Quiet Together`}
                            onPress={() => void handleStartCoPresence()}
                        />
                    </>
                ) : (
                    <>
                        <Text style={[styles.timerReadout, { color: theme.primaryText }]}>
                            {formatTimer(remainingTimerSec)}
                        </Text>
                        <Text style={[styles.meta, { color: theme.secondaryText }]}>
                            Elapsed: {formatTimer(elapsedSeconds)} •{" "}
                            {lowPowerMode ? "Battery saver active" : "Gentle motion active"}
                        </Text>
                        <Action
                            subtle
                            disabled={busy}
                            label="End session gently"
                            onPress={() => void handleFinishCoPresence()}
                        />
                    </>
                )}
            </View>

            {/* Journey Passport & Keepsakes */}
            {hub ? (
                <View style={cardStyle}>
                    <Text style={[styles.eyebrow, { color: theme.accentText }]}>
                        JOURNEY PASSPORT ({hub.passport.visitedCount} / {hub.passport.totalDestinations}) & KEEPSAKES
                    </Text>
                    {hub.passport.destinations.map((stamp) => (
                        <Text key={stamp.id} style={[styles.meta, { color: theme.primaryText }]}>
                            {stamp.visited ? "✓" : "○"} {stamp.title}
                            {stamp.visitCount > 0 ? ` (${stamp.visitCount} visits)` : " (Not yet visited)"}
                        </Text>
                    ))}
                    <View style={styles.divider} />
                    {hub.keepsakes.map((ks) => (
                        <Text
                            key={ks.id}
                            style={[
                                styles.meta,
                                { color: ks.earned ? theme.primaryText : theme.secondaryText },
                            ]}
                        >
                            {ks.earned ? ks.badgeSymbol : "·"} {ks.title} —{" "}
                            {ks.earned ? "Earned" : ks.description}
                        </Text>
                    ))}
                </View>
            ) : null}

            {/* Earned-Only Sparks Wallet & Kindred Boutique (hidden during distress) */}
            {hub && !hub.suppressBoutiquePrompts ? (
                <View style={cardStyle}>
                    <Text style={[styles.eyebrow, { color: theme.accentText }]}>
                        KINDRED BOUTIQUE • EARNED-ONLY SPARKS
                    </Text>
                    <Text style={[styles.heading, { color: theme.primaryText }]}>
                        {hub.wallet.balance} Sparks available
                    </Text>
                    <Text style={[styles.meta, { color: theme.secondaryText }]}>
                        Today’s calm routine Sparks: {hub.wallet.routineEarnedToday} /{" "}
                        {hub.wallet.dailyRoutineCap} • Earned only, never sold, zero loot boxes.
                    </Text>

                    {hub.boutique.map((item) => (
                        <View
                            key={item.id}
                            style={[
                                styles.boutiqueRow,
                                { borderColor: theme.userBubbleBorder },
                            ]}
                        >
                            <View style={{ flex: 1, gap: 2 }}>
                                <Text style={[styles.itemTitle, { color: theme.primaryText }]}>
                                    {item.title}
                                </Text>
                                <Text style={[styles.meta, { color: theme.secondaryText }]}>
                                    {item.description}
                                </Text>
                            </View>
                            {item.owned ? (
                                <Action
                                    subtle={!item.equipped}
                                    selected={item.equipped}
                                    disabled={busy}
                                    label={item.equipped ? "Equipped ✓" : "Equip"}
                                    onPress={() => void handleEquip(item.id)}
                                />
                            ) : (
                                <Action
                                    subtle
                                    disabled={busy || hub.wallet.balance < item.sparksCost}
                                    label={`${item.sparksCost} Sparks`}
                                    onPress={() => void handleRedeem(item.id, item.title)}
                                />
                            )}
                        </View>
                    ))}
                </View>
            ) : null}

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
    meta: {
        fontSize: 13,
        lineHeight: 19,
    },
    chipRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    worryInput: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
        minHeight: 78,
        fontSize: 15,
        textAlignVertical: "top",
    },
    timerReadout: {
        fontSize: 34,
        fontWeight: "700",
        letterSpacing: 1.5,
    },
    divider: {
        height: 1,
        backgroundColor: "rgba(148, 163, 184, 0.25)",
        marginVertical: 4,
    },
    boutiqueRow: {
        borderTopWidth: 1,
        paddingTop: 10,
        marginTop: 4,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    itemTitle: {
        fontSize: 15,
        fontWeight: "700",
    },
});
