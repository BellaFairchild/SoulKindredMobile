import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSignIn, useSignUp } from "@clerk/clerk-expo";
import { Link, useRouter } from "expo-router";
import { useTheme } from "@/context/AppTheme";
import { ADULTS_ONLY_MESSAGE, birthDateStatus } from "@/constants/age";
import { rememberAgePass } from "@/auth/ageAttestation";

type Step = "age" | "signup" | "verify" | "login" | "resetEmail" | "resetCode";

export default function BetaAuthScreen({ mode }: { mode: "signup" | "login" }) {
  const router = useRouter();
  const { theme } = useTheme();
  const registration = useSignUp();
  const login = useSignIn();
  const [step, setStep] = useState<Step>(mode === "signup" ? "age" : "login");
  const [birthDate, setBirthDate] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const signupStartedFor = useRef("");
  const lock = useRef(false);

  function changeStep(next: Step) { setError(""); setNotice(""); setCode(""); setStep(next); }
  async function act(fn: () => Promise<void> | void, fallback: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try { await fn(); } catch { setError(fallback); }
    finally { lock.current = false; setBusy(false); }
  }
  async function submit() {
    switch (step) {
      case "age": {
        const result = birthDateStatus(birthDate);
        if (result === "invalid") { setError("Enter a valid date as YYYY-MM-DD."); return; }
        if (result === "underage") { setBirthDate(""); setError(ADULTS_ONLY_MESSAGE); return; }
        setBirthDate(""); changeStep("signup"); return;
      }
      case "signup":
        if (!registration.isLoaded || !email.trim() || !password) return;
        return act(async () => {
          const address = email.trim();
          if (signupStartedFor.current !== address) {
            await registration.signUp.create({ emailAddress: address, password });
            signupStartedFor.current = address;
          }
          await registration.signUp.prepareEmailAddressVerification({ strategy: "email_code" });
          setPassword("");
          changeStep("verify");
        }, "Couldn’t start sign-up. Check your email and password requirements, then try again. If you already have an account, sign in.");
      case "verify":
        if (!registration.isLoaded || !code.trim()) return;
        return act(async () => {
          const result = registration.signUp.status === "complete" ? registration.signUp
            : await registration.signUp.attemptEmailAddressVerification({ code: code.trim() });
          if (result.status !== "complete" || !result.createdSessionId || !result.createdUserId) {
            setError("Sign-up needs another step. Please contact support if this keeps happening."); return;
          }
          rememberAgePass(result.createdUserId);
          await registration.setActive({ session: result.createdSessionId });
          router.replace("/");
        }, "That code didn’t work. Check it or request a new code.");
      case "login":
        if (!login.isLoaded || !email.trim() || !password) return;
        return act(async () => {
          const result = await login.signIn.create({ identifier: email.trim(), password });
          if (result.status !== "complete" || !result.createdSessionId) {
            setError("This account requires another sign-in step. Contact support to continue."); return;
          }
          await login.setActive({ session: result.createdSessionId });
          router.replace("/");
        }, "Couldn’t sign in. Check your email and password or reset your password.");
      case "resetEmail":
        if (!login.isLoaded || !email.trim()) return;
        return act(async () => {
          await login.signIn.create({ strategy: "reset_password_email_code", identifier: email.trim() });
          setPassword("");
          changeStep("resetCode");
        }, "Couldn’t request a reset. Check your email and try again later.");
      case "resetCode":
        if (!login.isLoaded || !code.trim() || !password) return;
        return act(async () => {
          const result = await login.signIn.attemptFirstFactor({
            strategy: "reset_password_email_code", code: code.trim(), password,
          });
          const completed = result.status === "needs_new_password"
            ? await result.resetPassword({ password, signOutOfOtherSessions: true }) : result;
          if (completed.status !== "complete" || !completed.createdSessionId) {
            setError("The password was not reset. Try requesting a new code."); return;
          }
          await login.setActive({ session: completed.createdSessionId });
          router.replace("/");
        }, "Couldn’t reset your password. Check the code and password requirements.");
    }
  }

  const title: Record<Step, string> = {
    age: "First, check your age", signup: "Create your account", verify: "Check your email",
    login: "Welcome back", resetEmail: "Reset your password", resetCode: "Choose a new password",
  };
  const button: Record<Step, string> = {
    age: "Continue", signup: "Send verification code", verify: "Verify email",
    login: "Sign in", resetEmail: "Send reset code", resetCode: "Reset password",
  };
  const canSubmit = !busy && (step === "age" || (mode === "signup" ? registration.isLoaded : login.isLoaded));
  const text = { color: theme.primaryText, fontSize: 16 };
  const field = { ...text, padding: 13, borderWidth: 1, borderColor: theme.secondaryText, borderRadius: 10 };
  const link = { color: theme.accentText, fontSize: 16, paddingVertical: 10 };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.appBackground }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24, gap: 14, width: "100%", maxWidth: 520, alignSelf: "center" }}>
          <Text accessibilityRole="header" style={{ ...text, fontSize: 29, fontWeight: "700" }}>{title[step]}</Text>
          {step === "age" && <>
            <Text style={text}>Soul Kindred is for adults 18+. Your birth date stays on this screen.</Text>
            <Text style={text}>Birth date (YYYY-MM-DD)</Text>
            <TextInput accessibilityLabel="Birth date, YYYY-MM-DD" value={birthDate} onChangeText={setBirthDate} placeholder="YYYY-MM-DD" placeholderTextColor={theme.secondaryText} autoComplete="off" maxLength={10} style={field} />
          </>}
          {(["signup", "login", "resetEmail"].includes(step)) && <>
            <Text style={text}>Email</Text>
            <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" style={field} />
          </>}
          {(step === "verify" || step === "resetCode") && <>
            <Text style={text}>Code sent to {email.trim()}</Text>
            <TextInput accessibilityLabel="Email code" value={code} onChangeText={setCode} autoComplete="one-time-code" keyboardType="number-pad" style={field} />
          </>}
          {(["signup", "login", "resetCode"].includes(step)) && <>
            <Text style={text}>{step === "resetCode" ? "New password" : "Password"}</Text>
            <TextInput accessibilityLabel="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={step === "login" ? "current-password" : "new-password"} style={field} />
          </>}
          {step === "signup" && Platform.OS === "web" && <View nativeID="clerk-captcha" />}
          {!!error && <Text accessibilityRole="alert" style={text}>{error}</Text>}
          {!!notice && <Text accessibilityLiveRegion="polite" style={text}>{notice}</Text>}
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: !canSubmit, busy }} disabled={!canSubmit} onPress={() => void submit()} style={{ minHeight: 48, justifyContent: "center", alignItems: "center", backgroundColor: "#0F666A", borderRadius: 10, opacity: canSubmit ? 1 : 0.55 }}>
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>{busy ? "Please wait…" : button[step]}</Text>
          </Pressable>
          {step === "verify" && <Pressable disabled={busy} accessibilityRole="button" onPress={() => void act(async () => {
            if (!registration.isLoaded) return;
            await registration.signUp.prepareEmailAddressVerification({ strategy: "email_code" });
            setCode(""); setNotice("A new code was sent.");
          }, "Couldn’t resend the code yet. Try again shortly.")}><Text style={link}>Send another code</Text></Pressable>}
          {step === "login" && <Pressable accessibilityRole="button" onPress={() => { setPassword(""); changeStep("resetEmail"); }}><Text style={link}>Forgot password?</Text></Pressable>}
          {step === "resetCode" && <Pressable disabled={busy} accessibilityRole="button" onPress={() => { setPassword(""); changeStep("resetEmail"); }}><Text style={link}>Request another code</Text></Pressable>}
          {step.startsWith("reset") && <Pressable disabled={busy} accessibilityRole="button" onPress={() => { setPassword(""); changeStep("login"); }}><Text style={link}>Back to sign in</Text></Pressable>}
          {step === "login" && <Link href="/(auth)/signup" style={link}>Create an account</Link>}
          {mode === "signup" && <Link href="/(auth)/login" style={link}>Already have an account? Sign in</Link>}
          <Link href="/get-help" style={link}>Get Help</Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
