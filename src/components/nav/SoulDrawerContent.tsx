import React from 'react';
import { View, StyleSheet, Text, Pressable } from 'react-native';
import {
  DrawerContentComponentProps,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useAuth } from '@/auth/useAuth';
import { useAppStore } from '@/state/store';
import { HOME_IMAGES, HOME_EMOJIS } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  AuroraHairline,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

const menuItems = [
  { key: '(tabs)', label: 'Sanctuary Home', subtitle: 'Your daily corner', icon: 'home-outline' },
  { key: 'companion', label: 'Companion', subtitle: 'Aria · Persona & voice', icon: 'heart-outline' },
  { key: 'scenes', label: 'Kindred Worlds', subtitle: 'Sanctuary environments', icon: 'compass-outline' },
  { key: 'vault', label: 'Soul Vault', subtitle: 'Reflections & keepsakes', icon: 'file-tray-full-outline' },
  { key: 'profile', label: 'Journey & Profile', subtitle: 'Days Together & details', icon: 'person-outline' },
  { key: 'support', label: 'Get Help (988)', subtitle: 'Free, confidential crisis lines', icon: 'call-outline', isSupport: true },
  { key: 'settings', label: 'Settings', subtitle: 'Rest Mode, privacy & membership', icon: 'settings-outline' },
] as const;

export function SoulDrawerContent(props: DrawerContentComponentProps) {
  const { state, navigation } = props;
  const insets = useSafeAreaInsets();
  const activeKey = state.routes[state.index]?.name;
  const { user, logout } = useAuth();
  const router = useRouter();
  const sparks = useAppStore((s) => s.sparks);
  const daysTogether = useAppStore((s) => s.daysTogether);

  const handleNavigate = (key: string) => {
    navigation.navigate(key as never);
    navigation.closeDrawer?.();
  };

  return (
    <View style={[styles.mainContainer, { paddingTop: insets.top + 18 }]}>
      <SanctuaryAuroraBackdrop />

      {/* Brand Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandBadge}>
            <LinearGradient
              colors={['#1B3E78', '#142D5B', '#0D1B3D']}
              start={{ x: 0.2, y: 0.1 }}
              end={{ x: 0.8, y: 0.9 }}
              style={StyleSheet.absoluteFill}
            />
            <ExpoImage source={HOME_IMAGES.brandMark} style={styles.brandArt} contentFit="cover" />
          </View>
          <View style={styles.headerTextCol}>
            <Text style={styles.appName}>
              SoulKindred<Text style={styles.cyanAccent}>.</Text>
            </Text>
            <Text style={styles.tagline}>Calm. Caring. Connections.</Text>
          </View>
        </View>

        {/* Quick Journey Summary Pill */}
        <LuminousGlass radius={14} style={styles.statsPill} contentStyle={styles.statsPillContent}>
          <View style={styles.statItem}>
            <ExpoImage source={HOME_EMOJIS.spark} style={{ width: 18, height: 18 }} contentFit="contain" />
            <Text style={styles.statGold}>{sparks} Sparks</Text>
          </View>
          <View style={styles.statDivider} />
          <Text style={styles.statDays}>{daysTogether} Days Together</Text>
        </LuminousGlass>
      </View>

      <AuroraHairline style={styles.headerRule} />

      <DrawerContentScrollView
        {...props}
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.menu}>
          {menuItems.map((item) => {
            const focused = activeKey === item.key;
            const isSupport = 'isSupport' in item && item.isSupport;
            return (
              <Pressable
                key={item.key}
                onPress={() => handleNavigate(item.key)}
                accessibilityRole="button"
                accessibilityLabel={isSupport ? 'Get Help. Crisis lines including 988' : item.label}
                style={({ pressed }) => [
                  styles.menuItem,
                  focused && styles.menuItemActive,
                  isSupport && styles.menuItemSupport,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.iconWrap, focused && styles.iconWrapActive, isSupport && styles.iconWrapSupport]}>
                  <Ionicons
                    name={item.icon as any}
                    size={20}
                    color={isSupport ? '#5EEAD4' : focused ? SANCTUARY_TOKENS.cyanBright : SANCTUARY_TOKENS.cyanSoft}
                  />
                </View>
                <View style={styles.menuTextCol}>
                  <Text style={[styles.menuLabel, focused && styles.menuLabelActive]}>
                    {item.label}
                  </Text>
                  <Text style={styles.menuSub} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="rgba(166, 202, 226, 0.55)" />
              </Pressable>
            );
          })}
        </View>
      </DrawerContentScrollView>

      {/* Footer Auth Action */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
        <Pressable
          onPress={async () => {
            if (user) {
              await logout();
              router.replace('/(auth)/login');
            } else {
              router.push('/(auth)/login');
            }
          }}
          style={({ pressed }) => [styles.authBtn, pressed && styles.pressed]}
        >
          <Ionicons
            name={user ? 'log-out-outline' : 'log-in-outline'}
            size={19}
            color={SANCTUARY_TOKENS.cyan}
          />
          <Text style={styles.authText}>{user ? 'Sign Out' : 'Sign In'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
    paddingHorizontal: 16,
  },
  header: {
    marginBottom: 14,
    gap: 14,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  headerTextCol: {
    flex: 1,
  },
  appName: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    letterSpacing: -0.5,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  cyanAccent: {
    color: SANCTUARY_TOKENS.cyan,
  },
  tagline: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  statsPill: {
    width: '100%',
  },
  statsPillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statGold: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    color: SANCTUARY_TOKENS.gold,
  },
  statDivider: {
    width: 1,
    height: 16,
    backgroundColor: 'rgba(92, 235, 255, 0.25)',
  },
  statDays: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  headerRule: {
    marginBottom: 12,
    opacity: 0.65,
  },
  scrollContainer: {
    paddingTop: 4,
    paddingBottom: 20,
  },
  menu: {
    gap: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.16)',
    backgroundColor: 'rgba(12, 26, 54, 0.55)',
  },
  menuItemActive: {
    borderColor: SANCTUARY_TOKENS.glassBorderStrong,
    backgroundColor: 'rgba(20, 48, 94, 0.78)',
  },
  menuItemSupport: {
    borderColor: 'rgba(94, 234, 212, 0.35)',
    backgroundColor: 'rgba(15, 118, 110, 0.18)',
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(21, 43, 84, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    borderColor: SANCTUARY_TOKENS.cyan,
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
  },
  iconWrapSupport: {
    borderColor: 'rgba(94, 234, 212, 0.45)',
    backgroundColor: 'rgba(15, 118, 110, 0.32)',
  },
  menuTextCol: {
    flex: 1,
  },
  menuLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  menuLabelActive: {
    color: '#FFFFFF',
  },
  menuSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 1,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(92, 235, 255, 0.18)',
    paddingTop: 14,
  },
  authBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(16, 35, 70, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.3)',
  },
  authText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    fontWeight: '700',
    color: SANCTUARY_TOKENS.cyan,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.985 }],
  },
});
