import React, { useState } from 'react';
import {
  Text,
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMutation } from 'convex/react';
import { ConvexError } from 'convex/values';

import { api } from '../../convex/_generated/api';
import { useAuth } from '@/auth/useAuth';
import { useTheme, type ThemeChoice } from '@/context/AppTheme';
import { restorePurchases } from '@/services/revenuecat';
import { BETA_PAYMENTS_ENABLED } from '@/constants/features';
import { useAuroraAccountData } from '@/hooks/useAuroraAccountData';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import {
  SanctuaryTopHeader,
  SANCTUARY_HEADER_HEIGHT,
} from '@/components/home/SanctuaryTopHeader';

type SettingRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  accent?: string;
  onPress: () => void;
  destructive?: boolean;
  loading?: boolean;
  disabled?: boolean;
};

function SettingRow({
  icon,
  label,
  subtitle,
  accent = SANCTUARY_TOKENS.cyan,
  onPress,
  destructive = false,
  loading = false,
  disabled = false,
}: SettingRowProps) {
  const iconColor = destructive ? '#FB7185' : accent;
  return (
    <Pressable
      onPress={onPress}
      disabled={loading || disabled}
      style={({ pressed }) => [
        styles.item,
        disabled && { opacity: 0.5 },
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: destructive
              ? 'rgba(244, 63, 94, 0.14)'
              : 'rgba(92, 235, 255, 0.12)',
            borderColor: destructive
              ? 'rgba(251, 113, 133, 0.4)'
              : 'rgba(92, 235, 255, 0.32)',
          },
        ]}
      >
        <Ionicons name={icon} size={19} color={iconColor} />
      </View>
      <View style={styles.flex1}>
        <Text style={[styles.itemLabel, destructive && { color: '#FDA4AF' }]}>{label}</Text>
        {!!subtitle && <Text style={styles.itemSub}>{subtitle}</Text>}
      </View>
      {loading ? (
        <ActivityIndicator size="small" color={SANCTUARY_TOKENS.cyan} />
      ) : (
        <Ionicons
          name="chevron-forward"
          size={18}
          color={destructive ? '#FB7185' : SANCTUARY_TOKENS.textMuted}
        />
      )}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;
  const router = useRouter();
  const { logout } = useAuth();
  const { themeChoice, setThemeChoice } = useTheme();
  const { progress, timeZone } = useAuroraAccountData();
  const setRestMode = useMutation(api.progress.setRestMode);
  const updateProgressPrefs = useMutation(api.progress.updatePreferences);
  const eraseMemories = useMutation(api.account.requestEraseMemories);
  const requestDeletion = useMutation(api.account.requestDeletion);

  const [restoring, setRestoring] = useState(false);
  const [confirm, setConfirm] = useState<'memories' | 'account' | null>(null);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function toggleProgressSetting(action: () => Promise<unknown>, okMessage: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(okMessage);
    } catch (e) {
      setError(
        e instanceof ConvexError && typeof e.data === 'string'
          ? e.data
          : 'Couldn’t update that setting. Try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitAccountAction() {
    if (busy || !confirm || (confirm === 'account' && word !== 'DELETE')) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (confirm === 'memories') {
        await eraseMemories();
        setNotice('Your saved companion memories are being erased.');
      } else {
        await requestDeletion();
        await logout().catch(() => undefined);
        router.replace('/');
        return;
      }
      setConfirm(null);
      setWord('');
    } catch (e) {
      setError(
        e instanceof ConvexError && typeof e.data === 'string'
          ? e.data
          : 'Couldn’t start that request. Try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  const handleRestore = async () => {
    if (!BETA_PAYMENTS_ENABLED) return;
    setRestoring(true);
    try {
      const success = await restorePurchases();
      if (success) {
        Alert.alert('Success', 'Your purchases have been restored.');
      } else {
        Alert.alert('Notice', 'No active subscriptions found to restore.');
      }
    } finally {
      setRestoring(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuaryTopHeader />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + SANCTUARY_HEADER_HEIGHT + 18,
            paddingBottom: Math.max(insets.bottom, 24) + 40,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          <View style={styles.headingWrap}>
            <Text style={styles.kicker}>SANCTUARY SETTINGS</Text>
            <Text style={styles.title}>
              Your preferences<Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
            </Text>
          </View>

          {!!notice && (
            <Text accessibilityLiveRegion="polite" style={styles.noticeBanner}>
              {notice}
            </Text>
          )}
          {!!error && (
            <Text accessibilityRole="alert" style={styles.errorBanner}>
              {error}
            </Text>
          )}

          {/* Appearance */}
          <LuminousGlass radius={24} showTopLightPass contentStyle={styles.groupCard}>
            <Text style={styles.groupLabel}>APPEARANCE</Text>
            <View style={styles.choiceRow}>
              {(['system', 'dark', 'light'] as ThemeChoice[]).map((choice) => {
                const active = themeChoice === choice;
                return (
                  <Pressable
                    key={choice}
                    onPress={() => setThemeChoice(choice)}
                    style={({ pressed }) => [
                      styles.choiceChip,
                      active && styles.choiceChipActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[styles.choiceText, active && styles.choiceTextActive]}>
                      {choice.charAt(0).toUpperCase() + choice.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </LuminousGlass>

          {/* Daily Progress & Rest Mode (Convex-synced) */}
          {progress && (
            <LuminousGlass radius={24} contentStyle={styles.groupCard}>
              <Text style={styles.groupLabel}>DAILY PROGRESS & REST MODE</Text>
              <SettingRow
                icon="bed-outline"
                label={
                  progress.restModeActive
                    ? 'Rest Mode: On (streak paused)'
                    : 'Rest Mode: Off (free anytime)'
                }
                subtitle="Pause streak tracking whenever you need rest with zero penalty"
                accent="#5EEAD4"
                disabled={busy}
                onPress={() =>
                  void toggleProgressSetting(
                    () => setRestMode({ active: !progress.restModeActive, timeZone }),
                    progress.restModeActive
                      ? 'Rest Mode turned off.'
                      : 'Rest Mode turned on. Your streak is paused with no penalty.'
                  )
                }
              />
              <View style={styles.divider} />
              <SettingRow
                icon="flame-outline"
                label={
                  progress.showStreak
                    ? 'Consecutive streak: Visible'
                    : 'Consecutive streak: Hidden'
                }
                subtitle="Lifetime Days Together always stays saved"
                disabled={busy}
                onPress={() =>
                  void toggleProgressSetting(
                    () => updateProgressPrefs({ showStreak: !progress.showStreak }),
                    progress.showStreak
                      ? 'Consecutive streak hidden. Lifetime Days Together stays saved.'
                      : 'Consecutive streak shown.'
                  )
                }
              />
              <View style={styles.divider} />
              <SettingRow
                icon="calendar-outline"
                label={
                  progress.gamificationEnabled
                    ? 'Days Together card: Shown'
                    : 'Days Together card: Off'
                }
                subtitle="Toggle the gentle progress card on Home"
                disabled={busy}
                onPress={() =>
                  void toggleProgressSetting(
                    () =>
                      updateProgressPrefs({
                        gamificationEnabled: !progress.gamificationEnabled,
                      }),
                    progress.gamificationEnabled
                      ? 'Days Together card hidden. Core tools remain unchanged.'
                      : 'Days Together card shown on Home.'
                  )
                }
              />
            </LuminousGlass>
          )}

          {/* Sanctuary & Features */}
          <LuminousGlass radius={24} contentStyle={styles.groupCard}>
            <Text style={styles.groupLabel}>SANCTUARY & FEATURES</Text>
            <SettingRow
              icon="book-outline"
              label="Memory Journal"
              subtitle="Review or clear what your companion remembers"
              onPress={() => router.push('/(drawer)/memories')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="compass-outline"
              label="Calm Journeys"
              subtitle="Quiet multi-day guided series & Sparks"
              accent={SANCTUARY_TOKENS.gold}
              onPress={() => router.push('/(drawer)/journeys')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="analytics-outline"
              label="Insights"
              subtitle="Gentle mood history and reflections"
              onPress={() => router.push('/(drawer)/insights')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="color-palette-outline"
              label="Atmosphere & Worlds"
              subtitle="Explore available sanctuary worlds"
              accent={SANCTUARY_TOKENS.gold}
              onPress={() => router.push('/settings/environment')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="mic-outline"
              label="Permissions & Diagnostics"
              subtitle="Device permissions; voice is off in beta"
              onPress={() => router.push('/(drawer)/management')}
            />
          </LuminousGlass>

          {/* Membership */}
          <LuminousGlass radius={24} contentStyle={styles.groupCard}>
            <Text style={styles.groupLabel}>MEMBERSHIP</Text>
            <SettingRow
              icon="sparkles-outline"
              label="Plan & Usage"
              subtitle={BETA_PAYMENTS_ENABLED ? "View Kindred Plus plan and daily allowance" : "Plan preview; billing is off in beta"}
              accent={SANCTUARY_TOKENS.gold}
              onPress={() => router.push('/(drawer)/plan')}
            />
            {BETA_PAYMENTS_ENABLED && <>
              <View style={styles.divider} />
              <SettingRow
                icon="card-outline"
                label="Manage Subscription"
                subtitle="Billing status and cancellation info"
                accent={SANCTUARY_TOKENS.gold}
                onPress={() => router.push('/customer-center')}
              />
              <View style={styles.divider} />
              <SettingRow
                icon="refresh-outline"
                label="Restore Purchases"
                subtitle="Re-sync an existing App Store or Play plan"
                loading={restoring}
                onPress={handleRestore}
              />
            </>}
          </LuminousGlass>

          {/* Safety & Legal */}
          <LuminousGlass radius={24} contentStyle={styles.groupCard}>
            <Text style={styles.groupLabel}>SAFETY & LEGAL</Text>
            <SettingRow
              icon="heart-outline"
              label="Get Help (24/7 Crisis Support)"
              subtitle="Call or text 988 · always free"
              accent="#5EEAD4"
              onPress={() => router.push('/get-help')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="document-text-outline"
              label="Privacy Policy"
              subtitle="How we protect your sanctuary"
              onPress={() => router.push('/legal/privacy')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="shield-checkmark-outline"
              label="Terms of Service"
              subtitle="Community guidelines and disclaimers"
              onPress={() => router.push('/legal/terms')}
            />
          </LuminousGlass>

          {/* Account & Data Controls */}
          <LuminousGlass radius={24} contentStyle={styles.groupCard}>
            <Text style={styles.groupLabel}>ACCOUNT & DATA</Text>

            {!confirm ? (
              <>
                <SettingRow
                  icon="person-outline"
                  label="My Profile"
                  subtitle="Update your preferred name and stats"
                  onPress={() => router.push('/(drawer)/profile')}
                />
                <View style={styles.divider} />
                <SettingRow
                  icon="trash-bin-outline"
                  label="Erase Companion Memories"
                  subtitle="Clear saved facts without deleting journal or chats"
                  accent={SANCTUARY_TOKENS.gold}
                  onPress={() => {
                    setError('');
                    setNotice('');
                    setConfirm('memories');
                  }}
                />
                <View style={styles.divider} />
                <SettingRow
                  icon="warning-outline"
                  label="Delete Account"
                  subtitle="Permanently delete your account and all app data"
                  destructive
                  onPress={() => {
                    setError('');
                    setNotice('');
                    setConfirm('account');
                  }}
                />
                <View style={styles.divider} />
                <SettingRow
                  icon="log-out-outline"
                  label="Sign Out"
                  subtitle="Sign out of SoulKindred on this device"
                  destructive
                  onPress={() =>
                    void logout()
                      .then(() => router.replace('/'))
                      .catch(() => setError('Couldn’t sign out. Try again.'))
                  }
                />
              </>
            ) : (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmBody}>
                  {confirm === 'account'
                    ? 'This permanently deletes your sign-in, chats, saved memories, journal, and mood check-ins. Type DELETE to confirm.'
                    : 'Erase the facts stored as companion memories? This won’t remove your chat history or journal.'}
                </Text>

                {confirm === 'account' && (
                  <TextInput
                    accessibilityLabel="Type DELETE to confirm"
                    value={word}
                    onChangeText={setWord}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    editable={!busy}
                    placeholder="Type DELETE"
                    placeholderTextColor="rgba(253, 164, 175, 0.55)"
                    style={styles.confirmInput}
                  />
                )}

                <View style={styles.confirmBtns}>
                  <Pressable
                    disabled={busy}
                    onPress={() => {
                      setConfirm(null);
                      setWord('');
                      setError('');
                    }}
                    style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    disabled={busy || (confirm === 'account' && word !== 'DELETE')}
                    onPress={() => void submitAccountAction()}
                    style={({ pressed }) => [
                      styles.dangerBtn,
                      (busy || (confirm === 'account' && word !== 'DELETE')) && { opacity: 0.45 },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.dangerBtnText}>
                      {busy
                        ? 'Submitting…'
                        : confirm === 'account'
                          ? 'Delete Account'
                          : 'Erase Memories'}
                    </Text>
                  </Pressable>
                </View>
              </View>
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
  scrollContent: { flexGrow: 1 },
  container: { alignSelf: 'center', width: '100%', gap: 16 },
  maxWide: { maxWidth: 820, paddingHorizontal: 28 },
  maxMobile: { paddingHorizontal: 16 },
  headingWrap: { gap: 4, paddingHorizontal: 4, marginBottom: 2 },
  kicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.7,
    color: SANCTUARY_TOKENS.cyan,
  },
  title: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 32,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  noticeBanner: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    lineHeight: 19,
    color: '#5EEAD4',
    backgroundColor: 'rgba(45, 212, 191, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.45)',
    borderRadius: 14,
    padding: 12,
  },
  errorBanner: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    lineHeight: 19,
    color: '#FDE68A',
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.45)',
    borderRadius: 14,
    padding: 12,
  },
  groupCard: { padding: 18, gap: 10 },
  groupLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.5,
    color: SANCTUARY_TOKENS.textMuted,
    marginBottom: 4,
  },
  choiceRow: { flexDirection: 'row', gap: 10 },
  choiceChip: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(8, 17, 38, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.28)',
  },
  choiceChipActive: {
    backgroundColor: 'rgba(92, 235, 255, 0.2)',
    borderColor: SANCTUARY_TOKENS.cyanBright,
  },
  choiceText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
  },
  choiceTextActive: { color: '#FFFFFF' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 6,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  itemSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  divider: { height: 1, backgroundColor: 'rgba(92, 235, 255, 0.14)' },
  confirmBox: { gap: 12 },
  confirmBody: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: '#E2E8F0',
  },
  confirmInput: {
    height: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(8, 17, 38, 0.84)',
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.55)',
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: '#FFFFFF',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  confirmBtns: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 22,
    backgroundColor: 'rgba(13, 27, 56, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  dangerBtn: {
    flex: 1,
    height: 46,
    borderRadius: 22,
    backgroundColor: 'rgba(225, 29, 72, 0.26)',
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: '#FFE4E6',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
