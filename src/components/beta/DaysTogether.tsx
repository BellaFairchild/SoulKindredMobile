import React, { useEffect, useState } from "react";
import { AppState, View } from "react-native";
import { useConvexConnectionState, useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Action, Copy } from "./Parts";

const minute = () => Math.floor(Date.now() / 60_000);

export class DaysTogetherBoundary extends React.Component<React.PropsWithChildren, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    render() {
        return this.state.failed ? <Copy>Days Together is unavailable right now.</Copy> : this.props.children;
    }
}

export function DaysTogether() {
    const [deviceZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
    const [refreshMinute, setRefreshMinute] = useState(minute);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(false);
    const status = useQuery(api.progress.status, deviceZone ? { deviceZone, refreshMinute } : "skip");
    const sayHello = useMutation(api.progress.sayHello);
    const { isWebSocketConnected } = useConvexConnectionState();
    useEffect(() => {
        const refresh = () => setRefreshMinute(minute());
        const timer = setInterval(refresh, 15_000);
        const listener = AppState.addEventListener("change", (state) => {
            if (state === "active") refresh();
        });
        return () => { clearInterval(timer); listener.remove(); };
    }, []);

    async function checkIn() {
        if (!status || !isWebSocketConnected || saving || status.checkedIn) return;
        setSaving(true);
        setError(false);
        try { await sayHello({ deviceZone, expectedDate: status.localDate }); }
        catch { setError(true); setRefreshMinute(minute()); }
        finally { setSaving(false); }
    }

    if (!deviceZone) return <Copy>A device time zone is needed for Days Together.</Copy>;
    return <View style={{ gap: 8 }}>
        <Copy>Days Together</Copy>
        {status && <Copy>{status.daysTogether} {status.daysTogether === 1 ? "day" : "days"} together. Your total never resets.</Copy>}
        {status?.reachedMilestones.length ? <Copy>{status.reachedMilestones.at(-1)?.days}-day milestone reached.</Copy> : null}
        {status?.checkedIn ? <Copy>You checked in today.</Copy> :
            <Action label={saving ? "Saving…" : "Say Hello"} subtle disabled={!status || !isWebSocketConnected || saving} onPress={checkIn} />}
        {!isWebSocketConnected ? <Copy>Connect to check in.</Copy> : null}
        {error ? <Copy alert>That check-in couldn’t be confirmed. You can try again.</Copy> : null}
    </View>;
}
