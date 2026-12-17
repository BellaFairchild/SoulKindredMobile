import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { BETA_PAYMENTS_ENABLED } from '@/constants/features';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import Purchases, { PurchasesPackage } from 'react-native-purchases';

import { devLog } from '@/lib/log';
import { useSubscription } from '@/context/SubscriptionContext';
import { purchasePackage, restorePurchases } from '@/services/revenuecat';
import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

type PlanChoice = 'annual' | 'monthly';

const PLUS_BENEFITS = [
  {
    icon: 'chatbubbles-outline' as const,
    title: 'Deeper Daily Conversations',
    desc: 'Expanded companion memory and higher daily reflection capacity.',
  },
  {
    icon: 'planet-outline' as const,
    title: 'All Sanctuary Worlds',
    desc: 'Unlock Starlit Sandy Beach, Reflection Lake, and Embers & Pine Forest.',
  },
  {
    icon: 'sparkles-outline' as const,
    title: 'Full Grounding Toolbox',
    desc: 'Guided 5-point EFT Tapping and 5-zone Somatic Body Scan practices.',
  },
  {
    icon: 'mic-outline' as const,
    title: 'Priority Voice & Ambient Audio',
    desc: 'Early access as companion voice & custom ambient soundscapes roll out.',
  },
];

export default function PaywallScreen() {
  return BETA_PAYMENTS_ENABLED ? <PaidPaywallScreen /> : <Redirect href="/" />;
}

function PaidPaywallScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const { isPremium, refresh } = useSubscription();
  const [selectedPlan, setSelectedPlan] = useState<PlanChoice>('annual');
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let mounted = true;
    Purchases.getOfferings()
      .then((offerings) => {
        if (!mounted) return;
        const available = offerings.current?.availablePackages ?? [];
        setPackages(available);
      })
      .catch(() => {
        // Gracefully fall back to preview pricing when native store isn't configured
      });
    return () => {
      mounted = false;
    };
  }, []);

  const annualPkg = packages.find(
    (p) => p.packageType === 'ANNUAL' || p.identifier.toLowerCase().includes('annual')
  );
  const monthlyPkg = packages.find(
    (p) => p.packageType === 'MONTHLY' || p.identifier.toLowerCase().includes('monthly')
  );

  const annualPrice = annualPkg?.product.priceString ?? '$59.99';
  const monthlyPrice = monthlyPkg?.product.priceString ?? '$7.99';

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(drawer)/(tabs)');
    }
  };

  const handleContinue = async () => {
    if (isPremium) {
      handleClose();
      return;
    }

    if (Platform.OS === 'web') {
      Alert.alert(
        'Mobile App Subscription',
        'Soul Plus subscriptions are managed securely through the Apple App Store or Google Play inside the SoulKindred mobile app.'
      );
      return;
    }

    const chosen = selectedPlan === 'annual' ? annualPkg ?? packages[0] : monthlyPkg ?? packages[0];
    if (!chosen) {
      Alert.alert(
        'Store Unavailable',
        'Subscriptions are not available in this preview build right now. Your free sanctuary remains fully open.'
      );
      return;
    }

    setBusy(true);
    try {
      const unlocked = await purchasePackage(chosen);
      await refresh();
      if (unlocked) {
        devLog('Purchase successful, unlocking Soul Plus...');
        handleClose();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Restore on Mobile',
        'Open SoulKindred on your iOS or Android device signed into the same store account to restore purchases.'
      );
      return;
    }
    setBusy(true);
    try {
      const restored = await restorePurchases();
      await refresh();
      if (restored) {
        Alert.alert('Welcome Back', 'Your Soul Plus membership has been restored.');
        handleClose();
      } else {
        Alert.alert('No Active Membership', 'We did not find an active Soul Plus subscription on this account.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="SOUL PLUS MEMBERSHIP"
        title="Deepen your sanctuary"
        accentColor={SANCTUARY_TOKENS.gold}
        onBack={handleClose}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 36 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          {/* Hero Card */}
          <LuminousGlass radius={28} showTopLightPass contentStyle={styles.heroCard}>
            <View style={styles.brandOrb}>
              <ExpoImage
                source={HOME_IMAGES.brandMark}
                style={styles.brandArt}
                contentFit="cover"
              />
            </View>
            <View style={styles.heroPill}>
              <Ionicons name="sparkles" size={13} color={SANCTUARY_TOKENS.gold} />
              <Text style={styles.heroPillText}>
                {isPremium ? 'ACTIVE MEMBER' : 'TRANSPARENT · CANCEL ANYTIME'}
              </Text>
            </View>
            <Text style={styles.heroTitle}>
              More space to breathe, reflect, and grow<Text style={{ color: SANCTUARY_TOKENS.gold }}>.</Text>
            </Text>
            <Text style={styles.heroSub}>
              Soul Plus supports our independent sanctuary while unlocking every world, guided
              grounding practice, and expanded companion reflection.
            </Text>
          </LuminousGlass>

          {/* Plan Selector */}
          <View style={[styles.planRow, isWide && styles.planRowWide]}>
            <Pressable
              onPress={() => setSelectedPlan('annual')}
              style={({ pressed }) => [styles.planWrap, pressed && styles.pressed]}
            >
              <LuminousGlass
                radius={22}
                strongBorder={selectedPlan === 'annual'}
                showTopLightPass={selectedPlan === 'annual'}
                style={[styles.planCard, selectedPlan === 'annual' && styles.planCardActive]}
                contentStyle={styles.planCardContent}
              >
                <View style={styles.planTopRow}>
                  <Text style={styles.planName}>Annual Sanctuary</Text>
                  <View style={styles.saveBadge}>
                    <Text style={styles.saveBadgeText}>SAVE 37%</Text>
                  </View>
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.priceAmount}>{annualPrice}</Text>
                  <Text style={styles.pricePeriod}>/ year</Text>
                </View>
                <Text style={styles.planNote}>About $5.00/mo billed annually. Cancel anytime.</Text>
              </LuminousGlass>
            </Pressable>

            <Pressable
              onPress={() => setSelectedPlan('monthly')}
              style={({ pressed }) => [styles.planWrap, pressed && styles.pressed]}
            >
              <LuminousGlass
                radius={22}
                strongBorder={selectedPlan === 'monthly'}
                showTopLightPass={selectedPlan === 'monthly'}
                style={[styles.planCard, selectedPlan === 'monthly' && styles.planCardActive]}
                contentStyle={styles.planCardContent}
              >
                <View style={styles.planTopRow}>
                  <Text style={styles.planName}>Monthly Sanctuary</Text>
                  {selectedPlan === 'monthly' && (
                    <Ionicons name="checkmark-circle" size={20} color={SANCTUARY_TOKENS.cyan} />
                  )}
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.priceAmount}>{monthlyPrice}</Text>
                  <Text style={styles.pricePeriod}>/ month</Text>
                </View>
                <Text style={styles.planNote}>Flexible month-to-month support. Cancel anytime.</Text>
              </LuminousGlass>
            </Pressable>
          </View>

          {/* Benefits List */}
          <LuminousGlass radius={24} contentStyle={styles.benefitsCard}>
            <Text style={styles.sectionKicker}>INCLUDED WITH SOUL PLUS</Text>
            <View style={styles.benefitsList}>
              {PLUS_BENEFITS.map((b) => (
                <View key={b.title} style={styles.benefitRow}>
                  <View style={styles.benefitIcon}>
                    <Ionicons name={b.icon} size={19} color={SANCTUARY_TOKENS.cyanBright} />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={styles.benefitTitle}>{b.title}</Text>
                    <Text style={styles.benefitDesc}>{b.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </LuminousGlass>

          {/* Always Free Promise */}
          <LuminousGlass radius={20} contentStyle={styles.promiseCard}>
            <Ionicons name="heart-outline" size={20} color="#5EEAD4" />
            <Text style={styles.promiseText}>
              <Text style={styles.promiseBold}>Always Free Promise: </Text>
              24/7 crisis support (988), 4-4-6 rhythmic breathing, Worry Fire, daily check-ins, and
              private journaling remain free forever.
            </Text>
          </LuminousGlass>

          {/* Primary CTA */}
          <Pressable
            onPress={handleContinue}
            disabled={busy}
            style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
          >
            <LinearGradient
              colors={SANCTUARY_TOKENS.ctaGradient}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.ctaGrad}
            >
              {busy ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="sparkles" size={18} color="#FFFFFF" />
                  <Text style={styles.ctaText}>
                    {isPremium
                      ? 'You Have Soul Plus'
                      : `Continue with ${selectedPlan === 'annual' ? 'Annual' : 'Monthly'}`}
                  </Text>
                </>
              )}
            </LinearGradient>
          </Pressable>

          {/* Footer Links */}
          <View style={styles.footerLinks}>
            <Pressable onPress={handleRestore} hitSlop={8}>
              <Text style={styles.footerLink}>Restore Purchases</Text>
            </Pressable>
            <Text style={styles.footerDot}>·</Text>
            <Pressable onPress={() => router.push('/legal/terms')} hitSlop={8}>
              <Text style={styles.footerLink}>Terms</Text>
            </Pressable>
            <Text style={styles.footerDot}>·</Text>
            <Pressable onPress={() => router.push('/legal/privacy')} hitSlop={8}>
              <Text style={styles.footerLink}>Privacy</Text>
            </Pressable>
          </View>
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
  maxWide: { maxWidth: 820, paddingHorizontal: 28 },
  maxMobile: { paddingHorizontal: 16 },
  heroCard: { padding: 24, alignItems: 'center', gap: 10 },
  brandOrb: {
    width: 64,
    height: 64,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(242, 208, 130, 0.6)',
    backgroundColor: 'rgba(16, 35, 70, 0.9)',
  },
  brandArt: { width: '100%', height: '100%' },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(242, 208, 130, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(242, 208, 130, 0.45)',
  },
  heroPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.3,
    color: SANCTUARY_TOKENS.gold,
  },
  heroTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 28,
    lineHeight: 35,
    color: SANCTUARY_TOKENS.textPrimary,
    textAlign: 'center',
  },
  heroSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
    maxWidth: 540,
  },
  planRow: { gap: 12 },
  planRowWide: { flexDirection: 'row' },
  planWrap: { flex: 1 },
  planCard: { width: '100%' },
  planCardActive: {
    ...Platform.select({
      web: { boxShadow: '0px 0px 26px 0px rgba(92, 235, 255, 0.35)' } as any,
      ios: {
        shadowColor: '#5CEBFF',
        shadowOpacity: 0.38,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 0 },
      },
    }),
  },
  planCardContent: { padding: 18, gap: 8 },
  planTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planName: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  saveBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(242, 208, 130, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(242, 208, 130, 0.55)',
  },
  saveBadgeText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1,
    color: SANCTUARY_TOKENS.gold,
  },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  priceAmount: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 30,
    color: '#FFFFFF',
  },
  pricePeriod: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '600',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textMuted,
  },
  planNote: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    lineHeight: 17,
    color: SANCTUARY_TOKENS.textMuted,
  },
  benefitsCard: { padding: 20, gap: 14 },
  sectionKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.5,
    color: SANCTUARY_TOKENS.cyan,
  },
  benefitsList: { gap: 14 },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  benefitIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  benefitDesc: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  promiseCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
  },
  promiseText: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: '#D7E9F7',
  },
  promiseBold: { fontWeight: '800', color: '#5EEAD4' },
  ctaWrap: {
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
  },
  ctaGrad: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  ctaText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: '#FFFFFF',
  },
  footerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  footerLink: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  footerDot: { color: SANCTUARY_TOKENS.textMuted },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
});
