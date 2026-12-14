import { useState } from "react";
import { TextInput } from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import { useTheme } from "@/context/AppTheme";
import { useAuth } from "@/auth/useAuth";
const presets = ["Grounded", "Curious", "Warm"];

export default function ProfileEditor({ companion = false }: { companion?: boolean }) {
  const router = useRouter();
  const { theme } = useTheme();
  const { user } = useAuth();
  const profile = useQuery(api.users.getUser);
  const update = useMutation(api.users.updateProfile);
  const [draft, setDraft] = useState<string | null>(null);
  const [nextPreset, setPreset] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const name = draft ?? (companion ? profile?.companion?.name ?? "Kindred" : profile?.name ?? "");
  const oldPreset = profile?.companion?.personaPreset;
  const preset = nextPreset ?? (oldPreset && presets.includes(oldPreset) ? oldPreset : "Grounded");
  async function save() {
    setBusy(true); setStatus("");
    try {
      await update(companion ? { companionName: name, preset } : { name });
      setDraft(null); setPreset(null); setStatus("Saved.");
    } catch { setStatus("Couldn’t save your changes. Please try again."); }
    finally { setBusy(false); }
  }
  const label = companion ? "Companion name" : "Your first name";
  return <Screen title={companion ? "Your companion" : "Profile"}>
    {!companion && <Copy>{user?.primaryEmailAddress?.emailAddress ?? ""}</Copy>}
    <Copy>{label}</Copy>
    <TextInput accessibilityLabel={label} value={name} onChangeText={setDraft} editable={!busy} maxLength={40}
      style={{ color: theme.primaryText, borderColor: theme.secondaryText, borderWidth: 1, borderRadius: 8, padding: 12 }} />
    {companion && presets.map((choice) => <Action key={choice} label={choice} selected={preset === choice} disabled={busy} onPress={() => setPreset(choice)} />)}
    {!!status && <Copy>{status}</Copy>}
    <Action label={busy ? "Saving…" : "Save"} disabled={busy || !name.trim() || (draft === null && nextPreset === null)} onPress={() => void save()} />
    <Action subtle label="Back to Home" onPress={() => router.navigate("/(drawer)/(tabs)")} />
  </Screen>;
}
