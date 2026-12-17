import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Linking,
  useWindowDimensions,
} from 'react-native';
import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

const SECTIONS = [
  {
    title: '1. Basics',
    bullets: [
      { label: 'Age:', text: 'You must be at least 18 years old to use Soul Kindred.' },
      { label: 'Use:', text: 'Personal, non-commercial use only.' },
    ],
  },
  {
    title: '2. AI Companion Usage',
    bullets: [
      {
        label: 'Generated Content:',
        text: 'Conversations are generated on-the-fly. The AI is a fictional companion, not a person.',
      },
      {
        label: 'No Harassment:',
        text: 'Do not use the app to generate hate speech, abuse, or illegal content.',
      },
      {
        label: 'Reporting:',
        text: 'Please report any offensive or unsafe content using the in-app reporting tools.',
      },
    ],
  },
  {
    title: '3. Subscriptions',
    bullets: [
      {
        label: 'Billing:',
        text: 'Managed securely by Apple App Store or Google Play.',
      },
      {
        label: 'Cancellation:',
        text: 'Cancel anytime via your device subscription settings at least 24 hours before renewal.',
      },
    ],
  },
  {
    title: '4. Prohibited Content (EULA)',
    body: 'Zero tolerance for defamatory, discriminatory, or pornographic content. Abuse may result in account suspension or termination.',
  },
  {
    title: '5. Medical Disclaimer',
    body: 'Soul Kindred is NOT a medical device, clinical service, or licensed therapist. If you are in crisis, please contact emergency services or 988 immediately.',
  },
];

export default function TermsOfServiceScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="SANCTUARY GUIDELINES"
        title="Terms of Service"
        accentColor={SANCTUARY_TOKENS.gold}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          <LuminousGlass radius={24} showTopLightPass contentStyle={styles.introCard}>
            <Text style={styles.datePill}>LAST UPDATED · JANUARY 11, 2026</Text>
            <Text style={styles.introText}>
              Welcome to <Text style={styles.bold}>Soul Kindred</Text>. By using our app, you agree
              to these terms and community guidelines.
            </Text>
          </LuminousGlass>

          {SECTIONS.map((sec) => (
            <LuminousGlass key={sec.title} radius={22} contentStyle={styles.sectionCard}>
              <Text style={styles.h2}>{sec.title}</Text>
              {sec.body && <Text style={styles.p}>{sec.body}</Text>}
              {sec.bullets && (
                <View style={styles.bulletList}>
                  {sec.bullets.map((b) => (
                    <View key={b.label} style={styles.bulletRow}>
                      <View style={styles.bulletDot} />
                      <Text style={styles.bulletText}>
                        <Text style={styles.bold}>{b.label} </Text>
                        {b.text}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </LuminousGlass>
          ))}

          <LuminousGlass radius={22} contentStyle={styles.sectionCard}>
            <Text style={styles.h2}>6. Contact</Text>
            <Text style={styles.p}>Questions? Contact human support anytime at:</Text>
            <Pressable
              onPress={() => Linking.openURL('mailto:support@soulkindred.com')}
              style={({ pressed }) => [styles.emailPill, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name="mail-outline" size={16} color={SANCTUARY_TOKENS.gold} />
              <Text style={styles.emailText}>support@soulkindred.com</Text>
            </Pressable>
          </LuminousGlass>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  scrollContent: { paddingTop: 16 },
  container: { alignSelf: 'center', width: '100%', gap: 14 },
  maxWide: { maxWidth: 780, paddingHorizontal: 28 },
  maxMobile: { paddingHorizontal: 16 },
  introCard: { padding: 20, gap: 10 },
  datePill: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.4,
    color: SANCTUARY_TOKENS.gold,
  },
  introText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 23,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  sectionCard: { padding: 20, gap: 10 },
  h2: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 20,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  p: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 22,
    color: SANCTUARY_TOKENS.textMuted,
  },
  bulletList: { gap: 8 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: SANCTUARY_TOKENS.gold,
    marginTop: 8,
  },
  bulletText: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 22,
    color: '#D7E9F7',
  },
  bold: { fontWeight: '700', color: SANCTUARY_TOKENS.textPrimary },
  emailPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(242, 208, 130, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(242, 208, 130, 0.45)',
    marginTop: 4,
  },
  emailText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.gold,
  },
});
