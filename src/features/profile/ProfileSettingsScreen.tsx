import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

export interface ProfileSettingsScreenProps {
  section: 'account' | 'notifications' | 'privacy' | 'general';
}

const SECTION_META: Record<
  ProfileSettingsScreenProps['section'],
  { kicker: string; title: string; subtitle: string }
> = {
  account: {
    kicker: 'ACCOUNT SETTINGS',
    title: 'Account Details',
    subtitle: 'Manage your sanctuary sign-in and profile preferences.',
  },
  notifications: {
    kicker: 'CALM NOTIFICATIONS',
    title: 'Notification Preferences',
    subtitle: 'Choose gentle check-ins that respect your quiet hours.',
  },
  privacy: {
    kicker: 'TRUST & SAFETY',
    title: 'Privacy & Security',
    subtitle: 'Your reflections stay private and are never sold or used to train public models.',
  },
  general: {
    kicker: 'SANCTUARY DEFAULTS',
    title: 'Quiet Hours & General',
    subtitle: 'Tune how SoulKindred greets and paces your daily rhythm.',
  },
};

export function ProfileSettingsScreen({ section }: ProfileSettingsScreenProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const [dailyCheckIn, setDailyCheckIn] = useState(true);
  const [eveningReflect, setEveningReflect] = useState(false);
  const [quietHours, setQuietHours] = useState(true);
  const [haptics, setHaptics] = useState(true);

  const meta = useMemo(() => SECTION_META[section] || SECTION_META.general, [section]);

  const ToggleRow = ({
    label,
    desc,
    value,
    onToggle,
  }: {
    label: string;
    desc: string;
    value: boolean;
    onToggle: () => void;
  }) => (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={({ pressed }) => [styles.toggleRow, pressed && styles.pressed]}
    >
      <View style={styles.flex1}>
        <Text style={styles.rowTitle}>{label}</Text>
        <Text style={styles.rowDesc}>{desc}</Text>
      </View>
      <View style={[styles.switchTrack, value && styles.switchTrackOn]}>
        <View style={[styles.switchThumb, value && styles.switchThumbOn]} />
      </View>
    </Pressable>
  );

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker={meta.kicker}
        title={meta.title}
        accentColor={SANCTUARY_TOKENS.cyan}
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace('/(drawer)/settings')
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          <LuminousGlass radius={24} showTopLightPass contentStyle={styles.card}>
            <Text style={styles.intro}>{meta.subtitle}</Text>

            {section === 'notifications' && (
              <>
                <ToggleRow
                  label="Morning Sanctuary Nudge"
                  desc="One soft check-in invitation in the morning."
                  value={dailyCheckIn}
                  onToggle={() => setDailyCheckIn((v) => !v)}
                />
                <View style={styles.divider} />
                <ToggleRow
                  label="Evening Reflection Prompt"
                  desc="A gentle prompt to unwind before bed."
                  value={eveningReflect}
                  onToggle={() => setEveningReflect((v) => !v)}
                />
                <View style={styles.divider} />
                <ToggleRow
                  label="Respect Quiet Hours (10 PM – 8 AM)"
                  desc="Never send nudges while you rest."
                  value={quietHours}
                  onToggle={() => setQuietHours((v) => !v)}
                />
              </>
            )}

            {section === 'general' && (
              <>
                <ToggleRow
                  label="Quiet Hours (10 PM – 8 AM)"
                  desc="Pause all notifications overnight."
                  value={quietHours}
                  onToggle={() => setQuietHours((v) => !v)}
                />
                <View style={styles.divider} />
                <ToggleRow
                  label="Gentle Haptic Feedback"
                  desc="Subtle tactile cues during breathing and rituals."
                  value={haptics}
                  onToggle={() => setHaptics((v) => !v)}
                />
              </>
            )}

            {section === 'privacy' && (
              <>
                <Pressable
                  onPress={() => router.push('/legal/privacy')}
                  style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
                >
                  <Ionicons name="document-text-outline" size={19} color={SANCTUARY_TOKENS.cyan} />
                  <Text style={styles.rowTitle}>Read Full Privacy Policy</Text>
                  <Ionicons name="chevron-forward" size={18} color={SANCTUARY_TOKENS.textMuted} />
                </Pressable>
                <View style={styles.divider} />
                <Pressable
                  onPress={() => router.push('/legal/terms')}
                  style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
                >
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={19}
                    color={SANCTUARY_TOKENS.gold}
                  />
                  <Text style={styles.rowTitle}>Read Terms of Service</Text>
                  <Ionicons name="chevron-forward" size={18} color={SANCTUARY_TOKENS.textMuted} />
                </Pressable>
              </>
            )}

            {section === 'account' && (
              <>
                <Pressable
                  onPress={() => router.push('/(drawer)/profile')}
                  style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
                >
                  <Ionicons name="person-outline" size={19} color={SANCTUARY_TOKENS.cyan} />
                  <Text style={styles.rowTitle}>Edit Profile & Preferred Name</Text>
                  <Ionicons name="chevron-forward" size={18} color={SANCTUARY_TOKENS.textMuted} />
                </Pressable>
                <View style={styles.divider} />
                <Pressable
                  onPress={() => router.push('/customer-center')}
                  style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
                >
                  <Ionicons name="card-outline" size={19} color={SANCTUARY_TOKENS.gold} />
                  <Text style={styles.rowTitle}>Manage Subscription</Text>
                  <Ionicons name="chevron-forward" size={18} color={SANCTUARY_TOKENS.textMuted} />
                </Pressable>
              </>
            )}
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
  intro: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textMuted,
    marginBottom: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 4,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  rowTitle: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  rowDesc: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    lineHeight: 17,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  divider: { height: 1, backgroundColor: 'rgba(92, 235, 255, 0.14)' },
  switchTrack: {
    width: 48,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
    padding: 3,
    justifyContent: 'center',
  },
  switchTrackOn: {
    backgroundColor: 'rgba(11, 141, 181, 0.75)',
    borderColor: SANCTUARY_TOKENS.cyanBright,
  },
  switchThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#A6CAE2',
    transform: [{ translateX: 0 }],
  },
  switchThumbOn: {
    backgroundColor: '#FFFFFF',
    transform: [{ translateX: 22 }],
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
