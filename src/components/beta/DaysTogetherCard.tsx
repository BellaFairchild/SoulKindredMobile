import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import { useConvexAuth, useConvexConnectionState, useMutation, useQuery } from "convex/react";
import { useAuth } from "@clerk/clerk-expo";
import * as Crypto from "expo-crypto";
import { api } from "../../../convex/_generated/api";
import { useTheme } from "@/context/AppTheme";
import { Action } from "@/components/beta/Parts";
import {
    CheckinQueueError,
    enqueueOfflineCheckin,
    getDeviceTimeZone,
    loadQueuedCheckins,
    syncQueuedCheckins,
    type QueuedCheckinEvent,
} from "@/lib/checkinQueue";

type Props = {
    userId?: string;
};

export function DaysTogetherCard({ userId }: Props) {
    const { userId: signedInUserId } = useAuth();
    const { isAuthenticated } = useConvexAuth();
    // A different account must never inherit the previous account's pending
    // retry, notice, or asynchronous sync callback.
    if (!userId || signedInUserId !== userId || !isAuthenticated) return null;
    return <AccountDaysTogetherCard key={userId} userId={userId} />;
}

function AccountDaysTogetherCard({ userId }: { userId: string }) {
    const { theme } = useTheme();
    const isLight = theme.mode === "light";
    const timeZone = useMemo(() => getDeviceTimeZone(), []);
    const summary = useQuery(api.progress.getSummary, { timeZone });
    const syncOffline = useMutation(api.progress.syncOfflineCheckins);
    const setRestMode = useMutation(api.progress.setRestMode);
    const { isWebSocketConnected } = useConvexConnectionState();

    const [busy, setBusy] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [notice, setNotice] = useState("");
    const [pendingOfflineCount, setPendingOfflineCount] = useState<number | null>(null);
    const [syncFailed, setSyncFailed] = useState(false);
    const mounted = useRef(true);
    const busyRef = useRef(false);
    const syncingRef = useRef(false);
    const attempt = useRef<QueuedCheckinEvent | null>(null);
    const enabled = summary?.userId === userId && summary.gamificationEnabled;
    const canSync = useRef(false);
    canSync.current = Boolean(enabled && isWebSocketConnected);

    useLayoutEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    async function flushQueue() {
        if (!mounted.current || !canSync.current || syncingRef.current) return;
        syncingRef.current = true;
        setSyncing(true);
        setSyncFailed(false);
        try {
            const result = await syncQueuedCheckins(userId, events => {
                if (!mounted.current || !canSync.current) throw new Error("Sync paused.");
                return syncOffline({ events, expectedAccount: userId });
            });
            if (!mounted.current) return;
            setPendingOfflineCount(result.remaining.length);
            if (result.unacknowledgedCount) {
                setNotice("Some saved check-ins are still waiting to sync.");
                setSyncFailed(true);
            } else if (result.rejectedCount) {
                setNotice("Some offline check-ins could not be counted (for example, after 48 hours).");
            } else if (result.response?.newlyUnlocked.length) {
                const latest = result.response.newlyUnlocked[result.response.newlyUnlocked.length - 1];
                setNotice(`Milestone reached: ${latest.title}.`);
            } else if (result.response) {
                setNotice("Your offline check-ins have been processed.");
            } else {
                setNotice("No offline check-ins waiting to sync.");
            }
            if (result.remaining.length) setSyncFailed(true);
        } catch {
            if (mounted.current) {
                setSyncFailed(true);
                setNotice("Couldn’t finish syncing. Saved check-ins can be retried safely.");
            }
        } finally {
            syncingRef.current = false;
            if (mounted.current) setSyncing(false);
        }
    }

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;
        void (async () => {
            try {
                const queued = await loadQueuedCheckins(userId);
                if (cancelled) return;
                setPendingOfflineCount(queued.length);
                if (isWebSocketConnected && queued.length) await flushQueue();
            } catch {
                if (!cancelled) {
                    setPendingOfflineCount(null);
                    setSyncFailed(true);
                    setNotice("Couldn’t read offline check-ins. Retry when storage is available.");
                }
            }
        })();
        return () => { cancelled = true; };
        // Run on mount, eligibility changes, and connection transitions, not on
        // every Convex summary refresh (which may occur during a successful sync).
    }, [userId, enabled, isWebSocketConnected]);

    if (!summary || !enabled) return null;

    async function handleCheckin() {
        if (busyRef.current || syncingRef.current) return;
        busyRef.current = true;
        setBusy(true);
        setNotice("");
        try {
            const event = attempt.current ?? { eventId: Crypto.randomUUID(), clientTimestamp: Date.now(), timeZone };
            attempt.current = event;
            // Persist first, even when online. A dropped connection or lost
            // response can then be retried with the same ID after relaunch.
            const queued = await enqueueOfflineCheckin(userId, event);
            attempt.current = null;
            if (!mounted.current) return;
            setPendingOfflineCount(queued.length);
            setNotice("Saved on this device. Your check-in will sync when connected.");
            if (canSync.current) await flushQueue();
        } catch (error) {
            if (mounted.current) {
                const queueFull = error instanceof CheckinQueueError && error.code === "full";
                setNotice(
                    queueFull
                        ? "This device already has the maximum saved check-ins. Reconnect to sync, then retry. Existing saved check-ins were kept."
                        : "Couldn’t save this check-in on your device. Reconnect or free storage, then retry."
                );
                // If a full queue caused the failure, offer a sync independently
                // of the unsaved attempt. The attempted ID stays stable.
                setSyncFailed(true);
            }
        } finally {
            busyRef.current = false;
            if (mounted.current) setBusy(false);
        }
    }

    async function handleToggleRestMode() {
        if (busyRef.current || syncingRef.current || !summary) return;
        busyRef.current = true;
        setBusy(true);
        setNotice("");
        const nextActive = !summary.restModeActive;
        try {
            await setRestMode({ active: nextActive, timeZone });
            setNotice(
                nextActive
                    ? "Rest Mode is on. Your streak is paused with no penalty."
                    : "Rest Mode is off. Welcome back at your own pace."
            );
        } catch {
            setNotice("Couldn’t update Rest Mode right now. Try again.");
        } finally {
            busyRef.current = false;
            if (mounted.current) setBusy(false);
        }
    }

    const cardBg = isLight ? "#F3F4F8" : "#111A36";
    const cardBorder = isLight ? "#CBD5E1" : "#25325B";
    const mutedText = theme.secondaryText;
    const activePillBg = "#7C6AE6";
    const pausedPillBg = isLight ? "#CBD5E1" : "#2A365C";
    const emptyPillBg = isLight ? "#E2E8F0" : "#1B2547";
    const progressRatio = summary.nextMilestone
        ? Math.min(1, summary.lifetimeDays / summary.nextMilestone.days)
        : 1;

    return (
        <View
            accessible={false}
            style={{
                backgroundColor: cardBg,
                borderColor: cardBorder,
                borderWidth: 1,
                borderRadius: 14,
                padding: 16,
                gap: 12,
            }}
        >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                <View>
                    <Text style={{ color: mutedText, fontSize: 12, fontWeight: "700", letterSpacing: 0.8 }}>
                        DAYS TOGETHER
                    </Text>
                    <Text
                        accessibilityLabel={`${summary.lifetimeDays} lifetime days together`}
                        style={{ color: theme.primaryText, fontSize: 32, fontWeight: "800", marginTop: 2 }}
                    >
                        {summary.lifetimeDays}
                    </Text>
                    <Text style={{ color: mutedText, fontSize: 13 }}>Lifetime days · never resets</Text>
                </View>

                <View style={{ alignItems: "flex-end", flexShrink: 1 }}>
                    <Text style={{ color: theme.primaryText, fontSize: 14, fontWeight: "700" }}>
                        {summary.daysThisWeek} of {summary.weeklyGoal} this week
                    </Text>
                    {summary.showStreak && (
                        <Text style={{ color: mutedText, fontSize: 13, marginTop: 2 }}>
                            Current streak: {summary.currentStreak} · Best: {summary.bestStreak}
                        </Text>
                    )}
                    {summary.nextMilestone && (
                        <Text style={{ color: mutedText, fontSize: 13, marginTop: 2 }}>
                            Next milestone: {summary.nextMilestone.days} days
                        </Text>
                    )}
                </View>
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 6 }}>
                {summary.weekSlots.map((slot) => {
                    const bg = slot.checkedIn
                        ? activePillBg
                        : slot.paused
                            ? pausedPillBg
                            : emptyPillBg;
                    const fg = slot.checkedIn ? "#FFFFFF" : theme.primaryText;
                    return (
                        <View
                            key={slot.date}
                            accessibilityLabel={`${slot.date}: ${
                                slot.checkedIn ? "checked in" : slot.paused ? "rest day" : "not checked in"
                            }`}
                            style={{
                                flex: 1,
                                minHeight: 36,
                                borderRadius: 10,
                                alignItems: "center",
                                justifyContent: "center",
                                backgroundColor: bg,
                                borderWidth: slot.isToday ? 1.5 : 0,
                                borderColor: slot.isToday ? "#2DD4BF" : "transparent",
                            }}
                        >
                            <Text style={{ color: fg, fontSize: 13, fontWeight: "700" }}>{slot.label}</Text>
                        </View>
                    );
                })}
            </View>

            <View
                style={{
                    height: 6,
                    borderRadius: 999,
                    backgroundColor: emptyPillBg,
                    overflow: "hidden",
                }}
            >
                <View
                    style={{
                        height: "100%",
                        width: `${Math.round(progressRatio * 100)}%`,
                        backgroundColor: activePillBg,
                        borderRadius: 999,
                    }}
                />
            </View>

            {summary.restModeActive && (
                <Text style={{ color: theme.primaryText, fontSize: 14 }}>
                    Rest Mode is on. Your streak is paused with no penalty.
                </Text>
            )}

            {pendingOfflineCount !== null && pendingOfflineCount > 0 && (
                <Text style={{ color: mutedText, fontSize: 13 }}>
                    {pendingOfflineCount} offline check-in(s) waiting to sync.
                </Text>
            )}

            {syncFailed && (
                <Action
                    label={syncing ? "Syncing…" : "Retry sync"}
                    disabled={busy || syncing || !isWebSocketConnected}
                    onPress={() => void flushQueue()}
                />
            )}

            {!!notice && (
                <Text accessibilityLiveRegion="polite" style={{ color: theme.primaryText, fontSize: 14 }}>
                    {notice}
                </Text>
            )}

            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                <Action
                    label={
                        busy
                            ? "Saving…"
                            : attempt.current ? "Retry save"
                            : summary.checkedInToday
                                ? "Checked in for today"
                                : "Say hello for today"
                    }
                    disabled={busy || syncing || (summary.checkedInToday && !attempt.current)}
                    onPress={() => void handleCheckin()}
                />
                <Action
                    subtle
                    label={summary.restModeActive ? "Leave Rest Mode" : "Rest Mode"}
                    disabled={busy || syncing || !isWebSocketConnected}
                    onPress={() => void handleToggleRestMode()}
                />
            </View>
        </View>
    );
}
