import React from 'react';
import { View, Pressable, Text, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Image as ExpoImage } from 'expo-image';
import Svg, { Defs, RadialGradient, Circle, Stop } from 'react-native-svg';

import { NAV_3D_ICONS } from '@/components/home/SanctuaryAssets';
import { SANCTUARY_FONTS, SANCTUARY_TOKENS } from '@/components/home/LuminousSurface';
import { TAB_BAR_HEIGHT } from '@/constants/layout';

type SanctuaryTabKey = 'index' | 'journal' | 'chat' | 'wellness';

const TABS: Array<{
  key: SanctuaryTabKey;
  label: string;
  icon: number;
}> = [
  { key: 'index', label: 'Home', icon: NAV_3D_ICONS.home },
  { key: 'journal', label: 'Journal', icon: NAV_3D_ICONS.journal },
  { key: 'chat', label: 'Chat', icon: NAV_3D_ICONS.chat },
  { key: 'wellness', label: 'Wellness', icon: NAV_3D_ICONS.wellness },
];

function ActiveOrb({ size }: { size: number }) {
  return (
    <View pointerEvents="none" style={[styles.orbShell, { width: size, height: size, borderRadius: size / 2 }]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="skNavOrb" cx="38%" cy="30%" r="75%">
            <Stop offset="0%" stopColor="#5CEBFF" stopOpacity="0.96" />
            <Stop offset="48%" stopColor="#A78BFA" stopOpacity="0.96" />
            <Stop offset="100%" stopColor="#6D28D9" stopOpacity="1" />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#skNavOrb)" />
      </Svg>
    </View>
  );
}

export default function NotchedTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const activeRouteName = state.routes[state.index]?.name ?? 'index';
  const isCompact = width < 360;

  // Figma spec: active 62×62 glowing orb with 40×40 3D icon; inactive 34×34 3D icons.
  const orbSize = isCompact ? 56 : 62;
  const activeIcon = isCompact ? 36 : 40;
  const inactiveIcon = isCompact ? 30 : 34;

  const goTo = (key: SanctuaryTabKey) => {
    const idx = state.routes.findIndex((r) => r.name === key);
    if (idx !== -1) {
      navigation.navigate(state.routes[idx].name as never);
    } else {
      navigation.navigate(key as never);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.outerAnchor, { bottom: Math.max(insets.bottom, 10) + 6 }]}
    >
      <View style={styles.shell}>
        {/* Clipped glass pill background; the tab row stays unclipped so the active orb rises cleanly. */}
        <View pointerEvents="none" style={styles.bgClip}>
          <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={['rgba(16, 30, 62, 0.94)', 'rgba(10, 20, 44, 0.96)', 'rgba(12, 22, 50, 0.95)']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={SANCTUARY_TOKENS.lightPassGradient}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.topLightPass}
          />
        </View>

        <View style={styles.row}>
          {TABS.map((t, i) => {
            const selected = activeRouteName === t.key;
            return (
              <React.Fragment key={t.key}>
                {i > 0 && <View pointerEvents="none" style={styles.divider} />}
                <Pressable
                  accessibilityRole="tab"
                  accessibilityLabel={t.label}
                  accessibilityState={{ selected }}
                  onPress={() => goTo(t.key)}
                  style={({ pressed }) => [styles.tabBtn, pressed && styles.pressed]}
                >
                  {selected ? (
                    <View
                      style={[
                        styles.orbAnchor,
                        { top: -Math.round(orbSize * 0.28), width: orbSize, height: orbSize },
                      ]}
                    >
                      <ActiveOrb size={orbSize} />
                      <View style={[StyleSheet.absoluteFill, styles.centerFill]}>
                        <ExpoImage
                          source={t.icon}
                          style={{ width: activeIcon, height: activeIcon }}
                          contentFit="contain"
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.inactiveIconSlot}>
                      <ExpoImage
                        source={t.icon}
                        style={{ width: inactiveIcon, height: inactiveIcon, opacity: 0.94 }}
                        contentFit="contain"
                      />
                    </View>
                  )}
                  <Text
                    numberOfLines={1}
                    style={[styles.label, selected ? styles.labelActive : styles.labelInactive]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              </React.Fragment>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 14,
    zIndex: 90,
  },
  shell: {
    width: '100%',
    maxWidth: 520,
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_HEIGHT / 2,
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.5)',
    ...Platform.select({
      ios: {
        shadowColor: '#38D7FF',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 22,
      },
      android: {
        elevation: 14,
      },
      web: {
        boxShadow: '0px 12px 32px 0px rgba(4, 10, 28, 0.72), 0px 0px 26px 0px rgba(56, 215, 255, 0.36)',
      } as any,
    }),
  },
  bgClip: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: TAB_BAR_HEIGHT / 2,
    overflow: 'hidden',
  },
  topLightPass: {
    position: 'absolute',
    top: 0,
    left: 36,
    right: 36,
    height: 2,
    opacity: 0.85,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: 6,
  },
  divider: {
    width: 1,
    alignSelf: 'center',
    height: 40,
    backgroundColor: 'rgba(92, 235, 255, 0.16)',
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 9,
    minHeight: 48,
  },
  centerFill: { alignItems: 'center', justifyContent: 'center' },
  inactiveIconSlot: {
    width: 50,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  orbAnchor: {
    position: 'absolute',
    alignSelf: 'center',
  },
  orbShell: {
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#9DF6FF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.85,
        shadowRadius: 16,
      },
      android: { elevation: 10 },
      web: {
        boxShadow: '0px 0px 22px 4px rgba(157, 246, 255, 0.55), 0px 0px 40px 8px rgba(167, 139, 250, 0.35)',
      } as any,
    }),
  },
  label: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    letterSpacing: 0.1,
  },
  labelActive: {
    fontWeight: '800',
    color: '#FFFFFF',
  },
  labelInactive: {
    fontWeight: '600',
    color: '#C8D6EB',
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.97 }],
  },
});
