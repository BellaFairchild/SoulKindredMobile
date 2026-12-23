import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSignIn, useSignUp } from '@clerk/clerk-expo';
import { Link, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { StatusBar } from 'expo-status-bar';

import { ADULTS_ONLY_MESSAGE, birthDateStatus } from '@/constants/age';
import { rememberAgePass } from '@/auth/ageAttestation';
import { AuthErrorContext, findEmailCodeFactor, formatAuthError } from '@/auth/clerkErrors';
import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

type Step =
  | 'age'
  | 'signup'
  | 'verify'
  | 'login'
  | 'loginEmail'
  | 'loginCode'
  | 'resetEmail'
  | 'resetCode';

export default function BetaAuthScreen({ mode }: { mode: 'signup' | 'login' }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const registration = useSignUp();
  const login = useSignIn();

  const [step, setStep] = useState<Step>(mode === 'signup' ? 'age' : 'login');
  const [birthDate, setBirthDate] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const signupStartedFor = useRef('');
  const emailCodeAddressId = useRef('');
  const lock = useRef(false);

  function changeStep(next: Step) {
    setError('');
    setNotice('');
    setCode('');
    if (next === 'signup') {
      signupStartedFor.current = '';
    }
    if (next === 'login' || next === 'loginEmail') {
      emailCodeAddressId.current = '';
    }
    setStep(next);
  }

  async function act(
    fn: () => Promise<void> | void,
    fallback: string,
    context: AuthErrorContext
  ) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (err) {
      const mapped = formatAuthError(err, fallback, context);
      if (mapped.alreadySignedIn) {
        router.replace('/');
        return;
      }
      setError(mapped.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function submit() {
    switch (step) {
      case 'age': {
        const result = birthDateStatus(birthDate);
        if (result === 'invalid') {
          setError('Enter a valid date as YYYY-MM-DD.');
          return;
        }
        if (result === 'underage') {
          setBirthDate('');
          setError(ADULTS_ONLY_MESSAGE);
          return;
        }
        setBirthDate('');
        changeStep('signup');
        return;
      }
      case 'signup':
        if (!registration.isLoaded || !email.trim() || !password) return;
        return act(async () => {
          const address = email.trim();
          if (signupStartedFor.current !== address) {
            await registration.signUp.create({ emailAddress: address, password });
            signupStartedFor.current = address;
          }
          await registration.signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
          setPassword('');
          changeStep('verify');
        }, 'Couldn’t start sign-up. Check your email and password requirements, then try again. If you already have an account, sign in.', 'signup');
      case 'verify':
        if (!registration.isLoaded || !code.trim()) return;
        return act(async () => {
          const result =
            registration.signUp.status === 'complete'
              ? registration.signUp
              : await registration.signUp.attemptEmailAddressVerification({ code: code.trim() });
          if (result.status !== 'complete' || !result.createdSessionId || !result.createdUserId) {
            setError('Sign-up needs another step. Please contact support if this keeps happening.');
            return;
          }
          rememberAgePass(result.createdUserId);
          await registration.setActive({ session: result.createdSessionId });
          router.replace('/');
        }, 'That code didn’t work. Check it or request a new code.', 'code');
      case 'login':
        if (!login.isLoaded || !email.trim() || !password) return;
        return act(async () => {
          const result = await login.signIn.create({ identifier: email.trim(), password });
          if (result.status !== 'complete' || !result.createdSessionId) {
            setError('This account requires another sign-in step. Try signing in with an email code.');
            return;
          }
          await login.setActive({ session: result.createdSessionId });
          router.replace('/');
        }, 'Couldn’t sign in. Check your email and password, or sign in with an email code.', 'login');
      case 'loginEmail':
        if (!login.isLoaded || !email.trim()) return;
        return act(async () => {
          const attempt = await login.signIn.create({ identifier: email.trim() });
          const factor = findEmailCodeFactor(attempt.supportedFirstFactors);
          if (!factor) {
            setError('Email-code sign-in isn’t available for this account. Try signing in with your password.');
            return;
          }
          await login.signIn.prepareFirstFactor({
            strategy: 'email_code',
            emailAddressId: factor.emailAddressId,
          });
          emailCodeAddressId.current = factor.emailAddressId;
          setPassword('');
          changeStep('loginCode');
        }, 'Couldn’t send a sign-in code. Check your email address and try again.', 'login');
      case 'loginCode':
        if (!login.isLoaded || !code.trim()) return;
        return act(async () => {
          const result = await login.signIn.attemptFirstFactor({
            strategy: 'email_code',
            code: code.trim(),
          });
          if (result.status !== 'complete' || !result.createdSessionId) {
            setError('This account requires another sign-in step. Contact support to continue.');
            return;
          }
          await login.setActive({ session: result.createdSessionId });
          router.replace('/');
        }, 'That code didn’t work. Check it or request a new code.', 'code');
      case 'resetEmail':
        if (!login.isLoaded || !email.trim()) return;
        return act(async () => {
          await login.signIn.create({
            strategy: 'reset_password_email_code',
            identifier: email.trim(),
          });
          setPassword('');
          changeStep('resetCode');
        }, 'Couldn’t request a reset. Check your email or try signing in with an email code.', 'reset');
      case 'resetCode':
        if (!login.isLoaded || !code.trim() || !password) return;
        return act(async () => {
          const result = await login.signIn.attemptFirstFactor({
            strategy: 'reset_password_email_code',
            code: code.trim(),
            password,
          });
          const completed =
            result.status === 'needs_new_password'
              ? await result.resetPassword({ password, signOutOfOtherSessions: true })
              : result;
          if (completed.status !== 'complete' || !completed.createdSessionId) {
            setError('The password was not reset. Try requesting a new code.');
            return;
          }
          await login.setActive({ session: completed.createdSessionId });
          router.replace('/');
        }, 'Couldn’t reset your password. Check the code and password requirements.', 'reset');
    }
  }

  const kicker: Record<Step, string> = {
    age: 'ADULTS ONLY (18+)',
    signup: 'CREATE ACCOUNT',
    verify: 'VERIFY EMAIL',
    login: 'WELCOME BACK',
    loginEmail: 'EMAIL CODE SIGN-IN',
    loginCode: 'ENTER CODE',
    resetEmail: 'PASSWORD RECOVERY',
    resetCode: 'NEW PASSWORD',
  };

  const title: Record<Step, string> = {
    age: 'First, check your age',
    signup: 'Create your account',
    verify: 'Check your email',
    login: 'Return to your sanctuary',
    loginEmail: 'Sign in with a code',
    loginCode: 'Check your email',
    resetEmail: 'Reset your password',
    resetCode: 'Choose a new password',
  };

  const button: Record<Step, string> = {
    age: 'Continue',
    signup: 'Send verification code',
    verify: 'Verify email',
    login: 'Sign in',
    loginEmail: 'Send sign-in code',
    loginCode: 'Sign in',
    resetEmail: 'Send reset code',
    resetCode: 'Reset password',
  };

  const isSignupStep = step === 'signup' || step === 'verify';
  const canSubmit =
    !busy && (step === 'age' || (isSignupStep ? registration.isLoaded : login.isLoaded));

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />

      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 24 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.centerColumn}>
            {/* Brand Header */}
            <View style={styles.brandRow}>
              <View style={styles.brandBadge}>
                <LinearGradient
                  colors={['#1B3E78', '#142D5B', '#0D1B3D']}
                  style={StyleSheet.absoluteFill}
                />
                <ExpoImage
                  source={HOME_IMAGES.brandMark}
                  style={styles.brandArt}
                  contentFit="cover"
                />
              </View>
              <Text style={styles.brandWordmark}>
                SoulKindred<Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
              </Text>
            </View>

            <LuminousGlass radius={28} showTopLightPass contentStyle={styles.card}>
              <Text style={styles.kicker}>{kicker[step]}</Text>
              <Text accessibilityRole="header" style={styles.title}>
                {title[step]}
                <Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
              </Text>

              {step === 'age' && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.helperText}>
                    Soul Kindred is for adults 18+. Your birth date stays on this screen and is
                    never stored.
                  </Text>
                  <Text style={styles.label}>Birth date (YYYY-MM-DD)</Text>
                  <TextInput
                    accessibilityLabel="Birth date, YYYY-MM-DD"
                    value={birthDate}
                    onChangeText={setBirthDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="rgba(166, 202, 226, 0.5)"
                    autoComplete="off"
                    maxLength={10}
                    style={styles.input}
                  />
                </View>
              )}

              {['signup', 'login', 'loginEmail', 'resetEmail'].includes(step) && (
                <View style={styles.fieldGroup}>
                  {step === 'loginEmail' && (
                    <Text style={styles.helperText}>
                      We’ll email you a 6-digit code so you can sign in without a password.
                    </Text>
                  )}
                  <Text style={styles.label}>Email</Text>
                  <TextInput
                    accessibilityLabel="Email"
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor="rgba(166, 202, 226, 0.5)"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    style={styles.input}
                  />
                </View>
              )}

              {(step === 'verify' || step === 'loginCode' || step === 'resetCode') && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.helperText}>Code sent to {email.trim()}</Text>
                  <Text style={styles.label}>Verification code</Text>
                  <TextInput
                    accessibilityLabel="Email code"
                    value={code}
                    onChangeText={setCode}
                    placeholder="Enter 6-digit code"
                    placeholderTextColor="rgba(166, 202, 226, 0.5)"
                    autoComplete="one-time-code"
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                </View>
              )}

              {['signup', 'login', 'resetCode'].includes(step) && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>
                    {step === 'resetCode' ? 'New password' : 'Password'}
                  </Text>
                  <TextInput
                    accessibilityLabel="Password"
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter password"
                    placeholderTextColor="rgba(166, 202, 226, 0.5)"
                    secureTextEntry
                    autoCapitalize="none"
                    autoComplete={step === 'login' ? 'current-password' : 'new-password'}
                    style={styles.input}
                  />
                </View>
              )}

              {step === 'signup' && Platform.OS === 'web' && <View nativeID="clerk-captcha" />}

              {!!error && (
                <Text accessibilityRole="alert" style={styles.errorBanner}>
                  {error}
                </Text>
              )}

              {!!notice && (
                <Text accessibilityLiveRegion="polite" style={styles.noticeBanner}>
                  {notice}
                </Text>
              )}

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !canSubmit, busy }}
                disabled={!canSubmit}
                onPress={() => void submit()}
                style={({ pressed }) => [
                  styles.ctaWrap,
                  !canSubmit && { opacity: 0.5 },
                  pressed && styles.pressed,
                ]}
              >
                <LinearGradient
                  colors={SANCTUARY_TOKENS.ctaGradient}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.ctaGrad}
                >
                  {busy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.ctaText}>{button[step]}</Text>
                      <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                    </>
                  )}
                </LinearGradient>
              </Pressable>

              <View style={styles.linksBlock}>
                {step === 'verify' && (
                  <Pressable
                    disabled={busy}
                    accessibilityRole="button"
                    onPress={() =>
                      void act(async () => {
                        if (!registration.isLoaded) return;
                        await registration.signUp.prepareEmailAddressVerification({
                          strategy: 'email_code',
                        });
                        setCode('');
                        setNotice('A new code was sent.');
                      }, 'Couldn’t resend the code yet. Try again shortly.', 'code')
                    }
                  >
                    <Text style={styles.linkText}>Send another code</Text>
                  </Pressable>
                )}

                {step === 'loginCode' && (
                  <Pressable
                    disabled={busy}
                    accessibilityRole="button"
                    onPress={() =>
                      void act(async () => {
                        if (!login.isLoaded || !emailCodeAddressId.current) return;
                        await login.signIn.prepareFirstFactor({
                          strategy: 'email_code',
                          emailAddressId: emailCodeAddressId.current,
                        });
                        setCode('');
                        setNotice('A new sign-in code was sent.');
                      }, 'Couldn’t resend the code yet. Try again shortly.', 'code')
                    }
                  >
                    <Text style={styles.linkText}>Send another code</Text>
                  </Pressable>
                )}

                {step === 'login' && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setPassword('');
                      changeStep('loginEmail');
                    }}
                  >
                    <Text style={styles.linkText}>Sign in with email code (no password)</Text>
                  </Pressable>
                )}

                {step === 'login' && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setPassword('');
                      changeStep('resetEmail');
                    }}
                  >
                    <Text style={styles.linkText}>Forgot password?</Text>
                  </Pressable>
                )}

                {step === 'resetCode' && (
                  <Pressable
                    disabled={busy}
                    accessibilityRole="button"
                    onPress={() => {
                      setPassword('');
                      changeStep('resetEmail');
                    }}
                  >
                    <Text style={styles.linkText}>Request another code</Text>
                  </Pressable>
                )}

                {(step.startsWith('reset') || step === 'loginEmail' || step === 'loginCode') && (
                  <Pressable
                    disabled={busy}
                    accessibilityRole="button"
                    onPress={() => {
                      setPassword('');
                      changeStep('login');
                    }}
                  >
                    <Text style={styles.linkText}>Back to password sign in</Text>
                  </Pressable>
                )}

                {(step === 'login' || step === 'loginEmail') && (
                  <Link href="/(auth)/signup" style={styles.linkText}>
                    Create an account
                  </Link>
                )}

                {mode === 'signup' && (
                  <Link href="/(auth)/login" style={styles.linkText}>
                    Already have an account? Sign in
                  </Link>
                )}
              </View>
            </LuminousGlass>

            {/* Always-free Crisis & Legal Footer */}
            <View style={styles.footerRow}>
              <Link href="/get-help" style={styles.helpLink}>
                Get Help (988)
              </Link>
              <Text style={styles.footerDot}>·</Text>
              <Link href="/legal/privacy" style={styles.legalLink}>
                Privacy
              </Link>
              <Text style={styles.footerDot}>·</Text>
              <Link href="/legal/terms" style={styles.legalLink}>
                Terms
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  flex1: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  centerColumn: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: 18,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  brandBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandArt: { width: 38, height: 38 },
  brandWordmark: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 30,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  card: { padding: 24, gap: 14 },
  kicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.7,
    color: SANCTUARY_TOKENS.cyan,
  },
  title: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 28,
    lineHeight: 34,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  helperText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 20,
    color: SANCTUARY_TOKENS.textMuted,
    marginBottom: 4,
  },
  fieldGroup: { gap: 6 },
  label: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  input: {
    height: 50,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(8, 17, 38, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.36)',
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  errorBanner: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    lineHeight: 19,
    color: '#FDE68A',
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.45)',
    borderRadius: 12,
    padding: 12,
  },
  noticeBanner: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    lineHeight: 19,
    color: '#5EEAD4',
    backgroundColor: 'rgba(45, 212, 191, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.45)',
    borderRadius: 12,
    padding: 12,
  },
  ctaWrap: {
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
    marginTop: 4,
  },
  ctaGrad: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: '#FFFFFF',
  },
  linksBlock: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  linkText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.cyanSoft,
    paddingVertical: 4,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  helpLink: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    color: '#5EEAD4',
  },
  legalLink: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
  },
  footerDot: { color: SANCTUARY_TOKENS.textMuted },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
});
