import React, { useEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import * as Crypto from "expo-crypto";
import { api } from "../../../convex/_generated/api";
import { useTheme } from "@/context/AppTheme";
import { Action } from "@/components/beta/Parts";
import {
    enqueueOfflineCheckin,
    getDeviceTimeZone,
    loadQueuedCheckins,
    removeQueuedCheckins,
} from "@/lib/checkinQueue";

type Props = {
    userId?: string;
};

export function DaysTogetherCard({ userId }: Props) {
    const { theme } = useTheme();
    const isLight = theme.mode === "light";
    const timeZone = useMemo(() => getDeviceTimeZone(), []);
    const summary = useQuery(api.progress.getSummary, { timeZone });
    const recordCheckin = useMutation(api.progress.recordCheckin);
    const syncOffline = useMutation(api.progress.syncOfflineCheckins);
    const setRestMode = useMutation(api.progress.setRestMode);

    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [pendingOfflineCount, setPendingOfflineCount] = useState(0);
    const syncedRef = useRef(false);

    useEffect(() => {
        if (!userId || !summary || syncedRef.current) return;
        let cancelled = false;
        syncedRef.current = true;
        void (async () => {
            const queued = await loadQueuedCheckins(userId);
            if (cancelled) return;
            setPendingOfflineCount(queued.length);
            if (queued.length === 0) return;
            try {
                const response = await syncOffline({ events: queued });
                if (cancelled) return;
                const resolvedIds = response.results.map((r) => r.eventId);
                const remaining = await removeQueuedCheckins(userId, resolvedIds);
                if (!cancelled) {
                    setPendingOfflineCount(remaining.length);
                    if (response.newlyUnlocked.length > 0) {
                        const latest = response.newlyUnlocked[response.newlyUnlocked.length - 1];
                        setNotice(`Milestone reached: ${latest.title}.`);
                    }
                }
            } catch {
                // Keep queued events safely for the next reconnect.
                syncedRef.current = false;
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [userId, summary, syncOffline]);

    if (summary === undefined || !summary.gamificationEnabled) {
        return null;
    }

    async function handleCheckin() {
        if (busy) return;
        setBusy(true);
        setNotice("");
        const eventId = Crypto.randomUUID();
        const clientTimestamp = Date.now();
        try {
            const result = await recordCheckin({ eventId, timeZone });
            if (result.newlyUnlocked.length > 0) {
                const latest = result.newlyUnlocked[result.newlyUnlocked.length - 1];
                setNotice(`Milestone reached: ${latest.title}.`);
            } else if (result.status === "recorded") {
                setNotice("Welcome back. Pick up wherever you’d like.");
            } else if (result.status === "already_checked_in") {
                setNotice("You’re already checked in for today.");
            } else if (result.status === "travel_cooldown") {
                setNotice("Your recent check-in is already counted across time zones.");
            }
        } catch {
            if (userId) {
                const queued = await enqueueOfflineCheckin(userId, {
                    eventId,
                    clientTimestamp,
                    timeZone,
                });
                setPendingOfflineCount(queued.length);
                syncedRef.current = false;
                setNotice("Saved offline — your check-in will sync when you reconnect.");
            } else {
                setNotice("Couldn’t save your check-in right now. Try again in a moment.");
            }
        } finally {
            setBusy(false);
        }
    }

    async function handleToggleRestMode() {
        if (busy || !summary) return;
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
            setBusy(false);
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
                    Rest Mode is on — your streak is paused with no penalty.
                </Text>
            )}

            {pendingOfflineCount > 0 && (
                <Text style={{ color: mutedText, fontSize: 13 }}>
                    {pendingOfflineCount} offline check-in waiting to sync.
                </Text>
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
                            : summary.checkedInToday
                                ? "Checked in for today"
                                : "Say hello for today"
                    }
                    disabled={busy || summary.checkedInToday}
                    onPress={() => void handleCheckin()}
                />
                <Action
                    subtle
                    label={summary.restModeActive ? "Leave Rest Mode" : "Rest Mode"}
                    disabled={busy}
                    onPress={() => void handleToggleRestMode()}
                />
            </View>
        </View>
    );
}
