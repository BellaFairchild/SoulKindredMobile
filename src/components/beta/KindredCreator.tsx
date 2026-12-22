import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';

import { api } from '../../../convex/_generated/api';
import {
  APPEARANCE_PRESETS,
  CREATOR_PERSONALITIES,
  DEFAULT_APPEARANCE_ID,
  DEFAULT_COMPANION_NAME,
  DEFAULT_PERSONALITY_ID,
  DEFAULT_VOICE_ID,
  getAppearancePreset,
  getVoiceProfile,
  isValidAppearancePreset,
  isValidPersonality,
  isValidVoiceProfile,
  MAX_COMPANION_NAME_CHARS,
  VOICE_PROFILES,
} from '../../../convex/lib/companionCatalog';
import {
  clearLocalCreatorDraft,
  loadLocalCreatorDraft,
  saveLocalCreatorDraft,
} from '@/lib/creatorDraft';
import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import { SANCTUARY_FONTS } from '@/components/home/LuminousSurface';
import {
  SoulScreen,
  GlassCard,
  BodyText,
  FieldLabel,
  GradientButton,
  GlassButton,
  SOUL_COLORS,
  SOUL_GRADIENTS,
  SOUL_INPUT_STYLE,
} from '@/components/home/SoulUI';

type Props = {
  userId: string;
  initialUserName?: string;
  onFinished: () => void;
};

const STEP_TITLES = [
  'Choose Appearance',
  'Choose Voice',
  'Choose Personality',
  'Name & Meet',
] as const;

const STEP_LABELS = ['1. Appearance', '2. Voice', '3. Personality', '4. Meet'] as const;

export function KindredCreator({ userId, initialUserName = '', onFinished }: Props) {
  const serverDraft = useQuery(api.companions.getDraft);
  const saveDraft = useMutation(api.companions.saveDraft);
  const completeCreator = useMutation(api.companions.completeCreator);

  const [step, setStep] = useState<number>(1);
  const [appearancePresetId, setAppearancePresetId] = useState<string>(DEFAULT_APPEARANCE_ID);
  const [voiceProfileId, setVoiceProfileId] = useState<string>(DEFAULT_VOICE_ID);
  const [personaPreset, setPersonaPreset] = useState<string>(DEFAULT_PERSONALITY_ID);
  const [name, setName] = useState<string>(DEFAULT_COMPANION_NAME);
  const [userName, setUserName] = useState<string>(initialUserName);
  // Explicit opt-in: user chooses Yes or Skip on Step 4 (never silently enabled).
  const [memoryConsent, setMemoryConsent] = useState<boolean | null>(null);
  const [previewVoiceId, setPreviewVoiceId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (hydratedRef.current || serverDraft === undefined) return;
    let cancelled = false;
    void (async () => {
      const local = await loadLocalCreatorDraft(userId);
      if (cancelled) return;
      const source = serverDraft ?? local;
      if (source) {
        if (source.step >= 1 && source.step <= 4) setStep(source.step);
        if (isValidAppearancePreset(source.appearancePresetId)) {
          setAppearancePresetId(source.appearancePresetId);
        }
        if (isValidVoiceProfile(source.voiceProfileId)) {
          setVoiceProfileId(source.voiceProfileId);
        }
        if (isValidPersonality(source.personaPreset)) {
          setPersonaPreset(source.personaPreset);
        }
        if (source.name) setName(source.name);
        if (source.userName) setUserName(source.userName);
        if (typeof source.memoryConsent === 'boolean') {
          setMemoryConsent(source.memoryConsent);
        }
      }
      hydratedRef.current = true;
    })();
    return () => {
      cancelled = true;
    };
  }, [serverDraft, userId]);

  function persistDraft(nextStep: number, nextMemory: boolean | null = memoryConsent) {
    const localPayload = {
      step: nextStep,
      appearancePresetId,
      voiceProfileId,
      personaPreset,
      name,
      userName,
      memoryConsent: nextMemory,
    };
    void saveLocalCreatorDraft(userId, localPayload);
    void saveDraft({
      step: nextStep,
      appearancePresetId,
      voiceProfileId,
      personaPreset,
      name,
      userName,
      ...(nextMemory !== null ? { memoryConsent: nextMemory } : {}),
    }).catch(() => undefined);
  }

  function goToStep(nextStep: number) {
    setError('');
    setStep(nextStep);
    persistDraft(nextStep);
  }

  async function handleFinish() {
    if (busy) return;
    const cleanUserName = userName.trim();
    const cleanCompanionName = name.trim();
    if (!cleanUserName) {
      setError('Enter your first name to continue.');
      return;
    }
    if (!cleanCompanionName) {
      setError('Give your Kindred a name to continue.');
      return;
    }
    if (memoryConsent === null) {
      setError('Choose whether to enable memory or skip it for now.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await completeCreator({
        userName: cleanUserName,
        name: cleanCompanionName,
        appearancePresetId,
        voiceProfileId,
        personaPreset,
        memoryConsent,
      });
      await clearLocalCreatorDraft(userId);
      onFinished();
    } catch (e) {
      setError(
        e instanceof ConvexError && typeof e.data === 'string'
          ? e.data
          : 'Couldn’t save your Kindred. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  const selectedAppearance = getAppearancePreset(appearancePresetId);
  const selectedVoice = getVoiceProfile(voiceProfileId);
  const previewVoice = previewVoiceId ? getVoiceProfile(previewVoiceId) : null;

  return (
    <SoulScreen
      title={STEP_TITLES[step - 1]}
      eyebrow="YOUR FIRST KINDRED"
      hideAppHeader
      showBack={step > 1}
      onBack={() => goToStep(step - 1)}
    >
      {/* Figma 4-segment onboarding progress indicator */}
      <View style={styles.stepperRow}>
        {STEP_LABELS.map((label, idx) => {
          const stepNum = idx + 1;
          const active = stepNum === step;
          const completed = stepNum < step;
          return (
            <View key={label} style={styles.stepCol}>
              <View style={styles.stepBarTrack}>
                {(active || completed) && (
                  <LinearGradient
                    colors={SOUL_GRADIENTS.primary}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={StyleSheet.absoluteFill}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  active && { color: SOUL_COLORS.cyan, fontWeight: '700' },
                ]}
                numberOfLines={2}
              >
                {label}
              </Text>
            </View>
          );
        })}
      </View>

      {step === 1 && (
        <>
          {/* Preview portrait card matching Figma #8 */}
          <View style={styles.previewFrame}>
            <ExpoImage
              source={HOME_IMAGES.companionAvatar}
              style={styles.previewPortrait}
              contentFit="cover"
            />
            <View style={styles.previewTag}>
              <View
                style={[styles.previewDot, { backgroundColor: selectedAppearance.accentColor }]}
              />
              <Text style={styles.previewTagText}>{selectedAppearance.label}</Text>
            </View>
          </View>

          <GlassCard>
            <BodyText>
              Choose a look that feels right. You can switch anytime without losing chat history.
            </BodyText>

            <View style={styles.optionStack}>
              {APPEARANCE_PRESETS.map((preset) => {
                const selected = appearancePresetId === preset.id;
                return (
                  <Pressable
                    key={preset.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => setAppearancePresetId(preset.id)}
                    style={({ pressed }) => [
                      styles.optionCard,
                      selected && styles.optionCardSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.swatch,
                        { backgroundColor: preset.badgeBg, borderColor: preset.accentColor },
                      ]}
                    >
                      <View style={[styles.swatchDot, { backgroundColor: preset.accentColor }]} />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.optionTitle}>{preset.label}</Text>
                      <Text style={styles.optionSub}>{preset.subtitle}</Text>
                    </View>
                    {selected && (
                      <Ionicons name="checkmark-circle" size={22} color={SOUL_COLORS.cyan} />
                    )}
                  </Pressable>
                );
              })}
            </View>

            <GradientButton
              full
              label="Continue"
              trailingIcon="arrow-forward"
              disabled={busy}
              onPress={() => goToStep(2)}
            />
          </GlassCard>
        </>
      )}

      {step === 2 && (
        <GlassCard>
          <BodyText>
            Choose a voice style for your Kindred. Live voice speaking turns on in a later update—no
            microphone is used here.
          </BodyText>

          <View style={styles.optionStack}>
            {VOICE_PROFILES.map((voice) => {
              const selected = voiceProfileId === voice.id;
              return (
                <View
                  key={voice.id}
                  style={[styles.voiceCard, selected && styles.optionCardSelected]}
                >
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => setVoiceProfileId(voice.id)}
                    style={styles.voiceSelectRow}
                  >
                    <View style={styles.flex1}>
                      <Text style={styles.optionTitle}>{voice.label}</Text>
                      <Text style={styles.optionSub}>{voice.tone}</Text>
                    </View>
                    {selected && (
                      <Ionicons name="checkmark-circle" size={22} color={SOUL_COLORS.cyan} />
                    )}
                  </Pressable>
                  <GlassButton
                    icon="play-outline"
                    label={previewVoiceId === voice.id ? 'Showing sample' : 'Preview sample'}
                    accessibilityLabel={`Preview ${voice.label} voice style`}
                    onPress={() => {
                      setVoiceProfileId(voice.id);
                      setPreviewVoiceId(voice.id);
                    }}
                  />
                </View>
              );
            })}
          </View>

          {previewVoice && (
            <View accessibilityLiveRegion="polite" style={styles.sampleCard}>
              <Text style={styles.optionTitle}>{previewVoice.label} sample</Text>
              <BodyText muted={false}>{previewVoice.sampleLine}</BodyText>
            </View>
          )}

          <GradientButton
            full
            label="Continue"
            trailingIcon="arrow-forward"
            disabled={busy}
            onPress={() => goToStep(3)}
          />
        </GlassCard>
      )}

      {step === 3 && (
        <GlassCard>
          <BodyText>
            Pick how your Kindred shows up in conversation. Personality shapes tone only and never
            overrides safety or privacy.
          </BodyText>

          <View style={styles.optionStack}>
            {CREATOR_PERSONALITIES.map((item) => {
              const selected = personaPreset === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => setPersonaPreset(item.id)}
                  style={({ pressed }) => [
                    styles.optionCard,
                    selected && styles.optionCardSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.flex1}>
                    <Text style={styles.optionTitle}>{item.label}</Text>
                    <Text style={styles.optionSub}>{item.description}</Text>
                  </View>
                  {selected && (
                    <Ionicons name="checkmark-circle" size={22} color={SOUL_COLORS.cyan} />
                  )}
                </Pressable>
              );
            })}
          </View>

          <GradientButton
            full
            label="Continue"
            trailingIcon="arrow-forward"
            disabled={busy}
            onPress={() => goToStep(4)}
          />
        </GlassCard>
      )}

      {step === 4 && (
        <GlassCard>
          <View style={styles.sampleCard}>
            <Text style={styles.optionTitle}>
              Preview: {name.trim() || DEFAULT_COMPANION_NAME}
            </Text>
            <BodyText>
              Look: {selectedAppearance.label} · Voice: {selectedVoice.label} · Personality:{' '}
              {personaPreset}
            </BodyText>
          </View>

          <View style={styles.fieldGroup}>
            <FieldLabel>Your first name</FieldLabel>
            <TextInput
              accessibilityLabel="Your first name"
              value={userName}
              onChangeText={setUserName}
              maxLength={MAX_COMPANION_NAME_CHARS}
              editable={!busy}
              placeholder="What should your Kindred call you?"
              placeholderTextColor="rgba(159, 178, 204, 0.55)"
              style={SOUL_INPUT_STYLE}
            />
          </View>

          <View style={styles.fieldGroup}>
            <FieldLabel>Your Kindred’s name</FieldLabel>
            <TextInput
              accessibilityLabel="Your Kindred’s name"
              value={name}
              onChangeText={setName}
              maxLength={MAX_COMPANION_NAME_CHARS}
              editable={!busy}
              placeholder="Aria"
              placeholderTextColor="rgba(159, 178, 204, 0.55)"
              style={SOUL_INPUT_STYLE}
            />
          </View>

          <View style={styles.fieldGroup}>
            <FieldLabel>Memory preference (optional)</FieldLabel>
            <BodyText>
              Memory is never enabled without your choice. Private journals stay excluded by
              default, and you can erase memories anytime.
            </BodyText>
            <View style={styles.optionStack}>
              <GlassButton
                full
                label="Remember helpful details"
                selected={memoryConsent === true}
                disabled={busy}
                onPress={() => {
                  setMemoryConsent(true);
                  persistDraft(4, true);
                }}
              />
              <GlassButton
                full
                label="Skip for now (off)"
                selected={memoryConsent === false}
                disabled={busy}
                onPress={() => {
                  setMemoryConsent(false);
                  persistDraft(4, false);
                }}
              />
            </View>
          </View>

          <View style={styles.sampleCard}>
            <BodyText>
              AI companion notice: Your Kindred is an AI companion—not a human, therapist, or crisis
              service.
            </BodyText>
          </View>

          {!!error && <BodyText alert>{error}</BodyText>}

          <GradientButton
            full
            label={busy ? 'Saving…' : 'Meet my Kindred'}
            trailingIcon="arrow-forward"
            disabled={busy || !userName.trim() || !name.trim() || memoryConsent === null}
            onPress={() => void handleFinish()}
          />
        </GlassCard>
      )}
    </SoulScreen>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  stepperRow: {
    flexDirection: 'row',
    gap: 8,
  },
  stepCol: {
    flex: 1,
    gap: 6,
  },
  stepBarTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(159, 178, 204, 0.22)',
    overflow: 'hidden',
  },
  stepLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SOUL_COLORS.muted,
  },
  previewFrame: {
    height: 220,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.45)',
    backgroundColor: 'rgba(16, 35, 70, 0.8)',
  },
  previewPortrait: {
    width: '100%',
    height: '100%',
  },
  previewTag: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(10, 20, 44, 0.84)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.45)',
  },
  previewDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  previewTagText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SOUL_COLORS.moonlight,
  },
  optionStack: {
    gap: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.28)',
    backgroundColor: 'rgba(8, 17, 38, 0.72)',
    padding: 14,
  },
  optionCardSelected: {
    borderWidth: 1.5,
    borderColor: SOUL_COLORS.cyan,
    backgroundColor: 'rgba(92, 235, 255, 0.12)',
  },
  voiceCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.28)',
    backgroundColor: 'rgba(8, 17, 38, 0.72)',
    padding: 14,
    gap: 10,
  },
  voiceSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  swatch: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  optionTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 16,
    color: SOUL_COLORS.moonlight,
  },
  optionSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SOUL_COLORS.muted,
    marginTop: 2,
  },
  sampleCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.3)',
    backgroundColor: 'rgba(13, 27, 56, 0.72)',
    padding: 14,
    gap: 4,
  },
  fieldGroup: {
    gap: 8,
  },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
});
