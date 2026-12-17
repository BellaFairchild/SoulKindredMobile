import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated as RNAnimated,
  Easing,
  Pressable,
  Platform,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { useAppStore } from '@/state/store';
import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const fadeAnim = useRef(new RNAnimated.Value(0)).current;
  const scaleAnim = useRef(new RNAnimated.Value(0.86)).current;
  const ringScale = useRef(new RNAnimated.Value(1)).current;
  const ringOpacity = useRef(new RNAnimated.Value(0.65)).current;

  useEffect(() => {
    RNAnimated.parallel([
      RNAnimated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      RNAnimated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    const pulse = RNAnimated.loop(
      RNAnimated.parallel([
        RNAnimated.timing(ringScale, {
          toValue: 2.2,
          duration: 3200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        RNAnimated.timing(ringOpacity, {
          toValue: 0,
          duration: 3200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();

    return () => pulse.stop();
  }, [fadeAnim, scaleAnim, ringScale, ringOpacity]);

  const handleEnter = () => {
    useAppStore.getState().completeOnboarding();
    router.replace('/(drawer)/(tabs)');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />

      <View style={styles.content}>
        <View style={styles.orbContainer}>
          <RNAnimated.View
            style={[
              styles.ring,
              {
                transform: [{ scale: ringScale }],
                opacity: ringOpacity,
              },
            ]}
          />
          <RNAnimated.View
            style={[
              styles.orbWrap,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <LinearGradient
              colors={['#1B3E78', '#142D5B', '#0D1B3D']}
              style={styles.orbInner}
            >
              <ExpoImage
                source={HOME_IMAGES.brandMark}
                style={styles.brandArt}
                contentFit="cover"
              />
            </LinearGradient>
          </RNAnimated.View>
        </View>

        <RNAnimated.View style={[styles.textBlock, { opacity: fadeAnim }]}>
          <Text style={styles.kicker}>YOUR QUIET SANCTUARY</Text>
          <Text style={styles.title}>
            SoulKindred<Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
          </Text>
          <Text style={styles.subtitle}>
            A calm space to breathe, reflect, and feel gently heard whenever you need a moment.
          </Text>
        </RNAnimated.View>
      </View>

      <RNAnimated.View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, 24) + 16,
            opacity: fadeAnim,
          },
        ]}
      >
        <Pressable
          onPress={handleEnter}
          style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
        >
          <LinearGradient
            colors={SANCTUARY_TOKENS.ctaGradient}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.ctaGrad}
          >
            <Text style={styles.ctaText}>Enter Sanctuary</Text>
            <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
          </LinearGradient>
        </Pressable>

        <Pressable
          onPress={() => router.push('/Onboarding/companion-setup')}
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <LuminousGlass radius={24} contentStyle={styles.secondaryBtn}>
            <Text style={styles.secondaryText}>Personalize Companion First</Text>
          </LuminousGlass>
        </Pressable>
      </RNAnimated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingBottom: 100,
  },
  orbContainer: {
    width: 140,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 34,
  },
  ring: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 2,
    borderColor: SANCTUARY_TOKENS.cyan,
  },
  orbWrap: {
    width: 112,
    height: 112,
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(103, 243, 255, 0.72)',
    ...Platform.select({
      web: { boxShadow: '0px 0px 42px 0px rgba(56, 215, 255, 0.5)' } as any,
      ios: {
        shadowColor: '#38D7FF',
        shadowOpacity: 0.55,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 0 },
      },
    }),
  },
  orbInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandArt: {
    width: 86,
    height: 86,
  },
  textBlock: {
    alignItems: 'center',
    maxWidth: 420,
    gap: 10,
  },
  kicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 2,
    color: SANCTUARY_TOKENS.cyan,
  },
  title: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 40,
    color: SANCTUARY_TOKENS.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 23,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    gap: 12,
  },
  ctaWrap: {
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
  },
  ctaGrad: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  ctaText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: '#FFFFFF',
  },
  secondaryBtn: {
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
});
