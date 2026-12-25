import React from 'react';
import { View, StyleSheet, Text, Pressable } from 'react-native';
import {
  DrawerContentComponentProps,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useTheme, ThemeChoice } from '@/context/AppTheme';
import { ICONS_3D } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

type DrawerMenuItem = {
  id: string;
  label: string;
  icon: number;
  drawerKey?: string;
  href?: string;
  accessibilityLabel?: string;
};

/**
 * Matches the Figma "Explore SoulKindred" drawer order and 3D iconography,
 * linking each entry to its closest built screen and omitting unbuilt sections
 * (Kindred Boutique, Kindred Rewards, Notifications).
 */
const MENU_ITEMS: DrawerMenuItem[] = [
  { id: 'kindreds', label: 'My Kindreds', icon: ICONS_3D.kindreds, drawerKey: 'companion' },
  { id: 'creator', label: 'Companion Creator', icon: ICONS_3D.creator, href: '/settings/identity' },
  { id: 'maps', label: 'Kindred Maps', icon: ICONS_3D.worlds, drawerKey: 'scenes' },
  { id: 'home', label: 'My Kindred Home', icon: ICONS_3D.home, drawerKey: '(tabs)' },
  { id: 'passport', label: 'Journey Passport', icon: ICONS_3D.passport, drawerKey: 'journeys' },
  { id: 'subscription', label: 'My Subscription', icon: ICONS_3D.subscription, drawerKey: 'plan' },
  { id: 'profile', label: 'Profile', icon: ICONS_3D.profile, drawerKey: 'profile' },
  { id: 'settings', label: 'Settings', icon: ICONS_3D.settings, drawerKey: 'settings' },
  {
    id: 'help',
    label: 'Get Help',
    icon: ICONS_3D.help,
    drawerKey: 'support',
    accessibilityLabel: 'Get Help. Crisis lines including 988',
  },
];

const THEME_CYCLE: ThemeChoice[] = ['dark', 'light', 'system'];

const THEME_META: Record<ThemeChoice, { label: string; icon: number }> = {
  dark: { label: 'Theme: Dark', icon: ICONS_3D.themeDark },
  light: { label: 'Theme: Light', icon: ICONS_3D.themeLight },
  system: { label: 'Theme: System', icon: ICONS_3D.themeSystem },
};

export function SoulDrawerContent(props: DrawerContentComponentProps) {
  const { state, navigation } = props;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { themeChoice, setThemeChoice } = useTheme();
  const activeKey = state.routes[state.index]?.name;

  const handlePress = (item: DrawerMenuItem) => {
    navigation.closeDrawer?.();
    if (item.href) {
      router.push(item.href as never);
    } else if (item.drawerKey) {
      navigation.navigate(item.drawerKey as never);
    }
  };

  const handleCycleTheme = () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(themeChoice) + 1) % THEME_CYCLE.length];
    setThemeChoice(next);
  };

  const themeInfo = THEME_META[themeChoice] ?? THEME_META.dark;

  return (
    <View style={[styles.root, { paddingTop: insets.top + 14 }]}>
      <SanctuaryAuroraBackdrop />
      {/* Glowing cyan right edge matching Figma drawer */}
      <View pointerEvents="none" style={styles.rightGlowEdge} />

      {/* Header: "Explore SoulKindred" + glass X button */}
      <View style={styles.header}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Explore SoulKindred
        </Text>
        <Pressable
          onPress={() => navigation.closeDrawer?.()}
          accessibilityRole="button"
          accessibilityLabel="Close menu"
          hitSlop={4}
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <LuminousGlass radius={12} style={styles.closeBtn} contentStyle={styles.centerFill}>
            <Ionicons name="close" size={22} color={SANCTUARY_TOKENS.textPrimary} />
          </LuminousGlass>
        </Pressable>
      </View>

      <DrawerContentScrollView
        {...props}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 16 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.menu}>
          {MENU_ITEMS.map((item) => {
            const focused = !!item.drawerKey && activeKey === item.drawerKey;
            return (
              <Pressable
                key={item.id}
                onPress={() => handlePress(item)}
                accessibilityRole="button"
                accessibilityLabel={item.accessibilityLabel ?? item.label}
                accessibilityState={{ selected: focused }}
                style={({ pressed }) => [pressed && styles.pressed]}
              >
                <LuminousGlass
                  radius={16}
                  strongBorder={focused}
                  contentStyle={styles.cardInner}
                >
                  <View style={styles.iconWell}>
                    <LinearGradient
                      colors={['rgba(41, 36, 73, 0.95)', 'rgba(13, 24, 52, 0.95)']}
                      start={{ x: 0.2, y: 0 }}
                      end={{ x: 0.8, y: 1 }}
                      style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
                    />
                    <ExpoImage source={item.icon} style={styles.icon3d} contentFit="contain" />
                  </View>
                  <Text style={styles.cardLabel} numberOfLines={1}>
                    {item.label}
                  </Text>
                  <Ionicons name="chevron-forward" size={20} color={SANCTUARY_TOKENS.cyan} />
                </LuminousGlass>
              </Pressable>
            );
          })}

          {/* Theme cycler card at bottom, matching Figma */}
          <Pressable
            onPress={handleCycleTheme}
            accessibilityRole="button"
            accessibilityLabel={`${themeInfo.label}. Tap to cycle Dark, Light, or System`}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <LuminousGlass radius={16} contentStyle={styles.cardInner}>
              <View style={styles.iconWell}>
                <LinearGradient
                  colors={['rgba(41, 36, 73, 0.95)', 'rgba(13, 24, 52, 0.95)']}
                  start={{ x: 0.2, y: 0 }}
                  end={{ x: 0.8, y: 1 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
                />
                <ExpoImage source={themeInfo.icon} style={styles.icon3d} contentFit="contain" />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.cardLabel}>{themeInfo.label}</Text>
                <Text style={styles.cardSub}>Tap to cycle Dark, Light, or System</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={SANCTUARY_TOKENS.cyan} />
            </LuminousGlass>
          </Pressable>
        </View>
      </DrawerContentScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#081126',
  },
  rightGlowEdge: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 1.5,
    backgroundColor: 'rgba(92, 235, 255, 0.45)',
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    color: SANCTUARY_TOKENS.textPrimary,
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 48,
    height: 48,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingTop: 2,
    paddingHorizontal: 16,
  },
  menu: {
    gap: 12,
  },
  cardInner: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  iconWell: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  icon3d: {
    width: 32,
    height: 32,
  },
  flex1: {
    flex: 1,
  },
  cardLabel: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 16,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  cardSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.985 }],
  },
});
