import React from 'react';
import { View, Pressable, Text, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Image as ExpoImage } from 'expo-image';
import Svg, { Defs, RadialGradient, Circle, Stop } from 'react-native-svg';

import { TAB_BAR_BOTTOM_MARGIN } from '@/constants/layout';
import { NAV_3D_ICONS, HOME_SVG_ICONS } from '@/components/home/SanctuaryAssets';
import { SANCTUARY_FONTS } from '@/components/home/LuminousSurface';

type TabConfig = {
  key: 'index' | 'journal' | 'chat' | 'insights';
  label: string;
  icon: any;
};

const TABS: TabConfig[] = [
  { key: 'index', label: 'Home', icon: NAV_3D_ICONS.home },
  { key: 'journal', label: 'Journal', icon: NAV_3D_ICONS.journal },
  { key: 'chat', label: 'Chat', icon: NAV_3D_ICONS.chat },
  { key: 'insights', label: 'Wellness', icon: NAV_3D_ICONS.wellness },
];

const SANS_FONT = SANCTUARY_FONTS.sans;

export default function NotchedTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const activeRouteName = state.routes[state.index]?.name ?? 'index';

  const barBottom = Math.max(TAB_BAR_BOTTOM_MARGIN, 12) + insets.bottom;
  const isNarrow = width < 380;

  const goTo = (name: string) => {
    navigation.navigate(name as never);
  };

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <View pointerEvents="box-none" style={[styles.dockOverlay, { bottom: barBottom }]}>
        <View style={styles.pillWrapper}>
          {/* Ambient Cyan/Violet Under-Glow */}
          <View pointerEvents="none" style={styles.ambientGlow} />

          {/* Gradient Border Shell (1.75px) */}
          <LinearGradient
            colors={['#5CEBFF', '#38BDF8', '#93C5FD', '#6366F1', '#5CEBFF']}
            locations={[0.04, 0.36, 0.5, 0.73, 0.96]}
            start={{ x: 0, y: 0.2 }}
            end={{ x: 1, y: 0.8 }}
            style={styles.gradientBorderShell}
          >
            {/* Inner Frosted Dark Glass Surface */}
            <View style={styles.innerSurface}>
              <BlurView intensity={40} tint="dark" style={styles.clippedBg} />
              <LinearGradient
                colors={['rgba(16, 34, 68, 0.90)', 'rgba(9, 19, 42, 0.95)', 'rgba(14, 30, 62, 0.92)']}
                locations={[0, 0.54, 1]}
                style={styles.clippedBg}
              />

              {/* Top & Bottom Luminous Glass Hairlines */}
              <View pointerEvents="none" style={styles.clippedBg}>
                <LinearGradient
                  colors={[
                    'rgba(56, 215, 255, 0.15)',
                    'rgba(135, 245, 255, 0.85)',
                    'rgba(220, 252, 255, 0.95)',
                    'rgba(135, 245, 255, 0.85)',
                    'rgba(56, 215, 255, 0.15)',
                  ]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.topRimLine}
                />
                <LinearGradient
                  colors={[
                    'rgba(56, 225, 255, 0)',
                    'rgba(56, 225, 255, 0.9)',
                    'rgba(192, 132, 252, 0.8)',
                    'rgba(56, 225, 255, 0.9)',
                    'rgba(56, 225, 255, 0)',
                  ]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.bottomRimLine}
                />
              </View>

              {/* 4 Equal Tab Columns */}
              <View style={styles.tabRow}>
                {TABS.map((tab, idx) => {
                  const isActive = activeRouteName === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      onPress={() => goTo(tab.key)}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: isActive }}
                      accessibilityLabel={tab.label}
                      style={({ pressed }) => [styles.tabButton, pressed && styles.pressed]}
                    >
                      {/* Vertical Subtle Divider (columns 2-4) */}
                      {idx > 0 && (
                        <LinearGradient
                          pointerEvents="none"
                          colors={[
                            'rgba(103, 232, 249, 0)',
                            'rgba(103, 232, 249, 0.34)',
                            'rgba(103, 232, 249, 0)',
                          ]}
                          style={styles.divider}
                        />
                      )}

                      {isActive ? (
                        <View style={styles.activeIconAnchor}>
                          {/* Radiant Back Halo */}
                          <View pointerEvents="none" style={styles.activeOrbBackHalo} />

                          {/* Stardust Cradle Arc (exact Figma SVG, root aspect 82×47) */}
                          <View pointerEvents="none" style={styles.stardustArcWrap}>
                            <ExpoImage
                              source={HOME_SVG_ICONS.stardustArc.source}
                              style={{
                                width: HOME_SVG_ICONS.stardustArc.width,
                                height: HOME_SVG_ICONS.stardustArc.height,
                              }}
                              contentFit="contain"
                            />
                          </View>

                          {/* Elevated Glowing 62×62 Orb */}
                          <View style={styles.activeOrbOuter}>
                            <LinearGradient
                              colors={['#92FCFF', '#33C8FF', '#5B58FF', '#8C3AFF', '#C955FF']}
                              locations={[0, 0.26, 0.62, 0.88, 1]}
                              start={{ x: 0.25, y: 0.1 }}
                              end={{ x: 0.8, y: 0.95 }}
                              style={styles.activeOrbFill}
                            >
                              {/* Specular Glass Highlight */}
                              <View pointerEvents="none" style={styles.orbSpecular} />
                              <ExpoImage
                                source={tab.icon}
                                style={styles.activeIcon3D}
                                contentFit="contain"
                              />
                            </LinearGradient>
                          </View>
                        </View>
                      ) : (
                        <View style={styles.inactiveIconWrap}>
                          <Svg
                            width={56}
                            height={56}
                            viewBox="0 0 56 56"
                            pointerEvents="none"
                            style={styles.inactiveIconHaloSvg}
                          >
                            <Defs>
                              <RadialGradient id={`navHalo_${tab.key}`} cx="50%" cy="50%" r="50%">
                                <Stop offset="0%" stopColor="#56E1FF" stopOpacity="0.32" />
                                <Stop offset="55%" stopColor="#6366F1" stopOpacity="0.16" />
                                <Stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
                              </RadialGradient>
                            </Defs>
                            <Circle cx="28" cy="28" r="28" fill={`url(#navHalo_${tab.key})`} />
                          </Svg>
                          <ExpoImage
                            source={tab.icon}
                            style={styles.inactiveIcon3D}
                            contentFit="contain"
                          />
                        </View>
                      )}

                      <Text
                        numberOfLines={1}
                        style={[
                          styles.tabLabel,
                          isNarrow && styles.tabLabelCompact,
                          isActive ? styles.tabLabelActive : styles.tabLabelInactive,
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </LinearGradient>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockOverlay: {
    position: 'absolute',
    left: 12,
    right: 12,
    alignItems: 'center',
    zIndex: 200,
  },
  pillWrapper: {
    width: '100%',
    maxWidth: 540,
    position: 'relative',
  },
  ambientGlow: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 38,
    backgroundColor: 'rgba(56, 215, 255, 0.14)',
    ...Platform.select({
      ios: {
        shadowColor: '#38D7FF',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.45,
        shadowRadius: 24,
      },
      web: {
        boxShadow:
          '0px 0px 26px 0px rgba(56, 215, 255, 0.42), 0px 0px 44px 0px rgba(139, 92, 246, 0.38), 0px 16px 34px 0px rgba(3, 6, 20, 0.9)',
      } as any,
    }),
  },
  gradientBorderShell: {
    borderRadius: 34,
    padding: 1.75,
  },
  innerSurface: {
    height: 80,
    borderRadius: 32,
    position: 'relative',
    overflow: 'visible',
  },
  clippedBg: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 32,
    overflow: 'hidden',
  },
  topRimLine: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 2,
    borderRadius: 999,
  },
  bottomRimLine: {
    position: 'absolute',
    bottom: 0,
    left: 24,
    right: 24,
    height: 2,
    borderRadius: 999,
    opacity: 0.85,
  },
  tabRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 10,
    position: 'relative',
  },
  divider: {
    position: 'absolute',
    left: 0,
    top: 18,
    width: 1,
    height: 44,
  },
  activeIconAnchor: {
    width: 64,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeOrbBackHalo: {
    position: 'absolute',
    top: -38,
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: 'rgba(114, 88, 255, 0.36)',
    ...Platform.select({
      ios: {
        shadowColor: '#5AF5FF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 18,
      },
      web: {
        filter: 'blur(14px)',
      } as any,
    }),
  },
  stardustArcWrap: {
    position: 'absolute',
    top: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeOrbOuter: {
    position: 'absolute',
    top: -31,
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#52EBFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.85,
        shadowRadius: 16,
      },
      android: {
        elevation: 10,
      },
      web: {
        boxShadow:
          '0px 0px 20px 0px rgba(82, 235, 255, 0.85), 0px 6px 22px 0px rgba(168, 85, 247, 0.78)',
      } as any,
    }),
  },
  activeOrbFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbSpecular: {
    position: 'absolute',
    top: 3,
    left: 9,
    width: 32,
    height: 18,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.38)',
    transform: [{ rotate: '-22deg' }],
  },
  activeIcon3D: {
    width: 68,
    height: 68,
    marginTop: 5,
  },
  inactiveIconWrap: {
    width: 48,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  inactiveIconHaloSvg: {
    position: 'absolute',
  },
  inactiveIcon3D: {
    width: 60,
    height: 60,
    marginTop: 4,
  },
  tabLabel: {
    fontFamily: SANS_FONT,
    fontWeight: '800',
    fontSize: 14,
    lineHeight: 16,
    letterSpacing: -0.3,
    marginTop: 2,
  },
  tabLabelCompact: {
    fontSize: 12,
  },
  tabLabelActive: {
    color: '#FFFFFF',
  },
  tabLabelInactive: {
    color: '#D4EEFF',
  },
  pressed: {
    opacity: 0.88,
  },
});
