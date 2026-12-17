import { useState } from "react";
import { TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useTheme } from "@/context/AppTheme";
import { Action, Copy, Screen } from "@/components/beta/Parts";

export default function Mood() {
  const router = useRouter();
  const log = useMutation(api.reflections.logMood);
  const { theme } = useTheme();
  const [mood, setMood] = useState("");
  const [intensity, setIntensity] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  async function save() {
    if (busy || !mood || !intensity) return;
    setBusy(true); setNotice(""); setError("");
    try {
      await log({ emotion: mood, intensity, note: note.trim() || undefined });
      setMood(""); setIntensity(0); setNote(""); setNotice("Mood saved. Thanks for checking in with yourself.");
    } catch { setError("Couldn’t save your mood. Please try again."); }
    finally { setBusy(false); }
  }
  return <Screen title="How are you today?">
    <View style={{ gap: 8 }}>
      {["Sad", "Neutral", "Calm", "Happy", "Inspired"].map((label) => <Action key={label} disabled={busy} selected={mood === label} label={label} onPress={() => setMood(label)} />)}
    </View>
    <Copy>How strong is that feeling? 1 is mild; 5 is strong.</Copy>
    <View style={{ flexDirection: "row", gap: 8 }}>
      {[1, 2, 3, 4, 5].map((value) => <Action key={value} disabled={busy} selected={intensity === value} label={String(value)} onPress={() => setIntensity(value)} />)}
    </View>
    <TextInput accessibilityLabel="Optional mood note" value={note} onChangeText={setNote} editable={!busy} maxLength={500} multiline
      placeholder="An optional note" placeholderTextColor={theme.secondaryText}
      style={{ borderWidth: 1, borderColor: theme.secondaryText, borderRadius: 8, padding: 12, color: theme.primaryText, minHeight: 76 }} />
    {!!notice && <Copy>{notice}</Copy>}
    {!!error && <Copy alert>{error}</Copy>}
    <Action disabled={busy || !mood || !intensity} label={busy ? "Saving…" : "Save mood"} onPress={() => void save()} />
    <Action subtle label="View Insights" onPress={() => router.push("/(drawer)/insights")} />
    <Action subtle label="Get Help" onPress={() => router.push("/get-help")} />
    <Action subtle label="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(drawer)/(tabs)")} />
  </Screen>;
}
