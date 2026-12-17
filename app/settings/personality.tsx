import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Slider from '@react-native-community/slider';

import { useAppStore } from '@/state/store';
import { COMPANION_TRAITS } from '@/utils/constants';
import { HOME_SVG_ICONS } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

export default function PersonalitySettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const {
    companionTraits,
    setCompanionTraits,
    companionIntensity,
    setCompanionIntensity,
  } = useAppStore();

  const [selectedTraits, setSelectedTraits] = useState<string[]>(companionTraits || []);
  const [intensity, setIntensity] = useState<number>(companionIntensity ?? 50);

  const toggleTrait = (id: string) => {
    setSelectedTraits((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleSave = () => {
    setCompanionTraits(selectedTraits);
    setCompanionIntensity(Math.round(intensity));
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(drawer)/companion');
    }
  };

  const intensityLabel =
    intensity < 34 ? 'Subtle & gentle' : intensity < 68 ? 'Balanced & natural' : 'Expressive & vivid';

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="PERSONALITY & TONE"
        title="How they speak"
        rightSlot={
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{selectedTraits.length} active</Text>
          </View>
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          {/* Intensity Slider Card */}
          <LuminousGlass radius={24} showTopLightPass contentStyle={styles.sliderPad}>
            <View style={styles.sliderTopRow}>
              <View>
                <Text style={styles.kicker}>EXPRESSION WARMTH</Text>
                <Text style={styles.sliderTitle}>{intensityLabel}</Text>
              </View>
              <View style={styles.percentPill}>
                <Text style={styles.percentText}>{Math.round(intensity)}%</Text>
              </View>
            </View>
            <Text style={styles.sliderSub}>
              Adjust how strongly your chosen personality traits come through in conversation.
            </Text>

            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={100}
              value={intensity}
              onValueChange={setIntensity}
              minimumTrackTintColor={SANCTUARY_TOKENS.cyan}
              maximumTrackTintColor="rgba(166, 202, 226, 0.25)"
              thumbTintColor={SANCTUARY_TOKENS.cyanBright}
            />

            <View style={styles.sliderScaleRow}>
              <Text style={styles.scaleLabel}>Quiet</Text>
              <Text style={styles.scaleLabel}>Balanced</Text>
              <Text style={styles.scaleLabel}>Expressive</Text>
            </View>
          </LuminousGlass>

          {/* Traits Grid */}
          <View style={styles.traitsHeader}>
            <Text style={styles.kicker}>CORE TRAITS</Text>
            <Text style={styles.traitsHeading}>Choose the qualities that feel right</Text>
          </View>

          <View style={[styles.traitsGrid, isWide && styles.traitsGridWide]}>
            {COMPANION_TRAITS.map((trait) => {
              const isSelected = selectedTraits.includes(trait.id);
              return (
                <Pressable
                  key={trait.id}
                  onPress={() => toggleTrait(trait.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected }}
                  style={({ pressed }) => [
                    isWide ? styles.traitColWide : styles.traitColMobile,
                    pressed && styles.pressed,
                  ]}
                >
                  <LuminousGlass
                    radius={18}
                    strongBorder={isSelected}
                    style={[styles.traitCard, isSelected && styles.traitCardSelected]}
                    contentStyle={styles.traitCardContent}
                  >
                    <View style={styles.traitInfo}>
                      <Text style={styles.traitName}>{trait.name}</Text>
                      <Text style={styles.traitDesc}>{trait.description}</Text>
                    </View>

                    <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                      {isSelected && <Ionicons name="checkmark" size={16} color="#070E20" />}
                    </View>
                  </LuminousGlass>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Floating Save Footer */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.footerInner}>
          <Pressable
            onPress={handleSave}
            accessibilityRole="button"
            accessibilityLabel="Save Personality Configuration"
            style={({ pressed }) => [styles.saveBtnWrap, pressed && styles.pressed]}
          >
            <LinearGradient
              colors={SANCTUARY_TOKENS.ctaGradient}
              locations={[0.06, 0.48, 0.94]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.saveBtn}
            >
              <Text style={styles.saveBtnText}>Save Personality</Text>
              <ExpoImage
                source={HOME_SVG_ICONS.arrowWhite.source}
                style={{ width: 20, height: 20 }}
                contentFit="contain"
              />
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.36)',
  },
  countText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  scrollContent: {
    paddingTop: 22,
  },
  container: {
    gap: 16,
  },
  maxWide: {
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  maxMobile: {
    width: '100%',
    paddingHorizontal: 16,
  },
  sliderPad: {
    padding: 20,
  },
  sliderTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  kicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1.5,
    color: SANCTUARY_TOKENS.cyan,
  },
  sliderTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 2,
  },
  percentPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(56, 189, 248, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.5)',
  },
  percentText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: SANCTUARY_TOKENS.cyanBright,
  },
  sliderSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 6,
  },
  slider: {
    width: '100%',
    height: 40,
    marginTop: 10,
  },
  sliderScaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scaleLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    fontWeight: '700',
    color: SANCTUARY_TOKENS.textMuted,
  },
  traitsHeader: {
    marginTop: 6,
  },
  traitsHeading: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 2,
  },
  traitsGrid: {
    gap: 12,
  },
  traitsGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  traitColWide: {
    width: '49%',
  },
  traitColMobile: {
    width: '100%',
  },
  traitCard: {
    width: '100%',
  },
  traitCardSelected: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
  },
  traitCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  traitInfo: {
    flex: 1,
  },
  traitName: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  traitDesc: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 3,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: SANCTUARY_TOKENS.cyanBright,
    borderColor: SANCTUARY_TOKENS.cyanBright,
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
    maxWidth: 720,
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
