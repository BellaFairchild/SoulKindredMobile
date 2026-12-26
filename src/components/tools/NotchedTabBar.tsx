import React from 'react';
import { View, Pressable, Text, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Image as ExpoImage } from 'expo-image';

import { TAB_BAR_HEIGHT } from '@/constants/layout';
import { NAV_3D_ICONS } from '@/components/home/SanctuaryAssets';
import { SANCTUARY_FONTS, SANCTUARY_TOKENS } from '@/components/home/LuminousSurface';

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

export default function NotchedTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const activeRouteName = state.routes[state.index]?.name ?? 'index';
  const isCompact = width < 380;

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
      style={[
        styles.outerAnchor,
        { bottom: Math.max(insets.bottom, 12) + 8 },
      ]}
    >
      <View style={styles.shell}>
        <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={[
            'rgba(14, 28, 56, 0.92)',
            'rgba(9, 19, 41, 0.96)',
            'rgba(12, 24, 52, 0.94)',
          ]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Top Aurora Hairline */}
        <LinearGradient
          colors={SANCTUARY_TOKENS.lightPassGradient}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.topLightPass}
        />

        <View style={styles.row}>
          {TABS.map((t) => {
            const selected = activeRouteName === t.key;
            return (
              <Pressable
                key={t.key}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected }}
                onPress={() => goTo(t.key)}
                style={({ pressed }) => [styles.tabBtn, pressed && styles.pressed]}
              >
                {selected && (
                  <LinearGradient
                    colors={[
                      'rgba(92, 235, 255, 0.24)',
                      'rgba(43, 110, 245, 0.2)',
                      'rgba(124, 58, 237, 0.24)',
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.activePillBg}
                  />
                )}
                <ExpoImage
                  source={t.icon}
                  style={[
                    styles.icon3d,
                    isCompact && styles.icon3dCompact,
                    !selected && { opacity: 0.92 },
                  ]}
                  contentFit="contain"
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    selected ? styles.labelActive : styles.labelInactive,
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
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
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(103, 243, 255, 0.45)',
    ...Platform.select({
      ios: {
        shadowColor: '#38D7FF',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.35,
        shadowRadius: 24,
      },
      android: {
        elevation: 14,
      },
      web: {
        boxShadow: '0px 12px 32px 0px rgba(4, 10, 28, 0.72), 0px 0px 26px 0px rgba(56, 215, 255, 0.32)',
      } as any,
    }),
  },
  topLightPass: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 2,
    opacity: 0.9,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    height: TAB_BAR_HEIGHT - 12,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    gap: 2,
  },
  activePillBg: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.5)',
  },
  icon3d: {
    // The 3D SVGs contain a wide transparent glow margin; size the full
    // image generously so the visible icon is comfortably recognizable.
    width: 56,
    height: 56,
    maxWidth: '100%',
    flexShrink: 1,
  },
  icon3dCompact: {
    width: 52,
    height: 52,
  },
  label: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    letterSpacing: 0.2,
  },
  labelActive: {
    fontWeight: '800',
    color: SANCTUARY_TOKENS.cyanBright,
  },
  labelInactive: {
    fontWeight: '600',
    color: SANCTUARY_TOKENS.textMuted,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.97 }],
  },
});
