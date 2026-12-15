import { useMemo, useState } from "react";
import { TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../convex/_generated/api";
import { useTheme, type ThemeChoice } from "@/context/AppTheme";
import { useAuth } from "@/auth/useAuth";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import { getDeviceTimeZone } from "@/lib/checkinQueue";

export default function Settings() {
  const router = useRouter();
  const { theme, themeChoice, setThemeChoice } = useTheme();
  const { logout } = useAuth();
  const timeZone = useMemo(() => getDeviceTimeZone(), []);
  const progress = useQuery(api.progress.getSummary, { timeZone });
  const setRestMode = useMutation(api.progress.setRestMode);
  const updateProgressPrefs = useMutation(api.progress.updatePreferences);
  const erase = useMutation(api.account.requestEraseMemories);
  const remove = useMutation(api.account.requestDeletion);
  const [confirm, setConfirm] = useState<"memories" | "account" | null>(null);
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function toggleProgressSetting(action: () => Promise<unknown>, okMessage: string) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await action();
      setNotice(okMessage);
    } catch (e) {
      setError(e instanceof ConvexError && typeof e.data === "string" ? e.data : "Couldn’t update that setting. Try again.");
    } finally { setBusy(false); }
  }

  async function submit() {
    if (busy || !confirm || (confirm === "account" && word !== "DELETE")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      if (confirm === "memories") {
        await erase(); setNotice("Your saved memories are being erased.");
      } else {
        await remove();
        // The drawer guard also blocks a pending account if sign-out is interrupted.
        await logout().catch(() => undefined);
        router.replace("/");
        return;
      }
      setConfirm(null); setWord("");
    } catch (e) {
      setError(e instanceof ConvexError && typeof e.data === "string" ? e.data : "Couldn’t start that request. Try again.");
    } finally { setBusy(false); }
  }
  return <Screen title="Settings">
    <Copy>Appearance</Copy>
    <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
      {(["system", "dark", "light"] as ThemeChoice[]).map((choice) => <Action key={choice}
        label={choice.charAt(0).toUpperCase() + choice.slice(1)} selected={themeChoice === choice} onPress={() => setThemeChoice(choice)} />)}
    </View>
    {progress && <>
      <Copy>Daily progress & Rest Mode</Copy>
      <Action
        subtle
        disabled={busy}
        label={progress.restModeActive ? "Rest Mode: On (streak paused)" : "Rest Mode: Off (free anytime)"}
        onPress={() => void toggleProgressSetting(
          () => setRestMode({ active: !progress.restModeActive, timeZone }),
          progress.restModeActive ? "Rest Mode turned off." : "Rest Mode turned on. Your streak is paused with no penalty."
        )}
      />
      <Action
        subtle
        disabled={busy}
        label={progress.showStreak ? "Consecutive streak: Visible" : "Consecutive streak: Hidden"}
        onPress={() => void toggleProgressSetting(
          () => updateProgressPrefs({ showStreak: !progress.showStreak }),
          progress.showStreak ? "Consecutive streak hidden. Lifetime Days Together stays saved." : "Consecutive streak shown."
        )}
      />
      <Action
        subtle
        disabled={busy}
        label={progress.gamificationEnabled ? "Days Together card: Shown" : "Days Together card: Off"}
        onPress={() => void toggleProgressSetting(
          () => updateProgressPrefs({ gamificationEnabled: !progress.gamificationEnabled }),
          progress.gamificationEnabled ? "Days Together card hidden. Core tools remain unchanged." : "Days Together card shown on Home."
        )}
      />
    </>}
    <Action subtle label="Memory Journal" onPress={() => router.push("/(drawer)/memories")} />
    <Action subtle label="Plan & usage" onPress={() => router.push("/(drawer)/plan")} />
    <Action subtle label="Insights" onPress={() => router.push("/(drawer)/insights")} />
    <Action subtle label="Privacy policy" onPress={() => router.push("/legal/privacy")} />
    <Action subtle label="Terms of service" onPress={() => router.push("/legal/terms")} />
    <Action subtle label="Get Help" onPress={() => router.push("/get-help")} />
    {!confirm ? <>
      <Action subtle label="Erase companion memories" onPress={() => { setError(""); setNotice(""); setConfirm("memories"); }} />
      <Action subtle label="Delete account" onPress={() => { setError(""); setNotice(""); setConfirm("account"); }} />
      <Action subtle label="Sign out" onPress={() => void logout().then(() => router.replace("/")).catch(() => setError("Couldn’t sign out. Try again."))} />
    </> : <>
      {confirm === "account" ? <>
        <Copy>This permanently deletes your sign-in, chats, saved memories, journal and mood check-ins. Type DELETE to confirm.</Copy>
        <TextInput accessibilityLabel="Type DELETE to confirm" value={word} onChangeText={setWord} autoCapitalize="characters" autoCorrect={false}
          editable={!busy} style={{ color: theme.primaryText, fontSize: 16, borderWidth: 1, borderColor: theme.secondaryText, borderRadius: 8, padding: 12 }} />
      </> : <Copy>Erase the facts stored as companion memories? This won’t remove your chat history or journal.</Copy>}
      <Action label={busy ? "Submitting…" : confirm === "account" ? "Permanently delete account" : "Erase memories"}
        disabled={busy || (confirm === "account" && word !== "DELETE")} onPress={() => void submit()} />
      <Action subtle disabled={busy} label="Cancel" onPress={() => { setConfirm(null); setWord(""); setError(""); }} />
    </>}
    {!!notice && <Copy>{notice}</Copy>}
    {!!error && <Copy alert>{error}</Copy>}
  </Screen>;
}
