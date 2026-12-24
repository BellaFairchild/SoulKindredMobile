import { useState } from "react";
import { TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import { useTheme } from "@/context/AppTheme";
import { useAuth } from "@/auth/useAuth";
import { useAuroraAccountData } from "@/hooks/useAuroraAccountData";
import {
  APPEARANCE_PRESETS,
  CREATOR_PERSONALITIES,
  DEFAULT_APPEARANCE_ID,
  DEFAULT_VOICE_ID,
  normalizeLegacyPersonality,
  VOICE_PROFILES,
} from "../../../convex/lib/companionCatalog";

export default function ProfileEditor({ companion = false }: { companion?: boolean }) {
  const account = useAuroraAccountData();
  if (!account.ready || !account.userId) return <Screen title="Your Kindred"><Copy>Loading your account…</Copy></Screen>;
  return <AccountEditor key={account.userId} companion={companion} account={account} />;
}

function AccountEditor({ companion, account }: { companion: boolean; account: ReturnType<typeof useAuroraAccountData> }) {
  const router = useRouter();
  const { theme } = useTheme();
  const { user } = useAuth();
  const profile = account.profile;
  const result = useQuery(api.companions.getActive, companion && account.ready ? {} : "skip");
  const activeCompanion = result?.userId === account.userId ? result : undefined;
  const updateUser = useMutation(api.users.updateProfile);
  const updateCompanion = useMutation(api.companions.updateActive);

  const [draftName, setDraftName] = useState<string | null>(null);
  const [nextLook, setNextLook] = useState<string | null>(null);
  const [nextVoice, setNextVoice] = useState<string | null>(null);
  const [nextPreset, setNextPreset] = useState<string | null>(null);
  const [nextMemory, setNextMemory] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const name = draftName ?? (companion ? activeCompanion?.name ?? profile?.companion?.name ?? "Kindred" : profile?.name ?? "");
  const look = nextLook ?? activeCompanion?.appearancePresetId ?? profile?.companion?.appearancePresetId ?? DEFAULT_APPEARANCE_ID;
  const voice = nextVoice ?? activeCompanion?.voiceProfileId ?? DEFAULT_VOICE_ID;
  const preset = nextPreset ?? normalizeLegacyPersonality(activeCompanion?.personaPreset ?? profile?.companion?.personaPreset);
  const memoryConsent = nextMemory ?? activeCompanion?.memoryConsent ?? profile?.memoryConsent ?? false;

  const dirty = companion
    ? draftName !== null || nextLook !== null || nextVoice !== null || nextPreset !== null || nextMemory !== null
    : draftName !== null;

  async function save() {
    if (busy || !name.trim() || !dirty) return;
    setBusy(true);
    setStatus("");
    try {
      if (companion) {
        await updateCompanion({
          ...(draftName !== null ? { name } : {}),
          ...(nextLook !== null ? { appearancePresetId: look } : {}),
          ...(nextVoice !== null ? { voiceProfileId: voice } : {}),
          ...(nextPreset !== null ? { personaPreset: preset } : {}),
          ...(nextMemory !== null ? { memoryConsent } : {}),
        });
      } else {
        await updateUser({ name });
      }
      setDraftName(null);
      setNextLook(null);
      setNextVoice(null);
      setNextPreset(null);
      setNextMemory(null);
      setStatus("Saved. Your conversation history stays intact.");
    } catch {
      setStatus("Couldn’t save your changes. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (companion && !activeCompanion) return <Screen title="Your Kindred"><Copy>{result === null ? "No saved Kindred yet." : "Loading your Kindred…"}</Copy><Action subtle label="Back" onPress={() => router.back()} /></Screen>;
  const label = companion ? "Kindred name" : "Your first name";
  return <Screen title={companion ? "Your Kindred" : "Profile"}>
    {!companion && <Copy>{user?.primaryEmailAddress?.emailAddress ?? ""}</Copy>}
    <Copy>{label}</Copy>
    <TextInput accessibilityLabel={label} value={name} onChangeText={setDraftName} editable={!busy} maxLength={40}
      style={{ color: theme.primaryText, borderColor: theme.secondaryText, borderWidth: 1, borderRadius: 8, padding: 12 }} />
    {companion && <>
      <Copy>Look</Copy>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {APPEARANCE_PRESETS.map((item) => (
          <Action key={item.id} label={item.label} selected={look === item.id} subtle={look !== item.id} disabled={busy} onPress={() => setNextLook(item.id)} />
        ))}
      </View>
      <Copy>Voice preference (spoken voice is not enabled in beta)</Copy>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {VOICE_PROFILES.map((item) => (
          <Action key={item.id} label={item.label} selected={voice === item.id} subtle={voice !== item.id} disabled={busy} onPress={() => setNextVoice(item.id)} />
        ))}
      </View>
      <Copy>Personality</Copy>
      {CREATOR_PERSONALITIES.map((item) => (
        <Action key={item.id} label={item.label} selected={preset === item.id} subtle={preset !== item.id} disabled={busy} onPress={() => setNextPreset(item.id)} />
      ))}
      <Copy>Memory preference</Copy>
      <Action
        subtle={!memoryConsent}
        selected={memoryConsent}
        disabled={busy}
        label={memoryConsent ? "Memory: Opted in" : "Memory: Off"}
        onPress={() => setNextMemory(!memoryConsent)}
      />
      <Action subtle label="Open Memory Journal" onPress={() => router.push("/(drawer)/memories")} />
    </>}
    {!!status && <Copy>{status}</Copy>}
    <Action label={busy ? "Saving…" : "Save"} disabled={busy || !name.trim() || !dirty} onPress={() => void save()} />
    <Action subtle label="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(drawer)/(tabs)")} />
  </Screen>;
}
