import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Text,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import {
  ADULTS_ONLY_MESSAGE,
  ADULTS_ONLY_TITLE,
  ADULT_CONFIRM_ERROR,
  isUnder18AgeRange,
} from '@/constants/age';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

import StepLanguage from './steps/StepLanguage';
import StepGender from './steps/StepGender';
import StepAge from './steps/StepAge';
import StepPersonality from './steps/StepPersonality';
import StepVoice from './steps/StepVoice';
import StepAvatar from './steps/StepAvatar';
import StepScene from './steps/StepScene';
import StepPlan from './steps/StepPlan';

type WizardData = {
  language: string;
  gender: string;
  ageRange: string;
  personality: string[];
  personalityIntensity: number;
  voiceId: string;
  avatarId: string;
  glbUrl: string;
  sceneId: string;
  plan: 'free' | 'premium';
};

interface Props {
  onComplete: (data: WizardData) => Promise<void>;
}

const TOTAL_STEPS = 8;

export default function OnboardingWizard({ onComplete }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const [step, setStep] = useState(1);
  const [data, setData] = useState<WizardData>({
    language: 'en',
    gender: 'female',
    ageRange: '18-30',
    personality: ['empathetic', 'supportive', 'warm'],
    personalityIntensity: 0.7,
    voiceId: '21m00Tcm4TlvDq8ikWAM',
    avatarId: 'default',
    glbUrl: 'https://models.readyplayer.me/63de9263909794db567432f2.glb',
    sceneId: 'cabin',
    plan: 'free',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [ageError, setAgeError] = useState<string | null>(null);

  const updateData = (updates: Partial<WizardData>) => {
    setData((prev) => ({ ...prev, ...updates }));
  };

  const handleNext = async () => {
    if (step === 3 && isUnder18AgeRange(data.ageRange)) {
      Alert.alert(ADULTS_ONLY_TITLE, ADULTS_ONLY_MESSAGE);
      return;
    }

    if (step === 3 && !adultConfirmed) {
      setAgeError(ADULT_CONFIRM_ERROR);
      return;
    }

    if (step === 3) {
      setAgeError(null);
    }

    if (step === 4 && data.personality.length < 3) {
      Alert.alert('Choose 3 Traits', 'Please select at least 3 personality traits to continue.');
      return;
    }

    if (isUnder18AgeRange(data.ageRange)) {
      Alert.alert(ADULTS_ONLY_TITLE, ADULTS_ONLY_MESSAGE);
      return;
    }

    if (step === TOTAL_STEPS && !adultConfirmed) {
      setAgeError(ADULT_CONFIRM_ERROR);
      setStep(3);
      return;
    }

    if (step < TOTAL_STEPS) {
      setStep((p) => p + 1);
    } else {
      setIsSubmitting(true);
      try {
        await onComplete(data);
      } catch (e: any) {
        Alert.alert('Error', e.message || 'Failed to save.');
        setIsSubmitting(false);
      }
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep((p) => p - 1);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/Onboarding/welcome');
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return <StepLanguage selected={data.language} onSelect={(l) => updateData({ language: l })} />;
      case 2:
        return <StepGender selected={data.gender} onSelect={(g) => updateData({ gender: g })} />;
      case 3:
        return (
          <StepAge
            selected={data.ageRange}
            onSelect={(a) => updateData({ ageRange: a })}
            confirmedAdult={adultConfirmed}
            onConfirmAdult={(value) => {
              setAdultConfirmed(value);
              if (value) setAgeError(null);
            }}
            confirmError={ageError}
          />
        );
      case 4:
        return (
          <StepPersonality
            selected={data.personality}
            intensity={data.personalityIntensity}
            onSelect={(p) => updateData({ personality: p })}
            onIntensityChange={(i) => updateData({ personalityIntensity: i })}
          />
        );
      case 5:
        return <StepVoice selected={data.voiceId} onSelect={(v) => updateData({ voiceId: v })} />;
      case 6:
        return (
          <StepAvatar
            glbUrl={data.glbUrl}
            avatarId={data.avatarId}
            onUpdate={(u) => updateData(u)}
          />
        );
      case 7:
        return <StepScene selected={data.sceneId} onSelect={(s) => updateData({ sceneId: s })} />;
      case 8:
        return <StepPlan selected={data.plan} onSelect={(p) => updateData({ plan: p })} />;
      default:
        return null;
    }
  };

  const progress = step / TOTAL_STEPS;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />

      {/* Header */}
      <View style={[styles.header, isWide && styles.maxWide]}>
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Previous step"
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <LuminousGlass radius={12} style={styles.backBtn} contentStyle={styles.centerFill}>
            <Ionicons name="chevron-back" size={20} color={SANCTUARY_TOKENS.textPrimary} />
          </LuminousGlass>
        </Pressable>

        <View style={styles.progressContainer}>
          <LinearGradient
            colors={SANCTUARY_TOKENS.ctaGradient}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.progressBar, { width: `${progress * 100}%` }]}
          />
        </View>

        <Text style={styles.stepIndicator}>
          {step}/{TOTAL_STEPS}
        </Text>
      </View>

      {/* Content */}
      <View style={[styles.content, isWide && styles.maxWide]}>{renderStep()}</View>

      {/* Footer */}
      <View style={[styles.footer, isWide && styles.maxWide, { paddingBottom: Math.max(insets.bottom, 16) + 10 }]}>
        {step === 3 && ageError ? (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={styles.ageError}
          >
            {ageError}
          </Text>
        ) : null}

        <Pressable
          onPress={handleNext}
          disabled={isSubmitting}
          style={({ pressed }) => [styles.nextBtn, pressed && styles.pressed]}
        >
          <LinearGradient
            colors={SANCTUARY_TOKENS.ctaGradient}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.gradient}
          >
            {isSubmitting ? (
              <Text style={styles.btnText}>Creating Sanctuary...</Text>
            ) : (
              <View style={styles.btnInner}>
                <Text style={styles.btnText}>
                  {step === TOTAL_STEPS ? 'Finish & Enter Sanctuary' : 'Continue'}
                </Text>
                <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
              </View>
            )}
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  maxWide: { maxWidth: 760, width: '100%', alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    height: 60,
    gap: 14,
  },
  backBtn: { width: 42, height: 42 },
  centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  progressContainer: {
    flex: 1,
    height: 7,
    backgroundColor: 'rgba(92, 235, 255, 0.16)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: { height: '100%', borderRadius: 4 },
  stepIndicator: {
    fontFamily: SANCTUARY_FONTS.sans,
    color: SANCTUARY_TOKENS.cyanSoft,
    fontWeight: '800',
    fontSize: 13,
    minWidth: 34,
    textAlign: 'right',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  ageError: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    color: '#FDE68A',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 12,
  },
  nextBtn: {
    height: 54,
    borderRadius: 27,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
  },
  gradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
});
