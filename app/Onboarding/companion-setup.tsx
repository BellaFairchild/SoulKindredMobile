import { Redirect, useRouter } from "expo-router";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../../convex/_generated/api";
import { useTheme } from "@/context/AppTheme";

const presets = [
  ["Grounded", "Calm and steady"],
  ["Curious", "Reflective and thoughtful"],
  ["Warm", "Gentle and encouraging"],
] as const;

export default function CompanionSetup() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const profile = useQuery(api.users.getUser, isAuthenticated ? {} : "skip");
  const save = useMutation(api.users.completeOnboarding);
  const { theme } = useTheme();
  const [name, setName] = useState("");
  const [preset, setPreset] = useState<string>(presets[0][0]);
  const [companion, setCompanion] = useState("Kindred");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (isLoading || (isAuthenticated && profile === undefined)) return <ActivityIndicator accessibilityLabel="Loading your profile" />;
  if (!profile?.adultConfirmed || profile.deletionPending || profile.onboardingComplete) return <Redirect href="/" />;
  const text = { color: theme.primaryText, fontSize: 16 };
  const field = { ...text, borderWidth: 1, borderColor: theme.secondaryText, borderRadius: 8, padding: 12 };
  async function finish() {
    if (!name.trim() || !companion.trim() || busy) return;
    setBusy(true); setError("");
    try {
      await save({ name: name.trim(), companion: { name: companion.trim(), personaPreset: preset } });
      router.replace("/");
    } catch { setError("Couldn’t save your companion. Please try again."); }
    finally { setBusy(false); }
  }
  return <SafeAreaView style={{ flex: 1, justifyContent: "center", backgroundColor: theme.appBackground, padding: 24, gap: 14 }}>
    <Text accessibilityRole="header" style={{ ...text, fontSize: 25, fontWeight: "700" }}>Make it yours</Text>
    <Text style={text}>Your first name</Text>
    <TextInput value={name} onChangeText={setName} accessibilityLabel="Your first name" maxLength={40} style={field} />
    <Text style={text}>Your companion’s name</Text>
    <TextInput value={companion} onChangeText={setCompanion} accessibilityLabel="Companion name" maxLength={40} style={field} />
    <Text style={text}>Choose a personality</Text>
    {presets.map(([id, label]) => <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: preset === id }} onPress={() => setPreset(id)} style={{ ...field, borderWidth: preset === id ? 2 : 1 }}>
      <Text style={text}>{id} · {label}</Text>
    </Pressable>)}
    {!!error && <Text accessibilityRole="alert" style={text}>{error}</Text>}
    <Pressable accessibilityRole="button" disabled={busy || !name.trim() || !companion.trim()} onPress={() => void finish()} style={{ padding: 14, borderRadius: 8, backgroundColor: "#0F666A", opacity: busy || !name.trim() || !companion.trim() ? 0.55 : 1 }}>
      <Text style={{ color: "white", fontWeight: "700" }}>{busy ? "Saving…" : "Go to my cabin"}</Text>
    </Pressable>
  </SafeAreaView>;
}
