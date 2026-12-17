import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Link, Stack } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { StatusBar } from 'expo-status-bar';

import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not Found', headerShown: false }} />
      <View style={styles.container}>
        <StatusBar style="light" />
        <SanctuaryAuroraBackdrop />

        <View style={styles.wrap}>
          <LuminousGlass radius={28} showTopLightPass contentStyle={styles.card}>
            <View style={styles.badge}>
              <ExpoImage
                source={HOME_IMAGES.brandMark}
                style={styles.brandArt}
                contentFit="cover"
              />
            </View>
            <Text style={styles.kicker}>404 · QUIET PATH</Text>
            <Text style={styles.title}>
              Lost among the stars<Text style={{ color: SANCTUARY_TOKENS.cyan }}>?</Text>
            </Text>
            <Text style={styles.subtitle}>
              We could not find that corner of the sanctuary. Let us bring you gently back home.
            </Text>

            <Link href="/(drawer)/(tabs)" asChild>
              <Pressable style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}>
                <LinearGradient
                  colors={SANCTUARY_TOKENS.ctaGradient}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.ctaGrad}
                >
                  <Text style={styles.ctaText}>Return to Sanctuary</Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </LinearGradient>
              </Pressable>
            </Link>
          </LuminousGlass>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  wrap: {
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },
  badge: {
    width: 68,
    height: 68,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(103, 243, 255, 0.58)',
    backgroundColor: 'rgba(16, 35, 70, 0.9)',
    marginBottom: 4,
  },
  brandArt: { width: '100%', height: '100%' },
  kicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.8,
    color: SANCTUARY_TOKENS.cyan,
  },
  title: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 28,
    color: SANCTUARY_TOKENS.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 22,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
    marginBottom: 8,
  },
  ctaWrap: {
    width: '100%',
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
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
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
