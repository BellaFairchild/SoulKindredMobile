import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Link, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { devError } from '@/lib/log';
import { useAuth } from '@/auth/useAuth';
import { useSoulKindred } from '@/state/useSoulKindred';
import { useAppStore } from '@/state/store';
import {
  ADULTS_ONLY_MESSAGE,
  ADULTS_ONLY_TITLE,
  ageGateMessage,
} from '@/constants/age';
import AdultAgeCheckbox from '@/components/age/AdultAgeCheckbox';
import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

type SignupStep = 1 | 2 | 3 | 4;

const AGE_RANGES = [
  { id: '18-30', label: '18 – 30', sub: 'Young Adult / Student' },
  { id: '30-40', label: '30 – 49', sub: 'Career / Family' },
  { id: '50-60', label: '50 – 64', sub: 'Established / Reflective' },
  { id: 'older', label: '65+', sub: 'Wisdom / Leisure' },
] as const;

const COMPANION_TYPES = [
  { id: 'female' as const, label: 'Female', desc: 'Warm, grounded, and nurturing' },
  { id: 'male' as const, label: 'Male', desc: 'Calm, steady, and reassuring' },
  { id: 'non-binary' as const, label: 'Non-binary', desc: 'Balanced, open, and adaptable' },
];

const TRAIT_CHOICES = [
  'Empathetic',
  'Supportive',
  'Warm',
  'Patient',
  'Encouraging',
  'Gentle',
  'Clear',
  'Playful',
] as const;

const WORLD_CHOICES = [
  { id: 'cabin', label: 'Cozy Cabin', image: HOME_IMAGES.sanctuaryCabin },
  { id: 'lake', label: 'Reflection Lake', image: HOME_IMAGES.worldReflectionLake },
  { id: 'beach', label: 'Starlit Beach', image: HOME_IMAGES.worldSandyBeach },
] as const;

export default function SignupScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const { signup, signInWithGoogle } = useAuth();
  const { setUser, setFriend } = useSoulKindred();
  const { setCompanionName, setCompanionTraits, setCurrentSceneId, completeOnboarding } =
    useAppStore();

  const [step, setStep] = useState<SignupStep>(1);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [ageRange, setAgeRange] = useState<string | null>(null);
  const [adultConfirmed, setAdultConfirmed] = useState(false);

  const [companionType, setCompanionType] = useState<'female' | 'male' | 'non-binary'>('non-binary');
  const [aiName, setAiName] = useState('Aria');
  const [themeId, setThemeId] = useState<string>('cabin');
  const [traits, setTraits] = useState<string[]>(['Empathetic', 'Warm', 'Supportive']);

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const toggleTrait = (trait: string) => {
    setTraits((prev) =>
      prev.includes(trait) ? prev.filter((t) => t !== trait) : [...prev, trait]
    );
  };

  const handleBack = () => {
    setError('');
    if (step > 1) {
      setStep((s) => (s - 1) as SignupStep);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(auth)/login');
    }
  };

  const handleNext = () => {
    setError('');
    if (step === 1) {
      if (!username.trim() || !email.trim()) {
        setError('Please enter your preferred name and email.');
        return;
      }
      if (!password || password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      const ageMsg = ageGateMessage(ageRange, adultConfirmed);
      if (ageMsg) {
        setError(ageMsg);
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (!aiName.trim()) {
        setError('Please choose a name for your companion.');
        return;
      }
      if (traits.length === 0) {
        setError('Please select at least one personality trait.');
        return;
      }
      setStep(4);
      return;
    }

    handleFinalSignup();
  };

  const handleFinalSignup = async () => {
    const ageMsg = ageGateMessage(ageRange, adultConfirmed);
    if (ageMsg) {
      setError(ageMsg);
      setStep(2);
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const personalityMap: Record<string, number> = {};
      traits.forEach((t) => {
        personalityMap[t] = 4;
      });

      const trimmedName = username.trim();
      const trimmedAi = aiName.trim() || 'Aria';

      setUser({ name: trimmedName });
      setFriend({
        personality: personalityMap,
        voiceId: '21m00Tcm4TlvDq8ikWAM',
      });
      setCompanionName(trimmedAi);
      setCompanionTraits(traits);
      setCurrentSceneId(themeId);
      completeOnboarding();

      await signup(email.trim(), password, {
        username: trimmedName,
        companionType,
        avatarId: null,
        aiName: trimmedAi,
        ageRange,
        language: 'English (US)',
        personality: personalityMap,
        voiceId: '21m00Tcm4TlvDq8ikWAM',
        themeId,
        planId: 'free',
        billingCycle: 'monthly',
      });

      setShowSuccess(true);
    } catch (e: any) {
      devError('Signup failed');
      if (e.code === 'auth/email-already-in-use') {
        setError('This email is already registered. Please sign in instead.');
      } else if (e.code === 'auth/weak-password') {
        setError('Password is too weak. Please use at least 6 characters.');
      } else if (e.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else {
        setError(
          (e.message || 'Could not create your account right now.')
            .replace('Firebase: Error (', '')
            .replace(').', '')
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    try {
      setError('');
      await signInWithGoogle();
      router.replace('/(drawer)/(tabs)');
    } catch (e: any) {
      devError('Google sign-up failed');
      setError(e?.message || 'Google sign-in is not available on this device right now.');
    }
  };

  if (showSuccess) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <StatusBar style="light" />
        <SanctuaryAuroraBackdrop />
        <View style={styles.successWrap}>
          <LuminousGlass radius={28} showTopLightPass contentStyle={styles.successCard}>
            <View style={styles.avatarCircle}>
              <ExpoImage
                source={HOME_IMAGES.companionAvatar}
                style={styles.avatarImg}
                contentFit="cover"
              />
            </View>
            <Text style={styles.kicker}>SANCTUARY READY</Text>
            <Text style={styles.heroTitle}>
              Welcome home, {username.trim() || 'friend'}
              <Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
            </Text>
            <Text style={styles.heroSub}>
              {aiName.trim() || 'Aria'} is waiting in your sanctuary — ready to listen at your pace.
            </Text>

            <Pressable
              onPress={() => router.replace('/(drawer)/(tabs)')}
              style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={SANCTUARY_TOKENS.ctaGradient}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.ctaGrad}
              >
                <Text style={styles.ctaText}>Enter Your Sanctuary</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </LinearGradient>
            </Pressable>
          </LuminousGlass>
        </View>
      </View>
    );
  }

  const progressPct = (step / 4) * 100;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />

      {/* Top Progress Bar */}
      <View style={[styles.topBar, isWide ? styles.maxWide : styles.maxMobile]}>
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <LuminousGlass radius={12} style={styles.backBtn} contentStyle={styles.centerFill}>
            <Ionicons name="chevron-back" size={20} color={SANCTUARY_TOKENS.textPrimary} />
          </LuminousGlass>
        </Pressable>

        <View style={styles.progressTrack}>
          <LinearGradient
            colors={SANCTUARY_TOKENS.ctaGradient}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.progressFill, { width: `${progressPct}%` }]}
          />
        </View>

        <Text style={styles.stepBadge}>{step}/4</Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex1}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 32 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
            {/* Brand Mark */}
            <View style={styles.brandRow}>
              <View style={styles.brandBadge}>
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

            {step === 1 && (
              <LuminousGlass radius={26} showTopLightPass contentStyle={styles.card}>
                <Text style={styles.kicker}>CREATE YOUR ACCOUNT</Text>
                <Text style={styles.heroTitle}>
                  Begin your sanctuary<Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
                </Text>
                <Text style={styles.heroSub}>
                  Set up your private space in a few calm steps.
                </Text>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Preferred Name</Text>
                  <TextInput
                    style={styles.input}
                    value={username}
                    onChangeText={setUsername}
                    placeholder="What should your companion call you?"
                    placeholderTextColor="rgba(166, 202, 226, 0.5)"
                    maxLength={40}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Email</Text>
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor="rgba(166, 202, 226, 0.5)"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Password</Text>
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="At least 6 characters"
                    placeholderTextColor="rgba(166, 202, 226, 0.5)"
                    secureTextEntry
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Confirm Password</Text>
                  <TextInput
                    style={styles.input}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Re-enter password"
                    placeholderTextColor="rgba(166, 202, 226, 0.5)"
                    secureTextEntry
                  />
                </View>

                {!!error && (
                  <Text accessibilityRole="alert" style={styles.errorText}>
                    {error}
                  </Text>
                )}

                <Pressable
                  onPress={handleNext}
                  style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={SANCTUARY_TOKENS.ctaGradient}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.ctaGrad}
                  >
                    <Text style={styles.ctaText}>Continue</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                  </LinearGradient>
                </Pressable>

                <Pressable
                  onPress={handleGoogle}
                  style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
                >
                  <Ionicons name="logo-google" size={17} color={SANCTUARY_TOKENS.textPrimary} />
                  <Text style={styles.secondaryBtnText}>Continue with Google</Text>
                </Pressable>

                <View style={styles.loginRow}>
                  <Text style={styles.loginPrompt}>Already have an account? </Text>
                  <Link href="/(auth)/login" asChild>
                    <Pressable hitSlop={8}>
                      <Text style={styles.loginLink}>Sign In</Text>
                    </Pressable>
                  </Link>
                </View>

                <View style={styles.legalRow}>
                  <Text style={styles.legalMuted}>By continuing you agree to our </Text>
                  <Pressable onPress={() => router.push('/legal/terms')}>
                    <Text style={styles.legalLink}>Terms</Text>
                  </Pressable>
                  <Text style={styles.legalMuted}> & </Text>
                  <Pressable onPress={() => router.push('/legal/privacy')}>
                    <Text style={styles.legalLink}>Privacy Policy</Text>
                  </Pressable>
                </View>
              </LuminousGlass>
            )}

            {step === 2 && (
              <LuminousGlass radius={26} showTopLightPass contentStyle={styles.card}>
                <Text style={[styles.kicker, { color: SANCTUARY_TOKENS.gold }]}>
                  ADULTS ONLY (18+)
                </Text>
                <Text style={styles.heroTitle}>
                  Confirm your age<Text style={{ color: SANCTUARY_TOKENS.gold }}>.</Text>
                </Text>

                <View style={styles.ageNotice} accessibilityRole="text">
                  <Text style={styles.ageNoticeTitle}>{ADULTS_ONLY_TITLE}</Text>
                  <Text style={styles.ageNoticeBody}>{ADULTS_ONLY_MESSAGE}</Text>
                </View>

                <View style={styles.optionList}>
                  {AGE_RANGES.map((opt) => {
                    const selected = ageRange === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        onPress={() => {
                          setAgeRange(opt.id);
                          if (error) setError(ageGateMessage(opt.id, adultConfirmed) ?? '');
                        }}
                        style={({ pressed }) => [
                          styles.optionCard,
                          selected && styles.optionCardSelected,
                          pressed && styles.pressed,
                        ]}
                      >
                        <View style={styles.flex1}>
                          <Text style={styles.optionTitle}>{opt.label}</Text>
                          <Text style={styles.optionSub}>{opt.sub}</Text>
                        </View>
                        {selected && (
                          <Ionicons
                            name="checkmark-circle"
                            size={22}
                            color={SANCTUARY_TOKENS.cyan}
                          />
                        )}
                      </Pressable>
                    );
                  })}
                </View>

                <AdultAgeCheckbox
                  tone="dark"
                  checked={adultConfirmed}
                  invalid={!!error && !adultConfirmed}
                  onChange={(checked) => {
                    setAdultConfirmed(checked);
                    if (error) setError(ageGateMessage(ageRange, checked) ?? '');
                  }}
                />

                {!!error && (
                  <Text
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                    style={styles.errorText}
                  >
                    {error}
                  </Text>
                )}

                <Pressable
                  onPress={handleNext}
                  style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={SANCTUARY_TOKENS.ctaGradient}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.ctaGrad}
                  >
                    <Text style={styles.ctaText}>Continue</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                  </LinearGradient>
                </Pressable>
              </LuminousGlass>
            )}

            {step === 3 && (
              <LuminousGlass radius={26} showTopLightPass contentStyle={styles.card}>
                <Text style={styles.kicker}>MEET YOUR COMPANION</Text>
                <Text style={styles.heroTitle}>
                  Shape their presence<Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
                </Text>
                <Text style={styles.heroSub}>
                  You can adjust name, tone, voice, and world anytime in settings.
                </Text>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Companion Name</Text>
                  <TextInput
                    style={styles.input}
                    value={aiName}
                    onChangeText={setAiName}
                    placeholder="e.g. Aria, Sage, Sol"
                    placeholderTextColor="rgba(166, 202, 226, 0.5)"
                    maxLength={32}
                  />
                </View>

                <Text style={styles.fieldLabel}>Identity</Text>
                <View style={styles.chipRow}>
                  {COMPANION_TYPES.map((ct) => {
                    const active = companionType === ct.id;
                    return (
                      <Pressable
                        key={ct.id}
                        onPress={() => setCompanionType(ct.id)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {ct.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>Starting Sanctuary World</Text>
                <View style={styles.worldRow}>
                  {WORLD_CHOICES.map((w) => {
                    const active = themeId === w.id;
                    return (
                      <Pressable
                        key={w.id}
                        onPress={() => setThemeId(w.id)}
                        style={[styles.worldCard, active && styles.worldCardActive]}
                      >
                        <ExpoImage
                          source={w.image}
                          style={StyleSheet.absoluteFill}
                          contentFit="cover"
                        />
                        <LinearGradient
                          colors={['rgba(6, 12, 27, 0.15)', 'rgba(6, 12, 27, 0.88)']}
                          style={StyleSheet.absoluteFill}
                        />
                        <Text style={styles.worldName}>{w.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>Personality Traits</Text>
                <View style={styles.chipRow}>
                  {TRAIT_CHOICES.map((trait) => {
                    const active = traits.includes(trait);
                    return (
                      <Pressable
                        key={trait}
                        onPress={() => toggleTrait(trait)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {trait}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {!!error && (
                  <Text accessibilityRole="alert" style={styles.errorText}>
                    {error}
                  </Text>
                )}

                <Pressable
                  onPress={handleNext}
                  style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={SANCTUARY_TOKENS.ctaGradient}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.ctaGrad}
                  >
                    <Text style={styles.ctaText}>Review & Finish</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                  </LinearGradient>
                </Pressable>
              </LuminousGlass>
            )}

            {step === 4 && (
              <LuminousGlass radius={26} showTopLightPass contentStyle={styles.card}>
                <Text style={[styles.kicker, { color: '#5EEAD4' }]}>READY TO ENTER</Text>
                <Text style={styles.heroTitle}>
                  Your sanctuary awaits<Text style={{ color: '#5EEAD4' }}>.</Text>
                </Text>
                <Text style={styles.heroSub}>
                  Everything is set. Your core sanctuary — daily check-ins, Worry Fire, breathing,
                  and 988 support — is free from day one.
                </Text>

                <View style={styles.summaryBox}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLbl}>Your Name</Text>
                    <Text style={styles.summaryVal}>{username.trim()}</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLbl}>Companion</Text>
                    <Text style={styles.summaryVal}>{aiName.trim() || 'Aria'}</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLbl}>Traits</Text>
                    <Text style={styles.summaryVal} numberOfLines={1}>
                      {traits.join(', ')}
                    </Text>
                  </View>
                </View>

                {!!error && (
                  <Text accessibilityRole="alert" style={styles.errorText}>
                    {error}
                  </Text>
                )}

                <Pressable
                  onPress={handleFinalSignup}
                  disabled={isSubmitting}
                  style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={SANCTUARY_TOKENS.ctaGradient}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.ctaGrad}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="sparkles" size={18} color="#FFFFFF" />
                        <Text style={styles.ctaText}>Create Account & Enter</Text>
                      </>
                    )}
                  </LinearGradient>
                </Pressable>
              </LuminousGlass>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  flex1: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingTop: 10,
    paddingBottom: 8,
    alignSelf: 'center',
    width: '100%',
  },
  backBtn: { width: 42, height: 42 },
  centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  progressTrack: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(92, 235, 255, 0.16)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 4 },
  stepBadge: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    color: SANCTUARY_TOKENS.cyanSoft,
    minWidth: 32,
    textAlign: 'right',
  },
  scrollContent: { paddingTop: 10 },
  container: { alignSelf: 'center', width: '100%', gap: 16 },
  maxWide: { maxWidth: 560, paddingHorizontal: 24 },
  maxMobile: { paddingHorizontal: 16 },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 2,
  },
  brandBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.55)',
  },
  brandArt: { width: '100%', height: '100%' },
  brandWordmark: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  card: { padding: 22, gap: 14 },
  kicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.6,
    color: SANCTUARY_TOKENS.cyan,
  },
  heroTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 28,
    lineHeight: 34,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  heroSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 20,
    color: SANCTUARY_TOKENS.textMuted,
  },
  fieldGroup: { gap: 6 },
  fieldLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  input: {
    height: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(8, 17, 38, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.34)',
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  errorText: {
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
  secondaryBtn: {
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(13, 27, 56, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.32)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  secondaryBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  loginPrompt: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
  },
  loginLink: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    color: SANCTUARY_TOKENS.cyanBright,
  },
  legalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  legalMuted: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
  },
  legalLink: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 12,
    color: SANCTUARY_TOKENS.cyanSoft,
    textDecorationLine: 'underline',
  },
  ageNotice: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(242, 208, 130, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(242, 208, 130, 0.4)',
    gap: 4,
  },
  ageNoticeTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    color: SANCTUARY_TOKENS.gold,
  },
  ageNoticeBody: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: '#E2E8F0',
  },
  optionList: { gap: 10 },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(8, 17, 38, 0.72)',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.22)',
  },
  optionCardSelected: {
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
    borderColor: SANCTUARY_TOKENS.cyan,
  },
  optionTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  optionSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(8, 17, 38, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.28)',
  },
  chipActive: {
    backgroundColor: 'rgba(92, 235, 255, 0.2)',
    borderColor: SANCTUARY_TOKENS.cyanBright,
  },
  chipText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
  },
  chipTextActive: { color: '#FFFFFF' },
  worldRow: { flexDirection: 'row', gap: 10 },
  worldCard: {
    flex: 1,
    height: 92,
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.28)',
  },
  worldCardActive: {
    borderColor: SANCTUARY_TOKENS.cyanBright,
    borderWidth: 2,
  },
  worldName: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    color: '#FFFFFF',
  },
  summaryBox: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(8, 17, 38, 0.76)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.28)',
    gap: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  summaryLbl: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
  },
  summaryVal: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
  },
  divider: { height: 1, backgroundColor: 'rgba(92, 235, 255, 0.14)' },
  successWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  successCard: { padding: 28, alignItems: 'center', gap: 12 },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: SANCTUARY_TOKENS.cyanBright,
    marginBottom: 4,
  },
  avatarImg: { width: '100%', height: '100%' },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
});
