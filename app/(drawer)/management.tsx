import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  Pressable,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';

import { requestMicPermission, ensureAudioSession } from '@/utils/permissions';
import { APP_NAME } from '@/utils/constants';
import { VOICE_ENABLED } from '@/constants/features';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

export default function ManagementScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const [micGranted, setMicGranted] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);

  const handleAudio = async () => {
    if (!VOICE_ENABLED) return;
    setChecking(true);
    try {
      const granted = await requestMicPermission();
      await ensureAudioSession();
      setMicGranted(granted);
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="DEVICE & PERMISSIONS"
        title="App management"
        accentColor={SANCTUARY_TOKENS.cyan}
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace('/(drawer)/settings')
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 36 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          <LuminousGlass radius={24} showTopLightPass contentStyle={styles.card}>
            <View style={styles.rowTop}>
              <View style={styles.iconBox}>
                <Ionicons name="mic-outline" size={22} color={SANCTUARY_TOKENS.cyan} />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.kicker}>AUDIO PERMISSIONS</Text>
                <Text style={styles.cardTitle}>{VOICE_ENABLED ? "Microphone & Voice Ready" : "Voice is off in beta"}</Text>
              </View>
            </View>

            <Text style={styles.cardBody}>
              {VOICE_ENABLED ? `Verify ${APP_NAME} microphone permissions for voice features.` : "Ambient playback does not need microphone access. No microphone check is available in this beta."}
            </Text>

            {VOICE_ENABLED && micGranted !== null && (
              <View
                style={[
                  styles.statusBanner,
                  micGranted ? styles.statusGranted : styles.statusDenied,
                ]}
              >
                <Ionicons
                  name={micGranted ? 'checkmark-circle' : 'alert-circle'}
                  size={18}
                  color={micGranted ? '#5EEAD4' : '#FCA5A5'}
                />
                <Text style={styles.statusText}>
                  Microphone access: {micGranted ? 'Granted' : 'Not granted'}
                </Text>
              </View>
            )}

            {VOICE_ENABLED && <Pressable
              onPress={handleAudio}
              disabled={checking}
              style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={SANCTUARY_TOKENS.ctaGradient}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.ctaGrad}
              >
                <Ionicons name="pulse-outline" size={18} color="#FFFFFF" />
                <Text style={styles.ctaText}>
                  {checking ? 'Checking...' : 'Check Microphone & Audio'}
                </Text>
              </LinearGradient>
            </Pressable>}
          </LuminousGlass>

          <LuminousGlass radius={22} contentStyle={styles.card}>
            <Text style={styles.kicker}>QUICK LINKS</Text>
            <Pressable
              onPress={() => router.push('/settings/environment')}
              style={({ pressed }) => [styles.quickRow, pressed && styles.pressed]}
            >
              <Ionicons name="volume-high-outline" size={19} color={SANCTUARY_TOKENS.gold} />
              <Text style={styles.quickLabel}>Ambient Soundscape & Worlds</Text>
              <Ionicons name="chevron-forward" size={17} color={SANCTUARY_TOKENS.textMuted} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable
              onPress={() => router.push('/(drawer)/support')}
              style={({ pressed }) => [styles.quickRow, pressed && styles.pressed]}
            >
              <Ionicons name="heart-outline" size={19} color="#5EEAD4" />
              <Text style={styles.quickLabel}>24/7 Crisis Resources (988)</Text>
              <Ionicons name="chevron-forward" size={17} color={SANCTUARY_TOKENS.textMuted} />
            </Pressable>
          </LuminousGlass>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  flex1: { flex: 1 },
  scrollContent: { paddingTop: 16 },
  container: { alignSelf: 'center', width: '100%', gap: 16 },
  maxWide: { maxWidth: 740, paddingHorizontal: 28 },
  maxMobile: { paddingHorizontal: 16 },
  card: { padding: 20, gap: 14 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.5,
    color: SANCTUARY_TOKENS.cyan,
  },
  cardTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 2,
  },
  cardBody: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textMuted,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  statusGranted: {
    backgroundColor: 'rgba(45, 212, 191, 0.14)',
    borderColor: 'rgba(45, 212, 191, 0.5)',
  },
  statusDenied: {
    backgroundColor: 'rgba(248, 113, 113, 0.14)',
    borderColor: 'rgba(248, 113, 113, 0.5)',
  },
  statusText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  ctaWrap: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
  },
  ctaGrad: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: '#FFFFFF',
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  quickLabel: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  divider: { height: 1, backgroundColor: 'rgba(92, 235, 255, 0.14)' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
