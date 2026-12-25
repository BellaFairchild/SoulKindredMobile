import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSignIn, useSignUp } from '@clerk/clerk-expo';
import { Link, useRouter } from 'expo-router';
import { Image as ExpoImage } from 'expo-image';
import { StatusBar } from 'expo-status-bar';

import { ADULTS_ONLY_MESSAGE, birthDateStatus } from '@/constants/age';
import { rememberAgePass } from '@/auth/ageAttestation';
import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import {
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import {
  GlassCard,
  Eyebrow,
  DisplayTitle,
  BodyText,
  FieldLabel,
  GradientButton,
  GlassButton,
  SOUL_COLORS,
  SOUL_INPUT_STYLE,
} from '@/components/home/SoulUI';

type Step = 'age' | 'signup' | 'verify' | 'login' | 'resetEmail' | 'resetCode';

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
  const lock = useRef(false);

  function changeStep(next: Step) {
    setError('');
    setNotice('');
    setCode('');
    setStep(next);
  }

  async function act(fn: () => Promise<void> | void, fallback: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch {
      setError(fallback);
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
        }, 'Couldn’t start sign-up. Check your email and password requirements, then try again. If you already have an account, sign in.');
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
        }, 'That code didn’t work. Check it or request a new code.');
      case 'login':
        if (!login.isLoaded || !email.trim() || !password) return;
        return act(async () => {
          const result = await login.signIn.create({ identifier: email.trim(), password });
          if (result.status !== 'complete' || !result.createdSessionId) {
            setError('This account requires another sign-in step. Contact support to continue.');
            return;
          }
          await login.setActive({ session: result.createdSessionId });
          router.replace('/');
        }, 'Couldn’t sign in. Check your email and password or reset your password.');
      case 'resetEmail':
        if (!login.isLoaded || !email.trim()) return;
        return act(async () => {
          await login.signIn.create({
            strategy: 'reset_password_email_code',
            identifier: email.trim(),
          });
          setPassword('');
          changeStep('resetCode');
        }, 'Couldn’t request a reset. Check your email and try again later.');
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
        }, 'Couldn’t reset your password. Check the code and password requirements.');
    }
  }

  const kicker: Record<Step, string> = {
    age: 'YOUR FIRST KINDRED · 18+ ONLY',
    signup: 'YOUR FIRST KINDRED',
    verify: 'VERIFY EMAIL',
    login: 'YOUR FIRST KINDRED',
    resetEmail: 'PASSWORD RECOVERY',
    resetCode: 'NEW PASSWORD',
  };

  const title: Record<Step, string> = {
    age: 'Confirm your age',
    signup: 'Sign Up',
    verify: 'Check your email',
    login: 'Login',
    resetEmail: 'Reset password',
    resetCode: 'Choose new password',
  };

  const button: Record<Step, string> = {
    age: 'Continue',
    signup: 'Send verification code',
    verify: 'Verify email',
    login: 'Sign in',
    resetEmail: 'Send reset code',
    resetCode: 'Reset password',
  };

  const canSubmit =
    !busy && (step === 'age' || (mode === 'signup' ? registration.isLoaded : login.isLoaded));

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
            {/* Brand mark */}
            <View style={styles.brandRow}>
              <View style={styles.brandBadge}>
                <ExpoImage
                  source={HOME_IMAGES.brandMark}
                  style={styles.brandArt}
                  contentFit="contain"
                />
              </View>
              <Text style={styles.brandWordmark}>
                SoulKindred<Text style={{ color: SOUL_COLORS.cyan }}>.</Text>
              </Text>
            </View>

            {/* Figma #4 / #6 Page Header */}
            <View style={styles.titleBlock}>
              <Eyebrow>{kicker[step]}</Eyebrow>
              <DisplayTitle size={32}>{title[step]}</DisplayTitle>
            </View>

            {/* Glass Form Card */}
            <GlassCard>
              {step === 'age' && (
                <View style={styles.fieldGroup}>
                  <BodyText>
                    SoulKindred is for adults 18+. Your birth date stays on this screen and is never
                    stored.
                  </BodyText>
                  <FieldLabel>Birth date (YYYY-MM-DD)</FieldLabel>
                  <TextInput
                    accessibilityLabel="Birth date, YYYY-MM-DD"
                    value={birthDate}
                    onChangeText={setBirthDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="rgba(159, 178, 204, 0.55)"
                    autoComplete="off"
                    maxLength={10}
                    style={SOUL_INPUT_STYLE}
                  />
                </View>
              )}

              {['signup', 'login', 'resetEmail'].includes(step) && (
                <View style={styles.fieldGroup}>
                  <FieldLabel>Email</FieldLabel>
                  <TextInput
                    accessibilityLabel="Email"
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor="rgba(159, 178, 204, 0.55)"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    style={SOUL_INPUT_STYLE}
                  />
                </View>
              )}

              {(step === 'verify' || step === 'resetCode') && (
                <View style={styles.fieldGroup}>
                  <BodyText>Code sent to {email.trim()}</BodyText>
                  <FieldLabel>Verification code</FieldLabel>
                  <TextInput
                    accessibilityLabel="Email code"
                    value={code}
                    onChangeText={setCode}
                    placeholder="Enter 6-digit code"
                    placeholderTextColor="rgba(159, 178, 204, 0.55)"
                    autoComplete="one-time-code"
                    keyboardType="number-pad"
                    style={SOUL_INPUT_STYLE}
                  />
                </View>
              )}

              {['signup', 'login', 'resetCode'].includes(step) && (
                <View style={styles.fieldGroup}>
                  <FieldLabel>{step === 'resetCode' ? 'New password' : 'Password'}</FieldLabel>
                  <TextInput
                    accessibilityLabel="Password"
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter password"
                    placeholderTextColor="rgba(159, 178, 204, 0.55)"
                    secureTextEntry
                    autoCapitalize="none"
                    autoComplete={step === 'login' ? 'current-password' : 'new-password'}
                    style={SOUL_INPUT_STYLE}
                  />
                </View>
              )}

              {step === 'signup' && Platform.OS === 'web' && <View nativeID="clerk-captcha" />}

              {!!error && <BodyText alert>{error}</BodyText>}
              {!!notice && <Text style={styles.notice}>{notice}</Text>}

              <View style={styles.ctaCol}>
                <GradientButton
                  label={busy ? 'Working…' : button[step]}
                  trailingIcon="arrow-forward"
                  disabled={!canSubmit}
                  onPress={() => void submit()}
                />

                {step === 'login' && (
                  <GlassButton
                    label="Forgot password"
                    disabled={busy}
                    onPress={() => {
                      setPassword('');
                      changeStep('resetEmail');
                    }}
                  />
                )}

                {step === 'verify' && (
                  <GlassButton
                    label="Send another code"
                    disabled={busy}
                    onPress={() =>
                      void act(async () => {
                        if (!registration.isLoaded) return;
                        await registration.signUp.prepareEmailAddressVerification({
                          strategy: 'email_code',
                        });
                        setCode('');
                        setNotice('A new code was sent.');
                      }, 'Couldn’t resend the code yet. Try again shortly.')
                    }
                  />
                )}

                {step === 'resetCode' && (
                  <GlassButton
                    label="Request another code"
                    disabled={busy}
                    onPress={() => {
                      setPassword('');
                      changeStep('resetEmail');
                    }}
                  />
                )}

                {step.startsWith('reset') && (
                  <GlassButton
                    label="Back to sign in"
                    disabled={busy}
                    onPress={() => {
                      setPassword('');
                      changeStep('login');
                    }}
                  />
                )}
              </View>

              <View style={styles.switchRow}>
                {step === 'login' && (
                  <Link href="/(auth)/signup" style={styles.cyanLink}>
                    Create an account
                  </Link>
                )}
                {mode === 'signup' && (
                  <Link href="/(auth)/login" style={styles.cyanLink}>
                    Already have an account? Sign in
                  </Link>
                )}
              </View>
            </GlassCard>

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
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  centerColumn: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.5)',
    backgroundColor: 'rgba(16, 35, 70, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  brandArt: { width: 34, height: 34 },
  brandWordmark: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    color: SOUL_COLORS.moonlight,
  },
  titleBlock: {
    gap: 4,
    marginTop: 2,
  },
  fieldGroup: {
    gap: 8,
  },
  notice: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: '#5EEAD4',
  },
  ctaCol: {
    gap: 10,
    marginTop: 4,
  },
  switchRow: {
    paddingTop: 6,
  },
  cyanLink: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 15,
    color: SOUL_COLORS.cyan,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingTop: 8,
  },
  helpLink: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: '#5EEAD4',
  },
  legalLink: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    color: SOUL_COLORS.muted,
  },
  footerDot: {
    color: SOUL_COLORS.muted,
  },
});
