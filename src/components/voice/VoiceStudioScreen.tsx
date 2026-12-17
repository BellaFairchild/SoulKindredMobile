import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useAction, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import * as Crypto from "expo-crypto";
import { api } from "../../../convex/_generated/api";
import { useTheme } from "@/context/AppTheme";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import { VOICE_ENABLED } from "@/constants/features";
import { VOICE_PROFILES } from "../../../convex/lib/companionCatalog";
import {
    AMBIENT_SOUNDSCAPE_LABELS,
    AMBIENT_SOUNDSCAPES,
    type AmbientSoundscape,
    type VoiceMode,
} from "../../../convex/lib/voiceSession";
import {
    AmbientSoundscapePlayer,
    connectLiveKitVoiceRoom,
    requestVoiceMicrophonePermission,
    type VoiceConnectionState,
} from "@/services/voice/livekitTransport";

function formatMinutes(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins === 0) return `${secs}s`;
    return secs === 0 ? `${mins}m` : `${mins}m ${secs}s`;
}

export function VoiceStudioScreen() {
    const router = useRouter();
    const { theme } = useTheme();
    const isLight = theme.mode === "light";

    const status = useQuery(api.voice.getVoiceStatus);
    const setVoiceConsent = useMutation(api.voice.setVoiceConsent);
    const updateCompanion = useMutation(api.companions.updateActive);
    const getOrCreateConversation = useMutation(api.conversations.getOrCreate);
    const startVoiceSession = useAction(api.voice.startSession);
    const settleVoiceSession = useMutation(api.voice.settleSession);

    const [mode, setMode] = useState<VoiceMode>("push_to_talk");
    const [ambient, setAmbient] = useState<AmbientSoundscape>("none");
    const [ambientPlaying, setAmbientPlaying] = useState(false);
    const [captionsVisible, setCaptionsVisible] = useState(true);
    const [previewVoiceId, setPreviewVoiceId] = useState<string | null>(null);
    const [connState, setConnState] = useState<VoiceConnectionState>(
        VOICE_ENABLED ? "idle" : "preview_locked"
    );
    const [activeSessionId, setActiveSessionId] = useState<any>(null);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const ambientRef = useRef<AmbientSoundscapePlayer | null>(null);
    const disconnectRef = useRef<(() => Promise<void>) | null>(null);

    useEffect(() => {
        ambientRef.current = new AmbientSoundscapePlayer();
        const appStateSub = AppState.addEventListener("change", (nextState) => {
            // Interruption / background handling: pause non-walk audio cleanly.
            if (nextState !== "active" && mode === "push_to_talk" && disconnectRef.current) {
                void handleEndSession("interrupted");
            }
        });
        return () => {
            appStateSub.remove();
            void ambientRef.current?.stop();
            void disconnectRef.current?.();
        };
    }, [mode]);

    async function handleToggleConsent() {
        if (busy || !status) return;
        setBusy(true);
        setError("");
        setNotice("");
        try {
            const next = !status.voiceConsent;
            await setVoiceConsent({ consent: next });
            setNotice(
                next
                    ? "Voice consent saved. Microphone is requested only when you start a session."
                    : "Voice consent turned off. No voice sessions can start."
            );
        } catch (e) {
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t update voice consent. Try again."
            );
        } finally {
            setBusy(false);
        }
    }

    async function handleSelectVoice(voiceId: string) {
        if (busy) return;
        setPreviewVoiceId(voiceId);
        setBusy(true);
        setError("");
        try {
            await updateCompanion({ voiceProfileId: voiceId });
            setNotice("Voice preference saved.");
        } catch {
            setError("Couldn’t update voice preference.");
        } finally {
            setBusy(false);
        }
    }

    async function handleSelectAmbient(track: AmbientSoundscape) {
        setAmbient(track);
        setNotice("");
        if (!ambientRef.current) return;
        if (track === "none") {
            await ambientRef.current.stop();
            setAmbientPlaying(false);
            return;
        }
        const played = await ambientRef.current.play(track);
        setAmbientPlaying(played);
        if (!played) {
            setNotice(`${AMBIENT_SOUNDSCAPE_LABELS[track]} stem will activate once audio packs are loaded.`);
        }
    }

    async function handleStartSession() {
        if (busy || !status) return;
        setError("");
        setNotice("");

        if (!VOICE_ENABLED) {
            setConnState("preview_locked");
            setNotice(
                "Voice Studio is in preview mode (Inworld + LiveKit). Spoken sessions turn on after device and cost checks—text chat is ready anytime."
            );
            return;
        }

        if (!status.voiceConsent) {
            setError("Turn on voice consent above before starting a voice session.");
            return;
        }

        setBusy(true);
        setConnState("requesting_mic");
        try {
            const mic = await requestVoiceMicrophonePermission();
            if (mic !== "granted") {
                setConnState("idle");
                setNotice("Microphone access wasn’t granted. You can keep talking in text chat anytime.");
                return;
            }

            setConnState("connecting");
            const conversationId = await getOrCreateConversation({});
            const grant = await startVoiceSession({
                conversationId,
                eventId: Crypto.randomUUID(),
                voiceProfileId: status.activeVoiceProfile.id,
                mode,
                ambientSoundscape: ambient,
            });
            setActiveSessionId(grant.sessionId);

            const transport = await connectLiveKitVoiceRoom(grant);
            if (!transport.ok) {
                await settleVoiceSession({
                    sessionId: grant.sessionId,
                    status: "cancelled",
                    settledSeconds: 0,
                    failureReason: transport.reason,
                });
                setActiveSessionId(null);
                setConnState("idle");
                setNotice(transport.message);
                return;
            }

            disconnectRef.current = transport.disconnect;
            setConnState("connected");
            setNotice(
                mode === "walk_with_me"
                    ? "Walk-With-Me is live. Enjoy quiet pauses whenever you like."
                    : "Voice session connected."
            );
        } catch (e) {
            setConnState("error");
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t start voice right now. Text chat is still available."
            );
        } finally {
            setBusy(false);
        }
    }

    async function handleEndSession(finalStatus: "completed" | "interrupted" = "completed") {
        try {
            await disconnectRef.current?.();
            disconnectRef.current = null;
            if (activeSessionId) {
                await settleVoiceSession({
                    sessionId: activeSessionId,
                    status: finalStatus,
                    settledSeconds: 0,
                });
                setActiveSessionId(null);
            }
        } catch {
            // Non-fatal cleanup.
        } finally {
            setConnState(VOICE_ENABLED ? "idle" : "preview_locked");
        }
    }

    const cardBg = isLight ? "#F3F4F8" : "#111A36";
    const cardBorder = isLight ? "#CBD5E1" : "#25325B";

    if (status === undefined) {
        return (
            <Screen title="Voice Studio">
                <ActivityIndicator accessibilityLabel="Loading voice settings" />
            </Screen>
        );
    }

    const selectedVoiceId = previewVoiceId ?? status.activeVoiceProfile.id;
    const activeVoice =
        VOICE_PROFILES.find((v) => v.id === selectedVoiceId) ?? status.activeVoiceProfile;

    return (
        <Screen title="Voice Studio">
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
                <Action subtle label="Back to Chat" onPress={() => router.navigate("/(drawer)/(tabs)/chat")} />
                <Action subtle label="Get Help" onPress={() => router.push("/get-help")} />
            </View>

            {!VOICE_ENABLED && (
                <View
                    style={{
                        backgroundColor: cardBg,
                        borderColor: "#7C6AE6",
                        borderWidth: 1,
                        borderRadius: 12,
                        padding: 14,
                        gap: 6,
                    }}
                >
                    <Text style={{ color: theme.primaryText, fontSize: 15, fontWeight: "700" }}>
                        Preview mode · Inworld + LiveKit voice
                    </Text>
                    <Copy>
                        Spoken voice stays off during beta until real-device and cost checks are approved. You can pick your preferred synthetic voice and soundscape here now—no microphone is active.
                    </Copy>
                </View>
            )}

            <View
                style={{
                    backgroundColor: cardBg,
                    borderColor: cardBorder,
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 14,
                    gap: 10,
                }}
            >
                <Text style={{ color: theme.primaryText, fontSize: 16, fontWeight: "700" }}>
                    Microphone & voice consent
                </Text>
                <Copy>
                    Microphone access is requested only when you tap to talk. No background recording; denial returns cleanly to text.
                </Copy>
                <Action
                    subtle={!status.voiceConsent}
                    selected={status.voiceConsent}
                    disabled={busy}
                    label={status.voiceConsent ? "Voice consent: Opted in" : "Voice consent: Off"}
                    onPress={() => void handleToggleConsent()}
                />
            </View>

            <View
                style={{
                    backgroundColor: cardBg,
                    borderColor: cardBorder,
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 14,
                    gap: 10,
                }}
            >
                <Text style={{ color: theme.primaryText, fontSize: 16, fontWeight: "700" }}>
                    Curated synthetic voices (Inworld)
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {VOICE_PROFILES.map((voice) => (
                        <Action
                            key={voice.id}
                            label={voice.label}
                            selected={selectedVoiceId === voice.id}
                            subtle={selectedVoiceId !== voice.id}
                            disabled={busy}
                            onPress={() => void handleSelectVoice(voice.id)}
                        />
                    ))}
                </View>
                <Text style={{ color: theme.secondaryText, fontSize: 14 }}>
                    {activeVoice.tone}
                </Text>
                <Text style={{ color: theme.primaryText, fontSize: 15 }}>
                    {activeVoice.sampleLine}
                </Text>
            </View>

            <View
                style={{
                    backgroundColor: cardBg,
                    borderColor: cardBorder,
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 14,
                    gap: 10,
                }}
            >
                <Text style={{ color: theme.primaryText, fontSize: 16, fontWeight: "700" }}>
                    Conversation mode & Walk-With-Me
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    <Action
                        label="Push-to-Talk"
                        selected={mode === "push_to_talk"}
                        subtle={mode !== "push_to_talk"}
                        disabled={busy || connState === "connected"}
                        onPress={() => setMode("push_to_talk")}
                    />
                    <Action
                        label="Walk-With-Me"
                        selected={mode === "walk_with_me"}
                        subtle={mode !== "walk_with_me"}
                        disabled={busy || connState === "connected"}
                        onPress={() => setMode("walk_with_me")}
                    />
                </View>
                <Copy>
                    {mode === "walk_with_me"
                        ? "Hands-free walking pace with comfortable silence tolerance and optional ambient soundscape."
                        : "Tap when you want to speak; captions appear in your main chat transcript."}
                </Copy>

                <Text style={{ color: theme.primaryText, fontSize: 15, fontWeight: "700", marginTop: 4 }}>
                    Ambient soundscape mix
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {AMBIENT_SOUNDSCAPES.map((track) => (
                        <Action
                            key={track}
                            label={AMBIENT_SOUNDSCAPE_LABELS[track]}
                            selected={ambient === track}
                            subtle={ambient !== track}
                            onPress={() => void handleSelectAmbient(track)}
                        />
                    ))}
                </View>
                {ambientPlaying && (
                    <Action
                        subtle
                        label="Mute ambient sound"
                        onPress={() => void handleSelectAmbient("none")}
                    />
                )}
            </View>

            <View
                style={{
                    backgroundColor: cardBg,
                    borderColor: cardBorder,
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 14,
                    gap: 8,
                }}
            >
                <Text style={{ color: theme.primaryText, fontSize: 16, fontWeight: "700" }}>
                    Monthly generated voice allowance ({status.monthKey})
                </Text>
                <Copy>
                    Used: {formatMinutes(status.usedSeconds)} · Remaining: {formatMinutes(status.remainingSeconds)} of{" "}
                    {formatMinutes(status.monthlyLimitSeconds)} (measures generated audio, not quiet pauses).
                </Copy>
                <Action
                    subtle
                    label={captionsVisible ? "Live captions: On" : "Live captions: Off"}
                    onPress={() => setCaptionsVisible((v) => !v)}
                />
            </View>

            {!!notice && <Copy>{notice}</Copy>}
            {!!error && <Copy alert>{error}</Copy>}

            {connState === "connected" ? (
                <Action label="End voice session" onPress={() => void handleEndSession("completed")} />
            ) : (
                <Action
                    label={
                        busy
                            ? "Preparing…"
                            : VOICE_ENABLED
                                ? mode === "walk_with_me"
                                    ? "Start Walk-With-Me"
                                    : "Start voice session"
                                : "Voice preview (off in beta)"
                    }
                    disabled={busy}
                    onPress={() => void handleStartSession()}
                />
            )}
        </Screen>
    );
}
