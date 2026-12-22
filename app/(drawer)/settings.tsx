import React, { useMemo, useState } from 'react';
import {
  Text,
  View,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';

import { api } from '../../convex/_generated/api';
import { useAuth } from '@/auth/useAuth';
import { useTheme, type ThemeChoice } from '@/context/AppTheme';
import { BETA_PAYMENTS_ENABLED } from '@/constants/features';
import { restorePurchases } from '@/services/revenuecat';
import { getDeviceTimeZone } from '@/lib/checkinQueue';
import { SANCTUARY_FONTS } from '@/components/home/LuminousSurface';
import {
  SoulScreen,
  GlassCard,
  DisplayTitle,
  BodyText,
  GlassButton,
  SOUL_COLORS,
  SOUL_INPUT_STYLE,
} from '@/components/home/SoulUI';

type OptionRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  selected?: boolean;
  destructive?: boolean;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/**
 * Matches the Figma #78 Settings and Accessibility stacked glass option rows
 * (square-rounded cyan icon box left, bold label, cyan check or chevron right).
 */
function SettingsOptionRow({
  icon,
  label,
  subtitle,
  selected = false,
  destructive = false,
  loading = false,
  disabled = false,
  onPress,
}: OptionRowProps) {
  const iconColor = destructive ? '#FDA4AF' : SOUL_COLORS.cyan;
  return (
    <Pressable
      onPress={onPress}
      disabled={loading || disabled}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${label}. ${subtitle}` : label}
      accessibilityState={{ selected, disabled: loading || disabled }}
      style={({ pressed }) => [
        styles.optionRow,
        selected && styles.optionRowSelected,
        destructive && styles.optionRowDanger,
        disabled && { opacity: 0.5 },
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.iconBox,
          selected && styles.iconBoxSelected,
          destructive && styles.iconBoxDanger,
        ]}
      >
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={styles.flex1}>
        <Text style={[styles.rowLabel, destructive && { color: '#FDA4AF' }]}>{label}</Text>
        {!!subtitle && <Text style={styles.rowSub}>{subtitle}</Text>}
      </View>
      {loading ? (
        <ActivityIndicator size="small" color={SOUL_COLORS.cyan} />
      ) : selected ? (
        <Ionicons name="checkmark" size={22} color={SOUL_COLORS.cyan} />
      ) : (
        <Ionicons
          name="chevron-forward"
          size={20}
          color={destructive ? '#FDA4AF' : SOUL_COLORS.cyan}
        />
      )}
    </Pressable>
  );
}

const THEME_OPTIONS: Array<{ choice: ThemeChoice; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { choice: 'dark', label: 'Dark theme', icon: 'moon-outline' },
  { choice: 'light', label: 'Light theme', icon: 'sunny-outline' },
  { choice: 'system', label: 'System theme', icon: 'contrast-outline' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const { themeChoice, setThemeChoice } = useTheme();
  const { isAuthenticated } = useConvexAuth();

  const timeZone = useMemo(() => getDeviceTimeZone(), []);
  const progress = useQuery(api.progress.getSummary, isAuthenticated ? { timeZone } : 'skip');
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
    if (!BETA_PAYMENTS_ENABLED) {
      Alert.alert(
        'Not enabled in beta',
        'Purchases and subscription restore are turned off during beta. Core chat, journaling, privacy controls, and Get Help are always free.'
      );
      return;
    }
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
    <SoulScreen title="Settings and Accessibility" eyebrow="SOULKINDRED">
      {!!notice && (
        <View style={styles.noticeBanner}>
          <Text accessibilityLiveRegion="polite" style={styles.noticeText}>
            {notice}
          </Text>
        </View>
      )}
      {!!error && (
        <View style={styles.errorBanner}>
          <Text accessibilityRole="alert" style={styles.errorText}>
            {error}
          </Text>
        </View>
      )}

      {/* Figma #78 Appearance Card */}
      <GlassCard>
        <DisplayTitle size={22}>Appearance</DisplayTitle>
        <View style={styles.stack}>
          {THEME_OPTIONS.map((opt) => (
            <SettingsOptionRow
              key={opt.choice}
              icon={opt.icon}
              label={opt.label}
              selected={themeChoice === opt.choice}
              onPress={() => setThemeChoice(opt.choice)}
            />
          ))}
        </View>
      </GlassCard>

      {/* Daily Progress & Rest Mode (Convex-synced, always free) */}
      {progress && (
        <GlassCard>
          <DisplayTitle size={22}>Daily Rhythm &amp; Rest Mode</DisplayTitle>
          <View style={styles.stack}>
            <SettingsOptionRow
              icon="bed-outline"
              label={progress.restModeActive ? 'Rest Mode: On' : 'Rest Mode: Off'}
              subtitle="Free anytime—pauses streaks without penalty"
              selected={progress.restModeActive}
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
            <SettingsOptionRow
              icon="flame-outline"
              label={progress.showStreak ? 'Consecutive streak: Visible' : 'Consecutive streak: Hidden'}
              subtitle="Lifetime Days Together always stays saved"
              selected={progress.showStreak}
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
            <SettingsOptionRow
              icon="calendar-outline"
              label={progress.gamificationEnabled ? 'Days Together card: Shown' : 'Days Together card: Off'}
              subtitle="Toggle the gentle progress card on Home"
              selected={progress.gamificationEnabled}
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
          </View>
        </GlassCard>
      )}

      {/* Sanctuary & Tools */}
      <GlassCard>
        <DisplayTitle size={22}>Sanctuary &amp; Controls</DisplayTitle>
        <View style={styles.stack}>
          <SettingsOptionRow
            icon="book-outline"
            label="Memory preferences"
            subtitle="Review, correct, or erase companion memories"
            onPress={() => router.push('/(drawer)/memories')}
          />
          <SettingsOptionRow
            icon="compass-outline"
            label="Calm Journeys"
            subtitle="Quiet guided series & Sparks"
            onPress={() => router.push('/(drawer)/journeys')}
          />
          <SettingsOptionRow
            icon="analytics-outline"
            label="Wellness Insights"
            subtitle="Your real check-ins over the past week"
            onPress={() => router.push('/(drawer)/insights')}
          />
          <SettingsOptionRow
            icon="planet-outline"
            label="Atmosphere & Worlds"
            subtitle="Scene ambience and world preferences"
            onPress={() => router.push('/settings/environment')}
          />
          <SettingsOptionRow
            icon="mic-outline"
            label="Permissions & Diagnostics"
            subtitle="Microphone and audio session checks"
            onPress={() => router.push('/(drawer)/management')}
          />
          <SettingsOptionRow
            icon="sparkles-outline"
            label="Plan & Usage"
            subtitle="Allowance details and future plan preview"
            onPress={() => router.push('/(drawer)/plan')}
          />
          {BETA_PAYMENTS_ENABLED && (
            <SettingsOptionRow
              icon="refresh-outline"
              label="Restore Purchases"
              subtitle="Re-sync an existing App Store or Play plan"
              loading={restoring}
              onPress={() => void handleRestore()}
            />
          )}
        </View>
      </GlassCard>

      {/* Safety & Legal */}
      <GlassCard>
        <DisplayTitle size={22}>Safety &amp; Legal</DisplayTitle>
        <View style={styles.stack}>
          <SettingsOptionRow
            icon="heart-outline"
            label="Get Help"
            subtitle="Call or text 9-8-8 · always free 24/7"
            onPress={() => router.push('/get-help')}
          />
          <SettingsOptionRow
            icon="document-text-outline"
            label="Privacy Policy"
            subtitle="How we protect your sanctuary"
            onPress={() => router.push('/legal/privacy')}
          />
          <SettingsOptionRow
            icon="shield-checkmark-outline"
            label="Terms of Service"
            subtitle="Community guidelines and disclaimers"
            onPress={() => router.push('/legal/terms')}
          />
        </View>
      </GlassCard>

      {/* Figma #79 Privacy and Account Controls */}
      <GlassCard>
        <DisplayTitle size={22}>Privacy and Account Controls</DisplayTitle>
        {!confirm ? (
          <View style={styles.stack}>
            <SettingsOptionRow
              icon="person-outline"
              label="My Profile"
              subtitle="Update your preferred name"
              onPress={() => router.push('/(drawer)/profile')}
            />
            <SettingsOptionRow
              icon="trash-outline"
              label="Erase Companion Memories"
              subtitle="Clear saved facts without deleting journal or chats"
              onPress={() => {
                setError('');
                setNotice('');
                setConfirm('memories');
              }}
            />
            <SettingsOptionRow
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
            <SettingsOptionRow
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
          </View>
        ) : (
          <View style={styles.confirmBox}>
            <BodyText muted={false}>
              {confirm === 'account'
                ? 'This permanently deletes your sign-in, chats, saved memories, journal, and mood check-ins. Type DELETE to confirm.'
                : 'Erase the facts stored as companion memories? This won’t remove your chat history or journal.'}
            </BodyText>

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
                style={[SOUL_INPUT_STYLE, { borderColor: 'rgba(253, 164, 175, 0.55)' }]}
              />
            )}

            <View style={styles.confirmBtns}>
              <GlassButton
                label="Cancel"
                disabled={busy}
                onPress={() => {
                  setConfirm(null);
                  setWord('');
                  setError('');
                }}
              />
              <GlassButton
                tone="danger"
                label={
                  busy
                    ? 'Submitting…'
                    : confirm === 'account'
                      ? 'Delete Account'
                      : 'Erase Memories'
                }
                disabled={busy || (confirm === 'account' && word !== 'DELETE')}
                onPress={() => void submitAccountAction()}
              />
            </View>
          </View>
        )}
      </GlassCard>
    </SoulScreen>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  stack: { gap: 10 },
  optionRow: {
    minHeight: 62,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.28)',
    backgroundColor: 'rgba(8, 17, 38, 0.72)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  optionRowSelected: {
    borderWidth: 1.5,
    borderColor: SOUL_COLORS.cyan,
    backgroundColor: 'rgba(92, 235, 255, 0.1)',
  },
  optionRowDanger: {
    borderColor: 'rgba(253, 164, 175, 0.35)',
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.3)',
    backgroundColor: 'rgba(13, 27, 56, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxSelected: {
    borderColor: SOUL_COLORS.cyan,
    backgroundColor: 'rgba(92, 235, 255, 0.16)',
  },
  iconBoxDanger: {
    borderColor: 'rgba(253, 164, 175, 0.4)',
    backgroundColor: 'rgba(136, 19, 55, 0.25)',
  },
  rowLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 15,
    color: SOUL_COLORS.moonlight,
  },
  rowSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SOUL_COLORS.muted,
    marginTop: 2,
  },
  noticeBanner: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.45)',
    backgroundColor: 'rgba(15, 118, 110, 0.22)',
    padding: 14,
  },
  noticeText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: '#5EEAD4',
  },
  errorBanner: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(253, 164, 175, 0.5)',
    backgroundColor: 'rgba(136, 19, 55, 0.25)',
    padding: 14,
  },
  errorText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: '#FDA4AF',
  },
  confirmBox: {
    gap: 12,
  },
  confirmBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
});
