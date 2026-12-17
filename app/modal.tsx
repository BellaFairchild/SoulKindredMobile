import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

export default function ModalScreen() {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />

      <View style={styles.wrap}>
        <LuminousGlass radius={26} showTopLightPass contentStyle={styles.card}>
          <Text style={styles.kicker}>SANCTUARY NOTICE</Text>
          <Text style={styles.title}>
            SoulKindred<Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
          </Text>
          <Text style={styles.body}>
            Take a quiet breath whenever you need one. Your sanctuary is always waiting.
          </Text>
          <Link href="/(drawer)/(tabs)" dismissTo asChild>
            <Pressable style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}>
              <LinearGradient
                colors={SANCTUARY_TOKENS.ctaGradient}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.ctaGrad}
              >
                <Text style={styles.ctaText}>Return Home</Text>
              </LinearGradient>
            </Pressable>
          </Link>
        </LuminousGlass>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  wrap: { maxWidth: 440, width: '100%', alignSelf: 'center' },
  card: { padding: 26, alignItems: 'center', gap: 12 },
  kicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.6,
    color: SANCTUARY_TOKENS.cyan,
  },
  title: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 28,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  body: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
    marginBottom: 6,
  },
  ctaWrap: {
    width: '100%',
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
  },
  ctaGrad: { height: 50, alignItems: 'center', justifyContent: 'center' },
  ctaText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: '#FFFFFF',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
