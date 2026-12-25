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

import { useAuth } from '@/auth/useAuth';
import { useAuroraAccountData } from '@/hooks/useAuroraAccountData';
import { HOME_IMAGES, HOME_EMOJIS } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  AuroraHairline,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

type DrawerItem = {
  key: string;
  label: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent?: string;
};

const MENU_ITEMS: DrawerItem[] = [
  { key: '(tabs)', label: 'Home Sanctuary', subtitle: 'Your cabin & daily rhythm', icon: 'home-outline' },
  { key: 'journeys', label: 'Calm Journeys', subtitle: 'Quiet guided series & sparks', icon: 'compass-outline', accent: SANCTUARY_TOKENS.gold },
  { key: 'companion', label: 'My Companion', subtitle: 'Identity, tone & presence', icon: 'heart-outline' },
  { key: 'voice', label: 'Voice Studio', subtitle: 'Walk-With-Me & voice preview', icon: 'mic-outline' },
  { key: 'memories', label: 'Memory Journal', subtitle: 'What your companion remembers', icon: 'book-outline' },
  { key: 'vault', label: 'Soul Vault', subtitle: 'Reflections & saved keepsakes', icon: 'archive-outline' },
  { key: 'scenes', label: 'Kindred Worlds', subtitle: 'Switch sanctuary spaces', icon: 'planet-outline' },
  { key: 'insights', label: 'Insights', subtitle: 'Gentle mood trends', icon: 'analytics-outline' },
  { key: 'plan', label: 'Plan & Usage', subtitle: 'Kindred Plus & daily limits', icon: 'sparkles-outline', accent: SANCTUARY_TOKENS.gold },
  { key: 'profile', label: 'My Profile', subtitle: 'Name & preferences', icon: 'person-outline' },
  { key: 'settings', label: 'Settings', subtitle: 'Rest Mode, privacy & account', icon: 'settings-outline' },
  { key: 'support', label: 'Get Help (988)', subtitle: '24/7 free human support', icon: 'call-outline', accent: '#5EEAD4' },
];

export function SoulDrawerContent(props: DrawerContentComponentProps) {
  const { state, navigation } = props;
  const insets = useSafeAreaInsets();
  const activeKey = state.routes[state.index]?.name;
  const { user, logout } = useAuth();
  const router = useRouter();
  const { hub, progress } = useAuroraAccountData();
  const sparks = hub?.wallet.balance ?? '—';
  const daysTogether = progress?.gamificationEnabled === false ? '—' : progress?.lifetimeDays ?? '—';

  const handleNavigate = (key: string) => {
    navigation.navigate(key as never);
    navigation.closeDrawer?.();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 14 }]}>
      <SanctuaryAuroraBackdrop />

      {/* Brand Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandBadge}>
            <LinearGradient
              colors={['#1B3E78', '#142D5B', '#0D1B3D']}
              style={StyleSheet.absoluteFill}
            />
            <ExpoImage
              source={HOME_IMAGES.brandMark}
              style={styles.brandArt}
              contentFit="cover"
            />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.appName}>
              SoulKindred<Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
            </Text>
            <Text style={styles.tagline}>Calm, Caring, Connection</Text>
          </View>
        </View>

        <View style={styles.statStrip}>
          <LuminousGlass radius={14} style={styles.statWrap} contentStyle={styles.statInner}>
            <ExpoImage source={HOME_EMOJIS.spark} style={{ width: 16, height: 16 }} contentFit="contain" />
            <Text style={[styles.statText, { color: SANCTUARY_TOKENS.gold }]}>{sparks} Sparks</Text>
          </LuminousGlass>
          <LuminousGlass radius={14} style={styles.statWrap} contentStyle={styles.statInner}>
            <Ionicons name="calendar-outline" size={14} color={SANCTUARY_TOKENS.cyan} />
            <Text style={styles.statText}>{daysTogether} Days Together</Text>
          </LuminousGlass>
        </View>
      </View>

      <AuroraHairline style={{ marginHorizontal: 16, marginBottom: 8 }} />

      <DrawerContentScrollView
        {...props}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.menu}>
          {MENU_ITEMS.map((item) => {
            const focused = activeKey === item.key;
            const iconColor = item.accent ?? (focused ? SANCTUARY_TOKENS.cyanBright : SANCTUARY_TOKENS.cyanSoft);
            return (
              <Pressable
                key={item.key}
                onPress={() => handleNavigate(item.key)}
                accessibilityRole="button"
                accessibilityLabel={
                  item.key === 'support' ? 'Get Help. Crisis lines including 988' : item.label
                }
                style={({ pressed }) => [
                  styles.menuItem,
                  focused && styles.menuItemActive,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.menuIconWrap, focused && styles.menuIconWrapActive]}>
                  <Ionicons name={item.icon} size={18} color={iconColor} />
                </View>
                <View style={styles.flex1}>
                  <Text
                    style={[
                      styles.menuLabel,
                      focused && { color: SANCTUARY_TOKENS.cyanBright },
                    ]}
                  >
                    {item.label}
                  </Text>
                  <Text style={styles.menuSub} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </DrawerContentScrollView>

      {/* Footer Sign Out / Sign In */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <Pressable
          onPress={async () => {
            navigation.closeDrawer?.();
            if (user) {
              await logout().catch(() => undefined);
              router.replace('/(auth)/login');
            } else {
              router.push('/(auth)/login');
            }
          }}
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <LuminousGlass radius={16} contentStyle={styles.authBtn}>
            <Ionicons
              name={user ? 'log-out-outline' : 'log-in-outline'}
              size={18}
              color={user ? '#FDA4AF' : SANCTUARY_TOKENS.cyanBright}
            />
            <Text style={[styles.authText, user && { color: '#FDA4AF' }]}>
              {user ? 'Sign Out' : 'Sign In'}
            </Text>
          </LuminousGlass>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  flex1: { flex: 1 },
  header: { paddingHorizontal: 18, paddingBottom: 14, gap: 14 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandArt: { width: 38, height: 38 },
  appName: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  tagline: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
  },
  statStrip: { flexDirection: 'row', gap: 8 },
  statWrap: { flex: 1 },
  statInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  statText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  scrollContent: { paddingTop: 4, paddingBottom: 16, paddingHorizontal: 14 },
  menu: { gap: 6 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  menuItemActive: {
    backgroundColor: 'rgba(92, 235, 255, 0.12)',
    borderColor: 'rgba(92, 235, 255, 0.45)',
  },
  menuIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(13, 27, 56, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIconWrapActive: {
    backgroundColor: 'rgba(92, 235, 255, 0.18)',
    borderColor: 'rgba(92, 235, 255, 0.55)',
  },
  menuLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  menuSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 11,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 1,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(92, 235, 255, 0.16)',
  },
  authBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  authText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.cyanBright,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
