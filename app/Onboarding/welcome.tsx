import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

import { useAppStore } from '@/state/store';
import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import { SANCTUARY_FONTS } from '@/components/home/LuminousSurface';
import {
  SoulScreen,
  DisplayTitle,
  GradientButton,
  GlassButton,
  SOUL_COLORS,
} from '@/components/home/SoulUI';

export default function WelcomeScreen() {
  const router = useRouter();

  const handleEnter = () => {
    useAppStore.getState().completeOnboarding();
    router.replace('/(drawer)/(tabs)');
  };

  return (
    <SoulScreen
      title="Welcome"
      eyebrow="YOUR FIRST KINDRED"
      hideAppHeader
      showBack={false}
      contentStyle={styles.screenContent}
    >
      {/* Figma #2 Welcome scenic night-mountain hero card */}
      <View style={styles.heroCard}>
        <ExpoImage
          source={HOME_IMAGES.worldReflectionLake}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <LinearGradient
          colors={['rgba(8, 16, 36, 0.72)', 'rgba(10, 20, 44, 0.82)', 'rgba(7, 14, 32, 0.94)']}
          locations={[0, 0.5, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.heroBody}>
          <View style={styles.logoShell}>
            <ExpoImage
              source={HOME_IMAGES.brandMark}
              style={styles.logo}
              contentFit="contain"
            />
          </View>

          <DisplayTitle size={38} accentDot style={styles.centered}>
            SoulKindred
          </DisplayTitle>

          <Text style={styles.tagline}>Calm. Caring. Connections.</Text>

          <Text style={styles.copy}>
            Create your Kindred, build a sanctuary, and make a little time for meaningful moments.
          </Text>

          <View style={styles.ctaRow}>
            <GradientButton
              label="Get started"
              trailingIcon="arrow-forward"
              onPress={handleEnter}
            />
            <GlassButton
              label="Personalize first"
              onPress={() => router.push('/Onboarding/companion-setup')}
            />
          </View>
        </View>
      </View>
    </SoulScreen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.45)',
    minHeight: 460,
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#38D7FF',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.35,
        shadowRadius: 24,
      },
      android: { elevation: 10 },
      web: { boxShadow: '0px 0px 32px 0px rgba(56, 215, 255, 0.3)' } as any,
    }),
  },
  heroBody: {
    paddingHorizontal: 24,
    paddingVertical: 36,
    alignItems: 'center',
    gap: 14,
  },
  logoShell: {
    width: 96,
    height: 96,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  logo: {
    width: 88,
    height: 88,
  },
  centered: {
    textAlign: 'center',
  },
  tagline: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '600',
    fontSize: 17,
    color: '#A5F3FC',
    textAlign: 'center',
  },
  copy: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 23,
    color: SOUL_COLORS.moonlight,
    textAlign: 'center',
    maxWidth: 320,
    marginBottom: 8,
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
});
