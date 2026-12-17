import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useAppStore } from '@/state/store';
import { HOME_IMAGES, HOME_SVG_ICONS } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

const AGE_OPTIONS = ['Young Adult', 'Adult', 'Middle Aged', 'Wise Elder', 'Timeless'] as const;
const GENDER_OPTIONS = ['Female', 'Male', 'Non-binary', 'Fluid'] as const;

export default function IdentitySettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const {
    companionName,
    setCompanionName,
    companionAge,
    setCompanionAge,
    companionGender,
    setCompanionGender,
  } = useAppStore();

  const initialName =
    companionName && companionName !== 'Soul Kindred' ? companionName : 'Aria';

  const [name, setName] = useState(initialName);
  const [age, setAge] = useState(companionAge || 'Timeless');
  const [gender, setGender] = useState(companionGender || 'Non-binary');

  const handleSave = () => {
    const trimmed = name.trim();
    setCompanionName(trimmed.length > 0 ? trimmed : 'Aria');
    setCompanionAge(age);
    setCompanionGender(gender);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(drawer)/companion');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader kicker="COMPANION IDENTITY" title="Who they are" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex1}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 100 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
            {/* Live Preview Strip */}
            <LuminousGlass radius={24} showTopLightPass contentStyle={styles.previewRow}>
              <View style={styles.avatarRing}>
                <ExpoImage
                  source={HOME_IMAGES.companionAvatar}
                  style={styles.avatarImg}
                  contentFit="cover"
                />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.previewKicker}>LIVE PREVIEW</Text>
                <Text style={styles.previewName}>
                  {name.trim() || 'Aria'}
                  <Text style={styles.cyanAccent}>.</Text>
                </Text>
                <Text style={styles.previewMeta}>
                  {age} · {gender}
                </Text>
              </View>
            </LuminousGlass>

            {/* Name Input Card */}
            <LuminousGlass radius={24} contentStyle={styles.cardPad}>
              <Text style={styles.sectionKicker}>COMPANION NAME</Text>
              <Text style={styles.sectionSub}>What would you like to call your companion?</Text>
              <View style={styles.inputBox}>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Aria, Sage, Sol"
                  placeholderTextColor="rgba(166, 202, 226, 0.5)"
                  maxLength={40}
                />
              </View>
            </LuminousGlass>

            {/* Age Selection Card */}
            <LuminousGlass radius={24} contentStyle={styles.cardPad}>
              <Text style={styles.sectionKicker}>PRESENCE & AGE FEEL</Text>
              <Text style={styles.sectionSub}>Choose the life-stage warmth that feels most grounding.</Text>
              <View style={styles.chipContainer}>
                {AGE_OPTIONS.map((opt) => {
                  const selected = age === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setAge(opt)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      style={[styles.chip, selected && styles.chipSelected]}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </LuminousGlass>

            {/* Gender Selection Card */}
            <LuminousGlass radius={24} contentStyle={styles.cardPad}>
              <Text style={styles.sectionKicker}>GENDER IDENTITY</Text>
              <Text style={styles.sectionSub}>Guides pronouns and subtle conversational voice.</Text>
              <View style={styles.chipContainer}>
                {GENDER_OPTIONS.map((opt) => {
                  const selected = gender === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setGender(opt)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      style={[styles.chip, selected && styles.chipSelected]}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </LuminousGlass>
          </View>
        </ScrollView>

        {/* Floating Save Footer */}
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          <View style={styles.footerInner}>
            <Pressable
              onPress={handleSave}
              accessibilityRole="button"
              accessibilityLabel="Save Identity"
              style={({ pressed }) => [styles.saveBtnWrap, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={SANCTUARY_TOKENS.ctaGradient}
                locations={[0.06, 0.48, 0.94]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.saveBtn}
              >
                <Text style={styles.saveBtnText}>Save Identity</Text>
                <ExpoImage
                  source={HOME_SVG_ICONS.arrowWhite.source}
                  style={{ width: 20, height: 20 }}
                  contentFit="contain"
                />
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 22,
  },
  container: {
    gap: 16,
  },
  maxWide: {
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  maxMobile: {
    width: '100%',
    paddingHorizontal: 16,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 18,
  },
  avatarRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: 'rgba(103, 243, 255, 0.7)',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  previewKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.6,
    color: SANCTUARY_TOKENS.cyan,
  },
  previewName: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 28,
    lineHeight: 34,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  cyanAccent: {
    color: SANCTUARY_TOKENS.cyan,
  },
  previewMeta: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  cardPad: {
    padding: 20,
  },
  sectionKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1.5,
    color: SANCTUARY_TOKENS.cyan,
  },
  sectionSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 4,
    marginBottom: 14,
  },
  inputBox: {
    borderRadius: 14,
    backgroundColor: 'rgba(6, 13, 30, 0.74)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.28)',
    paddingHorizontal: 16,
    minHeight: 52,
    justifyContent: 'center',
  },
  input: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 17,
    fontWeight: '600',
    color: SANCTUARY_TOKENS.textPrimary,
    paddingVertical: 12,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
    backgroundColor: 'rgba(10, 22, 48, 0.68)',
  },
  chipSelected: {
    borderColor: SANCTUARY_TOKENS.cyanBright,
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
  },
  chipText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textMuted,
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: 'rgba(7, 14, 32, 0.88)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(92, 235, 255, 0.18)',
  },
  footerInner: {
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  saveBtnWrap: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
    overflow: 'hidden',
  },
  saveBtn: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  saveBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
