import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { useSubscription } from '@/context/SubscriptionContext';
import { useSoulKindred, EnvironmentKey } from '@/state/useSoulKindred';
import { useAppStore } from '@/state/store';
import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

type EnvironmentOption = {
  id: EnvironmentKey;
  sceneId: string;
  name: string;
  subtitle: string;
  ambientLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  image: number;
  locked: boolean;
};

const ENVIRONMENTS: EnvironmentOption[] = [
  {
    id: 'cabin',
    sceneId: 'cabin',
    name: 'Cozy Log Cabin',
    subtitle: 'Crackling hearth, warm timber, and quiet starlight outside.',
    ambientLabel: 'Soft fireplace & distant wind',
    icon: 'home-outline',
    image: HOME_IMAGES.sanctuaryCabin,
    locked: false,
  },
  {
    id: 'beach',
    sceneId: 'beach',
    name: 'Starlit Sandy Beach',
    subtitle: 'Gentle moonlit waves rolling onto a peaceful cove.',
    ambientLabel: 'Night surf & coastal breeze',
    icon: 'water-outline',
    image: HOME_IMAGES.worldSandyBeach,
    locked: true,
  },
  {
    id: 'patio',
    sceneId: 'lake',
    name: 'Reflection Lake',
    subtitle: 'Still mirror waters beneath a calm northern aurora.',
    ambientLabel: 'Still water & night crickets',
    icon: 'leaf-outline',
    image: HOME_IMAGES.worldReflectionLake,
    locked: true,
  },
  {
    id: 'camping',
    sceneId: 'campfire',
    name: 'Embers & Pine Forest',
    subtitle: 'A glowing clearing for letting go beneath tall pines.',
    ambientLabel: 'Warm embers & forest air',
    icon: 'flame-outline',
    image: HOME_IMAGES.worldWorryFire,
    locked: true,
  },
];

export default function EnvironmentScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const { isPremium } = useSubscription();
  const { environment, setEnvironment, theme: appTheme, setTheme: setAppTheme } =
    useSoulKindred();
  const { ambienceEnabled, setAmbienceEnabled, setCurrentSceneId } = useAppStore();

  const handleSelectEnv = (env: EnvironmentOption) => {
    if (env.locked && !isPremium) {
      router.push('/paywall');
      return;
    }
    setEnvironment(env.id);
    setCurrentSceneId(env.sceneId);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="SANCTUARY ATMOSPHERE"
        title="Environment & mood"
        accentColor={SANCTUARY_TOKENS.gold}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 48 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          {/* Time of Day Card */}
          <LuminousGlass radius={24} showTopLightPass contentStyle={styles.sectionCard}>
            <Text style={styles.sectionKicker}>TIME OF DAY</Text>
            <Text style={styles.sectionSub}>
              Choose the lighting tone for your sanctuary backdrop.
            </Text>

            <View style={styles.timeRow}>
              <Pressable
                onPress={() => setAppTheme('day')}
                style={({ pressed }) => [
                  styles.timeBtn,
                  appTheme === 'day' && styles.timeBtnDayActive,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.timeIconWrap,
                    appTheme === 'day' && {
                      backgroundColor: 'rgba(242, 208, 130, 0.24)',
                      borderColor: 'rgba(242, 208, 130, 0.7)',
                    },
                  ]}
                >
                  <Ionicons
                    name="sunny"
                    size={22}
                    color={appTheme === 'day' ? SANCTUARY_TOKENS.gold : SANCTUARY_TOKENS.textMuted}
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.timeTitle}>Golden Dawn</Text>
                  <Text style={styles.timeDesc}>Warm morning glow</Text>
                </View>
                {appTheme === 'day' && (
                  <Ionicons name="checkmark-circle" size={22} color={SANCTUARY_TOKENS.gold} />
                )}
              </Pressable>

              <Pressable
                onPress={() => setAppTheme('night')}
                style={({ pressed }) => [
                  styles.timeBtn,
                  appTheme === 'night' && styles.timeBtnNightActive,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.timeIconWrap,
                    appTheme === 'night' && {
                      backgroundColor: 'rgba(92, 235, 255, 0.2)',
                      borderColor: 'rgba(92, 235, 255, 0.7)',
                    },
                  ]}
                >
                  <Ionicons
                    name="moon"
                    size={21}
                    color={appTheme === 'night' ? SANCTUARY_TOKENS.cyan : SANCTUARY_TOKENS.textMuted}
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.timeTitle}>Midnight Aurora</Text>
                  <Text style={styles.timeDesc}>Deep starry calm</Text>
                </View>
                {appTheme === 'night' && (
                  <Ionicons name="checkmark-circle" size={22} color={SANCTUARY_TOKENS.cyan} />
                )}
              </Pressable>
            </View>
          </LuminousGlass>

          {/* Ambient Soundscape Toggle */}
          <Pressable
            onPress={() => setAmbienceEnabled(!ambienceEnabled)}
            accessibilityRole="switch"
            accessibilityState={{ checked: ambienceEnabled }}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <LuminousGlass
              radius={22}
              strongBorder={ambienceEnabled}
              contentStyle={styles.ambienceRow}
            >
              <View
                style={[
                  styles.ambienceIcon,
                  ambienceEnabled && styles.ambienceIconActive,
                ]}
              >
                <Ionicons
                  name={ambienceEnabled ? 'volume-high-outline' : 'volume-mute-outline'}
                  size={22}
                  color={ambienceEnabled ? SANCTUARY_TOKENS.cyanBright : SANCTUARY_TOKENS.textMuted}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.ambienceTitle}>Ambient Soundscape</Text>
                <Text style={styles.ambienceDesc}>
                  {ambienceEnabled
                    ? 'Gentle sanctuary audio plays softly in the background.'
                    : 'Currently muted. Tap to enable calming background ambience.'}
                </Text>
              </View>
              <View
                style={[
                  styles.switchTrack,
                  ambienceEnabled && styles.switchTrackOn,
                ]}
              >
                <View
                  style={[
                    styles.switchThumb,
                    ambienceEnabled && styles.switchThumbOn,
                  ]}
                />
              </View>
            </LuminousGlass>
          </Pressable>

          {/* Sanctuary Worlds Grid */}
          <View style={styles.worldsHeader}>
            <View>
              <Text style={styles.sectionKicker}>SANCTUARY SPACES</Text>
              <Text style={styles.worldsTitle}>
                Where shall we meet<Text style={{ color: SANCTUARY_TOKENS.gold }}>?</Text>
              </Text>
            </View>
            {!isPremium && (
              <Pressable
                onPress={() => router.push('/paywall')}
                style={({ pressed }) => [styles.plusPill, pressed && styles.pressed]}
              >
                <Ionicons name="sparkles" size={13} color={SANCTUARY_TOKENS.gold} />
                <Text style={styles.plusPillText}>Soul Plus</Text>
              </Pressable>
            )}
          </View>

          <View style={[styles.grid, isWide && styles.gridWide]}>
            {ENVIRONMENTS.map((env) => {
              const isActive = environment === env.id;
              const isLockedState = env.locked && !isPremium;

              return (
                <Pressable
                  key={env.id}
                  onPress={() => handleSelectEnv(env)}
                  accessibilityRole="button"
                  accessibilityLabel={`${env.name}${isLockedState ? ', Soul Plus' : ''}`}
                  style={({ pressed }) => [
                    styles.worldCardWrap,
                    isWide && styles.worldCardWrapWide,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.worldCard,
                      isActive && styles.worldCardActive,
                    ]}
                  >
                    <ExpoImage
                      source={env.image}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                    />
                    <LinearGradient
                      colors={[
                        'rgba(7, 14, 32, 0.16)',
                        'rgba(7, 14, 32, 0.56)',
                        'rgba(6, 12, 27, 0.94)',
                      ]}
                      locations={[0, 0.48, 1]}
                      style={StyleSheet.absoluteFill}
                    />

                    {/* Top Badge Row */}
                    <View style={styles.cardTopRow}>
                      <View style={styles.iconPill}>
                        <Ionicons name={env.icon} size={16} color={SANCTUARY_TOKENS.cyanSoft} />
                      </View>

                      {isActive ? (
                        <View style={styles.activeBadge}>
                          <Ionicons
                            name="checkmark-circle"
                            size={15}
                            color={SANCTUARY_TOKENS.cyanBright}
                          />
                          <Text style={styles.activeBadgeText}>ACTIVE</Text>
                        </View>
                      ) : isLockedState ? (
                        <View style={styles.lockedBadge}>
                          <Ionicons name="sparkles" size={12} color={SANCTUARY_TOKENS.gold} />
                          <Text style={styles.lockedBadgeText}>SOUL PLUS</Text>
                        </View>
                      ) : null}
                    </View>

                    {/* Bottom Info */}
                    <View style={styles.cardBottom}>
                      <Text style={styles.worldName}>{env.name}</Text>
                      <Text style={styles.worldSub} numberOfLines={2}>
                        {env.subtitle}
                      </Text>
                      <View style={styles.ambientRow}>
                        <Ionicons
                          name="musical-notes-outline"
                          size={12}
                          color={SANCTUARY_TOKENS.cyanSoft}
                        />
                        <Text style={styles.ambientText}>{env.ambientLabel}</Text>
                      </View>
                    </View>
                  </View>
                </Pressable>
              );
            })}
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
  flex1: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 16,
  },
  container: {
    alignSelf: 'center',
    width: '100%',
    gap: 18,
  },
  maxWide: {
    maxWidth: 920,
    paddingHorizontal: 28,
  },
  maxMobile: {
    paddingHorizontal: 16,
  },
  sectionCard: {
    padding: 20,
  },
  sectionKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.6,
    color: SANCTUARY_TOKENS.cyan,
  },
  sectionSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 4,
    marginBottom: 16,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  timeBtn: {
    flex: 1,
    minWidth: 145,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(8, 17, 38, 0.72)',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.22)',
  },
  timeBtnDayActive: {
    backgroundColor: 'rgba(242, 208, 130, 0.12)',
    borderColor: 'rgba(242, 208, 130, 0.78)',
  },
  timeBtnNightActive: {
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
    borderColor: 'rgba(92, 235, 255, 0.78)',
  },
  timeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  timeDesc: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 1,
  },
  ambienceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
  },
  ambienceIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ambienceIconActive: {
    backgroundColor: 'rgba(92, 235, 255, 0.16)',
    borderColor: 'rgba(92, 235, 255, 0.6)',
  },
  ambienceTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  ambienceDesc: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    lineHeight: 17,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  switchTrack: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
    padding: 3,
    justifyContent: 'center',
  },
  switchTrackOn: {
    backgroundColor: 'rgba(11, 141, 181, 0.72)',
    borderColor: SANCTUARY_TOKENS.cyanBright,
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#A6CAE2',
    transform: [{ translateX: 0 }],
  },
  switchThumbOn: {
    backgroundColor: '#FFFFFF',
    transform: [{ translateX: 22 }],
  },
  worldsHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginTop: 4,
  },
  worldsTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 2,
  },
  plusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(242, 208, 130, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(242, 208, 130, 0.5)',
  },
  plusPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    color: SANCTUARY_TOKENS.gold,
  },
  grid: {
    gap: 14,
  },
  gridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  worldCardWrap: {
    width: '100%',
  },
  worldCardWrapWide: {
    width: '48.8%',
  },
  worldCard: {
    height: 205,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.32)',
    justifyContent: 'space-between',
    padding: 16,
  },
  worldCardActive: {
    borderColor: SANCTUARY_TOKENS.cyanBright,
    borderWidth: 2,
    ...Platform.select({
      web: {
        boxShadow: '0px 0px 26px 0px rgba(92, 235, 255, 0.42)',
      } as any,
      ios: {
        shadowColor: '#5CEBFF',
        shadowOpacity: 0.45,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 0 },
      },
    }),
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconPill: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(8, 17, 38, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(8, 22, 48, 0.85)',
    borderWidth: 1,
    borderColor: SANCTUARY_TOKENS.cyanBright,
  },
  activeBadgeText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1.1,
    color: SANCTUARY_TOKENS.cyanBright,
  },
  lockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(18, 24, 44, 0.84)',
    borderWidth: 1,
    borderColor: 'rgba(242, 208, 130, 0.55)',
  },
  lockedBadgeText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1.1,
    color: SANCTUARY_TOKENS.gold,
  },
  cardBottom: {
    gap: 4,
  },
  worldName: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    color: '#FFFFFF',
  },
  worldSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(235, 245, 255, 0.86)',
  },
  ambientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  ambientText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 11,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.985 }],
  },
});
