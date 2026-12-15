import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useAction, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../../convex/_generated/api";
import { BETA_PAYMENTS_ENABLED } from "@/constants/features";
import { useTheme } from "@/context/AppTheme";
import { Action, Copy, Screen } from "@/components/beta/Parts";

function formatMinutes(seconds: number): string {
    const mins = Math.round(seconds / 60);
    return `${mins} min`;
}

function formatPlanLabel(tier: string, status: string): string {
    if (tier === "circle") return "Kindred Circle";
    if (tier === "plus") {
        if (status === "grace_period") return "Kindred Plus (Grace Period)";
        if (status === "cancelled") return "Kindred Plus (Ends at Period End)";
        if (status === "trialing") return "Kindred Plus (Trial)";
        return "Kindred Plus";
    }
    return "Free Sanctuary";
}

export function PlanPreviewScreen() {
    const router = useRouter();
    const { theme } = useTheme();
    const billing = useQuery(api.billing.getBillingStatus, {});
    const syncSubscription = useAction(api.billing.syncSubscriptionFromServer);

    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    async function handleRestore() {
        if (busy) return;
        setNotice("");
        setError("");
        if (!BETA_PAYMENTS_ENABLED) {
            setNotice(
                "Purchases and subscription restore are turned off during beta. Core chat, journaling, privacy controls, and Get Help are always free."
            );
            return;
        }
        setBusy(true);
        try {
            const res = await syncSubscription({});
            setNotice(
                res.effective.isPaidActive
                    ? `Subscription verified: ${formatPlanLabel(res.effective.tier, res.effective.status)}.`
                    : "No active paid subscription was found for this account."
            );
        } catch (e) {
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t verify subscription status right now. Try again later."
            );
        } finally {
            setBusy(false);
        }
    }

    const isDark = theme.mode === "dark";
    const cardStyle = [
        styles.card,
        {
            backgroundColor: isDark ? "rgba(30, 41, 59, 0.72)" : theme.neutral,
            borderColor: theme.userBubbleBorder,
        },
    ];

    return (
        <Screen title="Plan & Usage">
            <View style={cardStyle}>
                <Text style={[styles.eyebrow, { color: theme.accentText }]}>
                    {BETA_PAYMENTS_ENABLED ? "SERVER-VERIFIED PLAN" : "BETA PREVIEW • BILLING OFF"}
                </Text>
                <Text style={[styles.heading, { color: theme.primaryText }]}>
                    {billing
                        ? formatPlanLabel(billing.tier, billing.status)
                        : "Loading your plan…"}
                </Text>
                <Text style={[styles.body, { color: theme.secondaryText }]}>
                    {BETA_PAYMENTS_ENABLED
                        ? "Subscriptions are verified server-side and bound to your SoulKindred account."
                        : "Real purchases are disabled during beta until sandbox billing and unit-economics checks are approved. Nothing is charged."}
                </Text>
                {billing?.expiresAt ? (
                    <Text style={[styles.meta, { color: theme.secondaryText }]}>
                        {billing.willRenew ? "Renews" : "Active until"}{" "}
                        {new Date(billing.expiresAt).toLocaleDateString()}
                    </Text>
                ) : null}
            </View>

            {billing?.suppressUpgradePrompts ? (
                <View style={cardStyle}>
                    <Text style={[styles.eyebrow, { color: theme.accentText }]}>
                        SUPPORT FIRST
                    </Text>
                    <Text style={[styles.body, { color: theme.primaryText }]}>
                        Upgrade options are hidden right now. Support resources and core grounding tools are always free and immediately reachable.
                    </Text>
                    <Action label="Open Get Help" onPress={() => router.push("/get-help")} />
                </View>
            ) : null}

            {billing ? (
                <View style={cardStyle}>
                    <Text style={[styles.eyebrow, { color: theme.accentText }]}>
                        MONTHLY USAGE GUARDRAILS ({billing.monthKey})
                    </Text>
                    <Text style={[styles.metricRow, { color: theme.primaryText }]}>
                        Voice allowance: {formatMinutes(billing.voiceUsedSeconds)} used of{" "}
                        {formatMinutes(billing.monthlyVoiceLimitSeconds)}
                    </Text>
                    <Text style={[styles.meta, { color: theme.secondaryText }]}>
                        Remaining voice: {formatMinutes(billing.remainingVoiceSeconds)}
                        {billing.voiceReservedSeconds > 0
                            ? ` (${formatMinutes(billing.voiceReservedSeconds)} reserved)`
                            : ""}
                    </Text>
                    <Text style={[styles.meta, { color: theme.secondaryText }]}>
                        Monthly spend guardrail: ${billing.settledCostUsd.toFixed(2)} / $
                        {billing.monthlySpendCapUsd.toFixed(2)} USD
                    </Text>
                    {(billing.killSwitches.billingKillSwitch ||
                        billing.killSwitches.paidAiKillSwitch ||
                        billing.killSwitches.voiceKillSwitch) && (
                        <Text style={[styles.meta, { color: theme.accentText }]}>
                            An emergency spend guardrail is currently active on the server. Core text chat, journaling, and Get Help remain unaffected.
                        </Text>
                    )}
                </View>
            ) : null}

            <View style={cardStyle}>
                <Text style={[styles.eyebrow, { color: theme.accentText }]}>
                    ALWAYS FREE • NEVER PAYWALLED
                </Text>
                {(billing?.alwaysFreeGuarantees ?? [
                    "Crisis support & Get Help (offline & online)",
                    "Privacy controls & Memory Journal inspection/erasure",
                    "Portable memory export & full account deletion",
                    "Rest Mode (streak pause) & lifetime Days Together",
                    "Core text chat, private journal, mood check-ins & grounding tools",
                ]).map((item) => (
                    <Text key={item} style={[styles.bullet, { color: theme.primaryText }]}>
                        • {item}
                    </Text>
                ))}
            </View>

            {billing && !billing.suppressUpgradePrompts ? (
                <View style={cardStyle}>
                    <Text style={[styles.eyebrow, { color: theme.accentText }]}>
                        KINDRED PLUS (PREVIEW HYPOTHESIS)
                    </Text>
                    <Text style={[styles.body, { color: theme.secondaryText }]}>
                        Planned optional membership for deeper voice time (Walk-With-Me + 4 synthetic Inworld voices) and calm sanctuary extras. Planned CAD targets: $14.99/mo or $119.99/yr — subject to final review before launch.
                    </Text>
                    <Action
                        subtle
                        disabled={busy}
                        label={
                            BETA_PAYMENTS_ENABLED
                                ? busy
                                    ? "Verifying…"
                                    : "Restore purchases"
                                : "Restore purchases (off in beta)"
                        }
                        onPress={() => void handleRestore()}
                    />
                </View>
            ) : null}

            {!!notice && <Copy>{notice}</Copy>}
            {!!error && <Copy alert>{error}</Copy>}

            <Action subtle label="Get Help" onPress={() => router.push("/get-help")} />
            <Action subtle label="Back to Settings" onPress={() => router.back()} />
        </Screen>
    );
}

const styles = StyleSheet.create({
    card: {
        borderWidth: 1,
        borderRadius: 16,
        padding: 16,
        gap: 8,
    },
    eyebrow: {
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 0.7,
    },
    heading: {
        fontSize: 20,
        fontWeight: "700",
    },
    metricRow: {
        fontSize: 15,
        fontWeight: "600",
    },
    body: {
        fontSize: 14,
        lineHeight: 20,
    },
    meta: {
        fontSize: 13,
        lineHeight: 18,
    },
    bullet: {
        fontSize: 14,
        lineHeight: 20,
    },
});
