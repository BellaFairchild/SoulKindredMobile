import { Redirect, Link } from "expo-router";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { api } from "../convex/_generated/api";
import { useAuth } from "@/auth/useAuth";
import { useTheme } from "@/context/AppTheme";
import { ADULTS_ONLY_MESSAGE, birthDateStatus } from "@/constants/age";
import { clearAgePass, hasAgePass } from "@/auth/ageAttestation";
import { accountOwnedRecord } from "@/lib/accountScope";

export default function Index() {
  const { user } = useAuth();
  return <AccountIndex key={user?.id ?? "signed-out"} />;
}

function AccountIndex() {
  const { user, loading, logout } = useAuth();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const userId = user?.id;
  const observedProfile = useQuery(api.users.getUser, !loading && userId && isAuthenticated ? {} : "skip");
  const profile = accountOwnedRecord(observedProfile, !loading && isAuthenticated ? userId : undefined, row => row.clerkId);
  const storeUser = useMutation(api.users.storeUser);
  const attest = useMutation(api.users.attestAdult);
  const { theme } = useTheme();
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const pending = Boolean(userId && hasAgePass(userId) && !profile?.adultConfirmed);

  useEffect(() => {
    if (!userId || !isAuthenticated || profile !== null) return;
    let ignore = false;
    void storeUser().catch(() => { if (!ignore) setError("Couldn’t set up your profile. Try again."); });
    return () => { ignore = true; };
  }, [userId, isAuthenticated, profile, storeUser, retry]);

  useEffect(() => {
    if (!userId || !profile || !pending || profile.deletionPending) return;
    let ignore = false;
    void attest().then(() => clearAgePass(userId)).catch(() => {
      if (!ignore) setError("Couldn’t save your age check. Try again.");
    });
    return () => { ignore = true; };
  }, [userId, profile, pending, attest, retry]);

  if (!loading && !user) return <Redirect href="/(auth)/login" />;
  if (!loading && profile?.adultConfirmed && !profile.deletionPending) {
    return <Redirect href={profile.onboardingComplete ? "/(drawer)/(tabs)" : "/Onboarding/companion-setup"} />;
  }

  const checkAge = async () => {
    if (!profile || profile.deletionPending || profile.adultConfirmed || saving) return;
    const result = birthDateStatus(date);
    setDate("");
    if (result !== "adult") { setError(result === "underage" ? ADULTS_ONLY_MESSAGE : "Enter a valid date as YYYY-MM-DD."); return; }
    setError(""); setSaving(true);
    try { await attest(); } catch { setError("Couldn’t save your age check. Try again."); }
    finally { setSaving(false); }
  };
  const showAge = profile && !pending && !profile.deletionPending;
  const text = { color: theme.primaryText, fontSize: 16 };
  return <View style={{ flex: 1, padding: 28, gap: 16, justifyContent: "center", backgroundColor: theme.appBackground }}>
    {showAge ? <>
      <Text accessibilityRole="header" style={{ ...text, fontWeight: "700", fontSize: 25 }}>Check your age</Text>
      <Text style={text}>Enter your birth date as YYYY-MM-DD. We keep only whether you are 18 or older.</Text>
      <TextInput accessibilityLabel="Birth date, YYYY-MM-DD" value={date} onChangeText={setDate} maxLength={10} autoComplete="off" style={{ ...text, borderWidth: 1, borderColor: theme.secondaryText, padding: 12, borderRadius: 8 }} />
      <Pressable accessibilityRole="button" disabled={saving} onPress={() => void checkAge()}><Text style={text}>Continue</Text></Pressable>
    </> : profile?.deletionPending ? <Text style={text}>Your account deletion is in progress.</Text>
    : error ? <Pressable accessibilityRole="button" onPress={() => { setError(""); setRetry((x) => x + 1); }}><Text style={text}>Try again</Text></Pressable>
    : !isLoading && user && !isAuthenticated ? <Text style={text}>Couldn’t connect your account. Try signing out and back in.</Text>
    : <ActivityIndicator accessibilityLabel="Getting your account ready" />}
    {!!error && <Text accessibilityRole="alert" style={text}>{error}</Text>}
    {user && <Pressable accessibilityRole="button" onPress={() => void logout()}><Text style={text}>Sign out</Text></Pressable>}
    <Link href="/get-help" style={text}>Get Help</Link>
  </View>;
}
