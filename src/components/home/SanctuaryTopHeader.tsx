import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useNavigation, useRouter } from 'expo-router';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuroraAccountData } from '@/hooks/useAuroraAccountData';
import { HOME_IMAGES, HOME_EMOJIS, HOME_SVG_ICONS } from './SanctuaryAssets';
import {
  LuminousGlass,
  AuroraHairline,
  SANCTUARY_TOKENS,
  SANCTUARY_FONTS,
} from './LuminousSurface';

export const SANCTUARY_HEADER_HEIGHT = 76;

type SanctuarySubHeaderProps = {
  kicker: string;
  title: string;
  accentColor?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
};

export function SanctuarySubHeader({
  kicker,
  title,
  accentColor = SANCTUARY_TOKENS.cyan,
  onBack,
  rightSlot,
}: SanctuarySubHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(drawer)/companion');
    }
  };

  return (
    <View style={[styles.subHeaderShell, { paddingTop: insets.top + 10 }]}>
      <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={styles.headerBackdrop} />
      <AuroraHairline style={styles.headerTopHairline} />

      <View
        style={[
          styles.subHeaderInner,
          isWide ? styles.maxContentWide : styles.maxContentMobile,
        ]}
      >
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <LuminousGlass radius={12} style={styles.subBackBtn} contentStyle={styles.centerFill}>
            <Text style={styles.backChevron}>‹</Text>
          </LuminousGlass>
        </Pressable>

        <View style={styles.subCenter}>
          <Text style={[styles.subKicker, { color: accentColor }]}>{kicker}</Text>
          <Text style={styles.subTitle} numberOfLines={1}>
            {title}
            <Text style={{ color: accentColor }}>.</Text>
          </Text>
        </View>

        <View style={styles.subRight}>{rightSlot ?? <View style={{ width: 44 }} />}</View>
      </View>

      <AuroraHairline style={styles.headerBottomHairline} />
    </View>
  );
}

export function SanctuaryTopHeader() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { hub } = useAuroraAccountData();
  const sparks = hub?.wallet.balance ?? '—';

  const isWide = width >= 900;
  const isCompactPhone = width < 390;

  return (
    <View style={[styles.headerShell, { paddingTop: insets.top }]}>
      <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={styles.headerBackdrop} />
      <AuroraHairline style={styles.headerTopHairline} />

      <View
        style={[
          styles.headerInner,
          isWide ? styles.maxContentWide : styles.maxContentMobile,
        ]}
      >
        {/* Left: Menu + Brand */}
        <View style={styles.headerGroup}>
          <Pressable
            onPress={() => navigation.openDrawer()}
            accessibilityRole="button"
            accessibilityLabel="Open menu"
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <LuminousGlass radius={12} style={styles.iconBtn48} contentStyle={styles.centerFill}>
              <ExpoImage
                source={HOME_SVG_ICONS.menu.source}
                style={{ width: HOME_SVG_ICONS.menu.width, height: HOME_SVG_ICONS.menu.height }}
                contentFit="contain"
              />
            </LuminousGlass>
          </Pressable>

          <Pressable
            onPress={() => router.replace('/(drawer)/(tabs)')}
            accessibilityRole="button"
            accessibilityLabel="SoulKindred Home"
            style={({ pressed }) => [styles.brandBtn, pressed && styles.pressed]}
          >
            <View style={styles.brandBadge}>
              <LinearGradient
                colors={['#1B3E78', '#142D5B', '#0D1B3D']}
                start={{ x: 0.2, y: 0.1 }}
                end={{ x: 0.8, y: 0.9 }}
                style={StyleSheet.absoluteFill}
              />
              <ExpoImage
                source={HOME_IMAGES.brandMark}
                style={styles.brandArt}
                contentFit="cover"
              />
            </View>
            <Text
              style={[styles.brandWordmark, isCompactPhone && styles.brandWordmarkCompact]}
              numberOfLines={1}
            >
              SoulKindred<Text style={styles.cyanAccent}>.</Text>
            </Text>
          </Pressable>
        </View>

        {/* Right: Sparks + Bell + Companion Avatar */}
        <View style={[styles.headerGroup, isCompactPhone && { gap: 8 }]}>
          <Pressable
            onPress={() =>
              Alert.alert(
                `${sparks} Kindred Sparks`,
                'Earned through eligible completed Journey activities. Spend them in the Kindred Boutique.'
              )
            }
            accessibilityRole="button"
            accessibilityLabel={`${sparks} Kindred Sparks`}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <LuminousGlass
              radius={16}
              style={[styles.sparksPill, isCompactPhone && styles.sparksPillCompact]}
              contentStyle={styles.sparksPillContent}
            >
              <ExpoImage
                source={HOME_EMOJIS.spark}
                style={{ width: 22, height: 22 }}
                contentFit="contain"
              />
              <Text style={styles.sparksCount}>{sparks}</Text>
              {!isCompactPhone && <Text style={styles.sparksLabel}>Sparks</Text>}
            </LuminousGlass>
          </Pressable>

          <Pressable
            onPress={() =>
              Alert.alert(
                'Calm Notifications',
                'No urgent alerts. Your sanctuary is quiet and waiting whenever you need a moment.'
              )
            }
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <LuminousGlass radius={12} style={styles.iconBtn48} contentStyle={styles.centerFill}>
              <ExpoImage
                source={HOME_EMOJIS.bell}
                style={{ width: 34, height: 34 }}
                contentFit="contain"
              />
            </LuminousGlass>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(drawer)/companion')}
            accessibilityRole="button"
            accessibilityLabel="Companion profile"
            style={({ pressed }) => [styles.avatarRing, pressed && styles.pressed]}
          >
            <ExpoImage
              source={HOME_IMAGES.companionAvatar}
              style={styles.avatarImage}
              contentFit="cover"
            />
          </Pressable>
        </View>
      </View>

      <AuroraHairline style={styles.headerBottomHairline} />
    </View>
  );
}

const styles = StyleSheet.create({
  headerShell: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    ...Platform.select({
      ios: {
        shadowColor: '#38D7FF',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 20,
      },
      android: {
        elevation: 12,
      },
      web: {
        boxShadow: '0px 6px 28px 0px rgba(56, 215, 255, 0.42)',
      } as any,
    }),
  },
  headerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: SANCTUARY_TOKENS.headerBg,
  },
  headerTopHairline: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    width: undefined,
  },
  headerBottomHairline: {
    width: '100%',
  },
  headerInner: {
    height: SANCTUARY_HEADER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'center',
    width: '100%',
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
  headerGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn48: {
    width: 48,
    height: 48,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
  },
  brandBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.53)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  brandArt: {
    width: 36,
    height: 36,
  },
  brandWordmark: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 27,
    letterSpacing: -0.65,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  brandWordmarkCompact: {
    fontSize: 21,
  },
  cyanAccent: {
    color: SANCTUARY_TOKENS.cyan,
  },
  sparksPill: {
    height: 48,
  },
  sparksPillCompact: {
    height: 44,
  },
  sparksPillContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
  sparksCount: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: SANCTUARY_TOKENS.gold,
  },
  sparksLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: SANCTUARY_TOKENS.gold,
  },
  avatarRing: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(21, 43, 84, 0.7)',
    borderWidth: 1.5,
    borderColor: 'rgba(103, 243, 255, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#52EBFF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.65,
        shadowRadius: 12,
      },
      web: {
        boxShadow: '0px 0px 18px 0px rgba(82, 235, 255, 0.7)',
      } as any,
    }),
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.985 }],
  },
  subHeaderShell: {
    width: '100%',
    zIndex: 40,
  },
  subHeaderInner: {
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'center',
    width: '100%',
    paddingBottom: 8,
  },
  subBackBtn: {
    width: 44,
    height: 44,
  },
  backChevron: {
    fontSize: 28,
    lineHeight: 30,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: -2,
  },
  subCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  subKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.8,
  },
  subTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 21,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 1,
  },
  subRight: {
    minWidth: 44,
    alignItems: 'flex-end',
  },
});
