import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useAppStore } from '@/state/store';
import { VOICE_ENABLED } from '@/constants/features';
import { HOME_IMAGES, HOME_SVG_ICONS } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuaryTopHeader, SANCTUARY_HEADER_HEIGHT } from '@/components/home/SanctuaryTopHeader';

export default function CompanionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const {
    companionName,
    companionAge,
    companionGender,
    companionTraits,
    companionIntensity,
    companionVoiceId,
    currentSceneId,
    daysTogether,
  } = useAppStore();

  const resolvedCompanion =
    companionName && companionName.trim().length > 0 && companionName !== 'Soul Kindred'
      ? companionName
      : 'Aria';

  const traitList =
    companionTraits && companionTraits.length > 0
      ? companionTraits
      : ['Empathetic', 'Supportive'];

  const formattedTraits = traitList
    .map((t) => t.charAt(0).toUpperCase() + t.slice(1))
    .join(' · ');

  const settingCards = [
    {
      id: 'identity',
      kicker: 'WHO THEY ARE',
      title: 'Identity',
      subtitle: `${resolvedCompanion} · ${companionAge || 'Timeless'} · ${companionGender || 'Non-binary'}`,
      icon: 'person-outline' as const,
      route: '/settings/identity' as const,
    },
    {
      id: 'personality',
      kicker: 'HOW THEY SPEAK',
      title: 'Personality & Tone',
      subtitle: `${formattedTraits} · Warmth ${companionIntensity}%`,
      icon: 'sparkles-outline' as const,
      route: '/settings/personality' as const,
    },
    {
      id: 'voice',
      kicker: VOICE_ENABLED ? 'SPOKEN VOICE' : 'COMING SOON IN BETA',
      title: 'Voice',
      subtitle: VOICE_ENABLED
        ? companionVoiceId
          ? 'Custom voice selected'
          : 'Choose a companion voice'
        : 'Text chat is active now; spoken voice arrives after beta',
      icon: 'mic-outline' as const,
      route: '/settings/voice' as const,
    },
    {
      id: 'environment',
      kicker: 'ATMOSPHERE',
      title: 'Environment & Mood',
      subtitle: `Current sanctuary: ${currentSceneId || 'Twilight at the Cabin'}`,
      icon: 'earth-outline' as const,
      route: '/settings/environment' as const,
    },
    {
      id: 'outfit',
      kicker: 'APPEARANCE',
      title: 'Avatar & Outfit Studio',
      subtitle: 'Customize look & wardrobe in Ready Player Me',
      icon: 'shirt-outline' as const,
      route: '/avatar/outfit' as const,
    },
    {
      id: 'worlds',
      kicker: 'PLACES TO MEET',
      title: 'Kindred Worlds',
      subtitle: 'Explore Reflection Lake, Worry Fire & Sandy Beach',
      icon: 'compass-outline' as const,
      route: '/(drawer)/scenes' as const,
    },
  ] as const;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuaryTopHeader />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + SANCTUARY_HEADER_HEIGHT + (isWide ? 28 : 18),
            paddingBottom: insets.bottom + 48,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={isWide ? styles.maxContentWide : styles.maxContentMobile}>
          {/* Header */}
          <View style={styles.headerBlock}>
            <View style={styles.eyebrowRow}>
              <ExpoImage
                source={HOME_SVG_ICONS.heart.source}
                style={{ width: 20, height: 20 }}
                contentFit="contain"
              />
              <Text style={styles.eyebrowText}>COMPANION SETTINGS</Text>
            </View>
            <Text style={[styles.pageTitle, !isWide && styles.pageTitleMobile]}>
              Shape your companion<Text style={styles.cyanAccent}>.</Text>
            </Text>
            <Text style={styles.pageSub}>
              Personalize how {resolvedCompanion} listens, speaks, and meets you in your sanctuary.
            </Text>
          </View>

          {/* 2-Column Layout on Wide / Stacked on Mobile */}
          <View style={[styles.layoutGrid, isWide ? styles.layoutWide : styles.layoutStacked]}>
            {/* Left: Companion Profile Hero Card */}
            <LuminousGlass
              radius={26}
              showTopLightPass
              strongBorder
              style={isWide ? styles.heroColWide : styles.heroColMobile}
            >
              {/* Atmospheric Header Strip */}
              <View style={styles.bannerWrap}>
                <ExpoImage
                  source={HOME_IMAGES.sanctuaryCabin}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
                <LinearGradient
                  colors={['rgba(7, 14, 32, 0.25)', 'rgba(10, 20, 44, 0.96)']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.daysBadge}>
                  <Text style={styles.daysBadgeText}>{daysTogether} DAYS TOGETHER</Text>
                </View>
              </View>

              <View style={styles.heroBody}>
                <View style={styles.avatarRing}>
                  <ExpoImage
                    source={HOME_IMAGES.companionAvatar}
                    style={styles.avatarImg}
                    contentFit="cover"
                  />
                </View>

                <Text style={styles.companionKicker}>YOUR COMPANION</Text>
                <Text style={styles.companionName}>
                  {resolvedCompanion}
                  <Text style={styles.cyanAccent}>.</Text>
                </Text>
                <Text style={styles.companionMeta}>
                  {companionAge || 'Timeless'} · {companionGender || 'Non-binary'}
                </Text>

                {/* Active Trait Pills */}
                <View style={styles.traitRow}>
                  {traitList.map((trait) => (
                    <View key={trait} style={styles.traitPill}>
                      <Text style={styles.traitText}>
                        {trait.charAt(0).toUpperCase() + trait.slice(1)}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Primary Talk CTA */}
                <Pressable
                  onPress={() => router.push('/(drawer)/(tabs)/chat')}
                  accessibilityRole="button"
                  accessibilityLabel={`Talk with ${resolvedCompanion}`}
                  style={({ pressed }) => [styles.primaryCtaWrap, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={SANCTUARY_TOKENS.ctaGradient}
                    locations={[0.06, 0.48, 0.94]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.primaryCta}
                  >
                    <Text style={styles.primaryCtaText}>Talk with {resolvedCompanion}</Text>
                    <ExpoImage
                      source={HOME_SVG_ICONS.arrowWhite.source}
                      style={{ width: 20, height: 20 }}
                      contentFit="contain"
                    />
                  </LinearGradient>
                </Pressable>

                {/* Secondary Outfit Button */}
                <Pressable
                  onPress={() => router.push('/avatar/outfit')}
                  accessibilityRole="button"
                  accessibilityLabel="Change outfit or avatar"
                  style={({ pressed }) => [styles.secondaryCta, pressed && styles.pressed]}
                >
                  <Ionicons name="sparkles-outline" size={16} color={SANCTUARY_TOKENS.cyanSoft} />
                  <Text style={styles.secondaryCtaText}>Customize Avatar</Text>
                </Pressable>
              </View>
            </LuminousGlass>

            {/* Right: Settings Grid */}
            <View style={styles.settingsCol}>
              {settingCards.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => router.push(item.route)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}. ${item.subtitle}`}
                  style={({ pressed }) => [pressed && styles.pressed]}
                >
                  <LuminousGlass radius={20} contentStyle={styles.settingCardContent}>
                    <View style={styles.settingIconBox}>
                      <Ionicons name={item.icon} size={22} color={SANCTUARY_TOKENS.cyan} />
                    </View>
                    <View style={styles.settingTextCol}>
                      <Text style={styles.settingKicker}>{item.kicker}</Text>
                      <Text style={styles.settingTitle}>{item.title}</Text>
                      <Text style={styles.settingSub} numberOfLines={2}>
                        {item.subtitle}
                      </Text>
                    </View>
                    <ExpoImage
                      source={HOME_SVG_ICONS.chevronRight.source}
                      style={{ width: 20, height: 20 }}
                      contentFit="contain"
                    />
                  </LuminousGlass>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  maxContentWide: {
    maxWidth: 1232,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 28,
  },
  maxContentMobile: {
    width: '100%',
    paddingHorizontal: 16,
  },
  headerBlock: {
    marginBottom: 24,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyebrowText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 2,
    color: SANCTUARY_TOKENS.cyan,
  },
  pageTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1.2,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 6,
  },
  pageTitleMobile: {
    fontSize: 31,
    lineHeight: 37,
  },
  cyanAccent: {
    color: SANCTUARY_TOKENS.cyan,
  },
  pageSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 22,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 6,
  },
  layoutGrid: {
    gap: 20,
  },
  layoutWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  layoutStacked: {
    flexDirection: 'column',
  },
  heroColWide: {
    width: 360,
  },
  heroColMobile: {
    width: '100%',
  },
  bannerWrap: {
    height: 112,
    width: '100%',
    padding: 14,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    overflow: 'hidden',
  },
  daysBadge: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(10, 24, 52, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.5)',
  },
  daysBadgeText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.1,
    color: '#E8FAFF',
  },
  heroBody: {
    paddingHorizontal: 22,
    paddingBottom: 24,
    alignItems: 'center',
    marginTop: -46,
  },
  avatarRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2.5,
    borderColor: 'rgba(103, 243, 255, 0.8)',
    backgroundColor: '#0E1B38',
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0px 0px 24px 0px rgba(82, 235, 255, 0.6)',
      } as any,
    }),
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  companionKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.6,
    color: SANCTUARY_TOKENS.cyan,
    marginTop: 14,
  },
  companionName: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 34,
    lineHeight: 40,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 2,
  },
  companionMeta: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  traitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  traitPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.35)',
  },
  traitText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 12,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  primaryCtaWrap: {
    width: '100%',
    marginTop: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
    overflow: 'hidden',
  },
  primaryCta: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryCtaText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: '#FFFFFF',
  },
  secondaryCta: {
    width: '100%',
    marginTop: 10,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.3)',
    backgroundColor: 'rgba(16, 35, 70, 0.65)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryCtaText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  settingsCol: {
    flex: 1,
    gap: 12,
  },
  settingCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  settingIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(21, 43, 84, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.34)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTextCol: {
    flex: 1,
  },
  settingKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.4,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  settingTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 21,
    lineHeight: 27,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 2,
  },
  settingSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
