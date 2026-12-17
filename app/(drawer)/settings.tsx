import React, { useState } from 'react';
import {
  Text,
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useAuth } from '@/auth/useAuth';
import { restorePurchases } from '@/services/revenuecat';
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
};

function SettingRow({
  icon,
  label,
  subtitle,
  accent = SANCTUARY_TOKENS.cyan,
  onPress,
  destructive = false,
  loading = false,
}: SettingRowProps) {
  const iconColor = destructive ? '#FB7185' : accent;
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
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
  const { logout } = useAuth();
  const router = useRouter();
  const [restoring, setRestoring] = useState(false);

  const handleRestore = async () => {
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

          <LuminousGlass radius={24} showTopLightPass contentStyle={styles.groupCard}>
            <Text style={styles.groupLabel}>PREFERENCES</Text>
            <SettingRow
              icon="notifications-outline"
              label="Notifications"
              subtitle="Gentle daily check-in reminders"
              onPress={() => router.push('/profile/settings/notifications')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="moon-outline"
              label="Quiet Hours & General"
              subtitle="Restful pauses and sanctuary defaults"
              onPress={() => router.push('/profile/settings/general')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="color-palette-outline"
              label="Atmosphere & Worlds"
              subtitle="Day/night glow, soundscape, and world scene"
              accent={SANCTUARY_TOKENS.gold}
              onPress={() => router.push('/settings/environment')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="mic-outline"
              label="Permissions & Diagnostics"
              subtitle="Microphone and audio session checks"
              onPress={() => router.push('/(drawer)/management')}
            />
          </LuminousGlass>

          <LuminousGlass radius={24} contentStyle={styles.groupCard}>
            <Text style={styles.groupLabel}>MEMBERSHIP</Text>
            <SettingRow
              icon="sparkles-outline"
              label="Explore Soul Plus"
              subtitle="Unlock all worlds and guided practices"
              accent={SANCTUARY_TOKENS.gold}
              onPress={() => router.push('/paywall')}
            />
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
          </LuminousGlass>

          <LuminousGlass radius={24} contentStyle={styles.groupCard}>
            <Text style={styles.groupLabel}>SAFETY & LEGAL</Text>
            <SettingRow
              icon="heart-outline"
              label="Get Help (24/7 Crisis Support)"
              subtitle="Call or text 988 · always free"
              accent="#5EEAD4"
              onPress={() => router.push('/(drawer)/support')}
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

          <LuminousGlass radius={24} contentStyle={styles.groupCard}>
            <Text style={styles.groupLabel}>ACCOUNT</Text>
            <SettingRow
              icon="person-outline"
              label="My Profile"
              subtitle="Update your preferred name and stats"
              onPress={() => router.push('/(drawer)/profile')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="log-out-outline"
              label="Sign Out"
              subtitle="Sign out of SoulKindred on this device"
              onPress={logout}
              destructive
            />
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
  groupCard: { padding: 18, gap: 10 },
  groupLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.5,
    color: SANCTUARY_TOKENS.textMuted,
    marginBottom: 4,
  },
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
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
