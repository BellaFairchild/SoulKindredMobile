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
    title: '1. What We Collect (and Why)',
    body: 'We only collect what is necessary to bring your companion to life:',
    bullets: [
      {
        label: 'Account Info:',
        text: 'Name, email, and sign-in details (via Clerk).',
      },
      {
        label: 'Chats and reflections:',
        text: 'Chat text, journal entries, and mood check-ins are stored with your account. Voice is off in the beta.',
      },
      {
        label: 'Companion Settings:',
        text: 'Your companion name and personality. We keep an eligibility confirmation, not your birth date.',
      },
    ],
  },
  {
    title: '2. How We Use AI',
    bullets: [
      {
        label: 'Processing:',
        text: 'Chat text is sent to Anthropic to generate replies and may be sent to OpenAI for matching relevant memories. Journal entries and mood check-ins are not sent by those features.',
      },
      {
        label: 'No Public Training:',
        text: 'We do NOT use your personal conversations to train public AI models.',
      },
    ],
  },
  {
    title: '3. Who Sees Your Data?',
    body: 'We do not sell your data. We share only with essential infrastructure partners:',
    bullets: [
      {
        label: 'Anthropic and OpenAI:',
        text: 'For the text chat and memory-matching functions described above.',
      },
      { label: 'Convex:', text: "The app's backend, for secure storage." },
      { label: 'Clerk:', text: 'For sign-in and account management.' },
    ],
  },
  {
    title: '4. Your Rights',
    bullets: [
      {
        label: 'Delete:',
        text: 'In Settings, you can request deletion of your account and its app data. Access is blocked while deletion is processed.',
      },
      {
        label: 'Erase memories:',
        text: 'Settings can clear saved companion memories without deleting your journal or chat history.',
      },
      {
        label: 'Export:',
        text: 'Contact support anytime for a copy of your data.',
      },
    ],
  },
  {
    title: '5. Safety & Limitations',
    body: 'The AI may make mistakes ("hallucinations"). Soul Kindred is for companionship and reflection — not professional medical, psychological, or crisis care.',
  },
];

export default function PrivacyPolicyScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="TRUST & TRANSPARENCY"
        title="Privacy Policy"
        accentColor={SANCTUARY_TOKENS.cyan}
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
            <Text style={styles.datePill}>LAST UPDATED · DECEMBER 13, 2026</Text>
            <Text style={styles.introText}>
              At <Text style={styles.bold}>Soul Kindred</Text>, we believe your journey with your AI
              companion is sacred. We are committed to protecting your privacy and ensuring you
              understand exactly how your data is used.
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

          <LuminousGlass radius={22} contentStyle={styles.contactCard}>
            <Text style={styles.h2}>6. Contact Us</Text>
            <Text style={styles.p}>
              Questions about your privacy or data rights? Reach our human support team anytime:
            </Text>
            <Pressable
              onPress={() => Linking.openURL('mailto:support@soulkindred.com')}
              style={({ pressed }) => [styles.emailPill, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name="mail-outline" size={16} color={SANCTUARY_TOKENS.cyanBright} />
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
    color: SANCTUARY_TOKENS.cyan,
  },
  introText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 23,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  sectionCard: { padding: 20, gap: 10 },
  contactCard: { padding: 20, gap: 10 },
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
    backgroundColor: SANCTUARY_TOKENS.cyan,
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
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.45)',
    marginTop: 4,
  },
  emailText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.cyanBright,
  },
});
