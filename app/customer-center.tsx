import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Linking,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { BETA_PAYMENTS_ENABLED } from '@/constants/features';
import RevenueCatUI from 'react-native-purchases-ui';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSubscription } from '@/context/SubscriptionContext';
import { restorePurchases } from '@/services/revenuecat';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

export default function CustomerCenterScreen() {
  return BETA_PAYMENTS_ENABLED ? <PaidCustomerCenterScreen /> : <Redirect href="/" />;
}

function PaidCustomerCenterScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const { isPremium, refresh } = useSubscription();
  const [restoring, setRestoring] = useState(false);

  const handleDismiss = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(drawer)/settings');
    }
  };

  if (Platform.OS !== 'web') {
    return (
      <View style={styles.root}>
        <StatusBar style="light" />
        <SanctuaryAuroraBackdrop />
        <SanctuarySubHeader
          kicker="MEMBERSHIP"
          title="Subscription Center"
          accentColor={SANCTUARY_TOKENS.gold}
          onBack={handleDismiss}
        />
        <View style={styles.nativeWrap}>
          <RevenueCatUI.CustomerCenterView onDismiss={handleDismiss} />
        </View>
      </View>
    );
  }

  const handleRestore = async () => {
    setRestoring(true);
    try {
      const ok = await restorePurchases();
      await refresh();
      Alert.alert(
        ok ? 'Subscription Restored' : 'Manage on Mobile',
        ok
          ? 'Your Soul Plus membership is active.'
          : 'Subscriptions are managed through Apple App Store or Google Play inside the SoulKindred mobile app.'
      );
    } finally {
      setRestoring(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="MEMBERSHIP"
        title="Subscription Center"
        accentColor={SANCTUARY_TOKENS.gold}
        onBack={handleDismiss}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 36 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          <LuminousGlass radius={24} showTopLightPass contentStyle={styles.statusCard}>
            <View style={styles.statusTop}>
              <View style={styles.statusIcon}>
                <Ionicons
                  name={isPremium ? 'sparkles' : 'leaf-outline'}
                  size={22}
                  color={isPremium ? SANCTUARY_TOKENS.gold : SANCTUARY_TOKENS.cyan}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.kicker}>CURRENT PLAN</Text>
                <Text style={styles.planTitle}>
                  {isPremium ? 'Soul Plus Active' : 'Free Sanctuary'}
                </Text>
              </View>
            </View>
            <Text style={styles.bodyText}>
              {isPremium
                ? 'Thank you for supporting SoulKindred. Your worlds, guided practices, and expanded companion capacity are unlocked.'
                : 'Your core sanctuary — daily check-ins, Worry Fire, 4-4-6 breathing, and 988 support — is always free.'}
            </Text>

            {!isPremium && (
              <Pressable
                onPress={() => router.push('/paywall')}
                style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
              >
                <LinearGradient
                  colors={SANCTUARY_TOKENS.ctaGradient}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.ctaGrad}
                >
                  <Ionicons name="sparkles" size={17} color="#FFFFFF" />
                  <Text style={styles.ctaText}>Explore Soul Plus</Text>
                </LinearGradient>
              </Pressable>
            )}
          </LuminousGlass>

          <LuminousGlass radius={22} contentStyle={styles.actionsCard}>
            <Text style={styles.kicker}>BILLING & SUPPORT</Text>

            <Pressable
              onPress={handleRestore}
              disabled={restoring}
              style={({ pressed }) => [styles.rowBtn, pressed && styles.pressed]}
            >
              <Ionicons name="refresh-outline" size={20} color={SANCTUARY_TOKENS.cyan} />
              <View style={styles.flex1}>
                <Text style={styles.rowTitle}>Restore Purchases</Text>
                <Text style={styles.rowSub}>Re-sync an active App Store or Play Store plan</Text>
              </View>
              {restoring ? (
                <ActivityIndicator size="small" color={SANCTUARY_TOKENS.cyan} />
              ) : (
                <Ionicons name="chevron-forward" size={18} color={SANCTUARY_TOKENS.textMuted} />
              )}
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={() => Linking.openURL('mailto:support@soulkindred.com')}
              style={({ pressed }) => [styles.rowBtn, pressed && styles.pressed]}
            >
              <Ionicons name="mail-outline" size={20} color={SANCTUARY_TOKENS.gold} />
              <View style={styles.flex1}>
                <Text style={styles.rowTitle}>Contact Human Support</Text>
                <Text style={styles.rowSub}>support@soulkindred.com</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={SANCTUARY_TOKENS.textMuted} />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={() => router.push('/legal/terms')}
              style={({ pressed }) => [styles.rowBtn, pressed && styles.pressed]}
            >
              <Ionicons name="document-text-outline" size={20} color={SANCTUARY_TOKENS.cyanSoft} />
              <View style={styles.flex1}>
                <Text style={styles.rowTitle}>Terms & Privacy</Text>
                <Text style={styles.rowSub}>Transparent billing & cancellation terms</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={SANCTUARY_TOKENS.textMuted} />
            </Pressable>
          </LuminousGlass>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  nativeWrap: { flex: 1 },
  flex1: { flex: 1 },
  scrollContent: { paddingTop: 16 },
  container: { alignSelf: 'center', width: '100%', gap: 16 },
  maxWide: { maxWidth: 740, paddingHorizontal: 28 },
  maxMobile: { paddingHorizontal: 16 },
  statusCard: { padding: 22, gap: 14 },
  statusTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(242, 208, 130, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(242, 208, 130, 0.45)',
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
  planTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 2,
  },
  bodyText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textMuted,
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
  actionsCard: { padding: 18, gap: 10 },
  rowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 8,
  },
  rowTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  rowSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
