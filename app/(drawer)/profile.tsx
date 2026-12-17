import React, { useState } from 'react';
import {
  Text,
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  Linking,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useSoulKindred } from '@/state/useSoulKindred';
import { useAuth } from '@/auth/useAuth';
import { useAppStore } from '@/state/store';
import { useSubscription } from '@/context/SubscriptionContext';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const { displayName, userPhotoUrl, setUser } = useSoulKindred();
  const { user, logout } = useAuth();
  const { isPremium } = useSubscription();
  const daysTogether = useAppStore((s) => s.daysTogether);
  const sparks = useAppStore((s) => s.sparks);
  const level = useAppStore((s) => s.level);

  const [nickname, setNickname] = useState(displayName || 'Friend');
  const [notifications, setNotifications] = useState(true);
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = () => {
    const trimmed = nickname.trim();
    setUser({ name: trimmed || 'Friend' });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleDeleteRequest = () => {
    Alert.alert(
      'Request Account Deletion',
      'To permanently delete your account and wipe all stored data, please email support@soulkindred.com from your registered email address.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Email Support',
          style: 'destructive',
          onPress: () =>
            Linking.openURL(
              'mailto:support@soulkindred.com?subject=Account%20Deletion%20Request'
            ),
        },
      ]
    );
  };

  const emailAddress = user?.primaryEmailAddress?.emailAddress ?? '';
  const initial = (nickname.trim()[0] || emailAddress[0] || 'S').toUpperCase();

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="YOUR SANCTUARY"
        title="My Profile"
        accentColor={SANCTUARY_TOKENS.cyan}
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace('/(drawer)/(tabs)')
        }
        rightSlot={
          <Pressable
            onPress={handleSave}
            style={({ pressed }) => [styles.saveHeaderBtn, pressed && styles.pressed]}
          >
            <Text style={styles.saveHeaderText}>{savedToast ? 'Saved' : 'Save'}</Text>
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 36 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          {/* Avatar Hero Card */}
          <LuminousGlass radius={28} showTopLightPass contentStyle={styles.heroCard}>
            <View style={styles.avatarRing}>
              {userPhotoUrl ? (
                <ExpoImage source={{ uri: userPhotoUrl }} style={styles.avatarImg} contentFit="cover" />
              ) : (
                <LinearGradient
                  colors={['#0B8DB5', '#2B6EF5', '#7C3AED']}
                  style={styles.avatarFallback}
                >
                  <Text style={styles.avatarInitial}>{initial}</Text>
                </LinearGradient>
              )}
            </View>

            <Text style={styles.userName}>
              {nickname.trim() || 'Friend'}
              <Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
            </Text>

            {!!emailAddress && <Text style={styles.userEmail}>{emailAddress}</Text>}

            <Pressable
              onPress={() => router.push(isPremium ? '/customer-center' : '/paywall')}
              style={({ pressed }) => [styles.memberPill, pressed && styles.pressed]}
            >
              <Ionicons
                name={isPremium ? 'sparkles' : 'leaf-outline'}
                size={14}
                color={isPremium ? SANCTUARY_TOKENS.gold : SANCTUARY_TOKENS.cyan}
              />
              <Text
                style={[
                  styles.memberPillText,
                  { color: isPremium ? SANCTUARY_TOKENS.gold : SANCTUARY_TOKENS.cyanSoft },
                ]}
              >
                {isPremium ? 'Soul Plus Member' : 'Free Sanctuary · Upgrade'}
              </Text>
            </Pressable>
          </LuminousGlass>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <LuminousGlass radius={20} style={styles.statWrap} contentStyle={styles.statCard}>
              <Text style={[styles.statVal, { color: SANCTUARY_TOKENS.cyan }]}>{daysTogether}</Text>
              <Text style={styles.statLbl}>Days Together</Text>
            </LuminousGlass>
            <LuminousGlass radius={20} style={styles.statWrap} contentStyle={styles.statCard}>
              <Text style={[styles.statVal, { color: SANCTUARY_TOKENS.gold }]}>{sparks}</Text>
              <Text style={styles.statLbl}>Kindred Sparks</Text>
            </LuminousGlass>
            <LuminousGlass radius={20} style={styles.statWrap} contentStyle={styles.statCard}>
              <Text style={[styles.statVal, { color: '#C4B5FD' }]}>Lvl {level}</Text>
              <Text style={styles.statLbl}>Soul Level</Text>
            </LuminousGlass>
          </View>

          {/* About You Card */}
          <LuminousGlass radius={24} contentStyle={styles.cardPad}>
            <Text style={styles.sectionKicker}>ABOUT YOU</Text>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Preferred Name</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="person-outline" size={18} color={SANCTUARY_TOKENS.cyan} />
                <TextInput
                  style={styles.input}
                  value={nickname}
                  onChangeText={setNickname}
                  placeholder="How should your companion greet you?"
                  placeholderTextColor="rgba(166, 202, 226, 0.5)"
                  maxLength={40}
                />
              </View>
              <Text style={styles.fieldHint}>Used in daily greetings and reflections.</Text>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Account Email</Text>
              <View style={[styles.inputWrap, styles.inputDisabled]}>
                <Ionicons name="mail-outline" size={18} color={SANCTUARY_TOKENS.textMuted} />
                <Text style={styles.readonlyText}>{emailAddress || 'Signed in locally'}</Text>
              </View>
            </View>
          </LuminousGlass>

          {/* Account & Settings Links */}
          <LuminousGlass radius={24} contentStyle={styles.cardPad}>
            <Text style={styles.sectionKicker}>ACCOUNT & PREFERENCES</Text>

            <Pressable
              onPress={() => router.push('/customer-center')}
              style={({ pressed }) => [styles.rowBtn, pressed && styles.pressed]}
            >
              <View style={[styles.rowIcon, { backgroundColor: 'rgba(242, 208, 130, 0.14)' }]}>
                <Ionicons name="card-outline" size={19} color={SANCTUARY_TOKENS.gold} />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.rowTitle}>Subscription Plan</Text>
                <Text style={styles.rowSub}>
                  {isPremium ? 'Manage your Soul Plus plan' : 'Explore Soul Plus benefits'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={SANCTUARY_TOKENS.textMuted} />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={() => setNotifications((n) => !n)}
              accessibilityRole="switch"
              accessibilityState={{ checked: notifications }}
              style={({ pressed }) => [styles.rowBtn, pressed && styles.pressed]}
            >
              <View style={[styles.rowIcon, { backgroundColor: 'rgba(92, 235, 255, 0.14)' }]}>
                <Ionicons name="notifications-outline" size={19} color={SANCTUARY_TOKENS.cyan} />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.rowTitle}>Calm Check-In Reminders</Text>
                <Text style={styles.rowSub}>Gentle daily nudges, never noisy</Text>
              </View>
              <View style={[styles.switchTrack, notifications && styles.switchTrackOn]}>
                <View style={[styles.switchThumb, notifications && styles.switchThumbOn]} />
              </View>
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={() => router.push('/legal/privacy')}
              style={({ pressed }) => [styles.rowBtn, pressed && styles.pressed]}
            >
              <View style={[styles.rowIcon, { backgroundColor: 'rgba(167, 139, 250, 0.15)' }]}>
                <Ionicons name="shield-checkmark-outline" size={19} color="#C4B5FD" />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.rowTitle}>Privacy & Data Rights</Text>
                <Text style={styles.rowSub}>How your reflections stay private</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={SANCTUARY_TOKENS.textMuted} />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={() => router.push('/(drawer)/support')}
              style={({ pressed }) => [styles.rowBtn, pressed && styles.pressed]}
            >
              <View style={[styles.rowIcon, { backgroundColor: 'rgba(45, 212, 191, 0.14)' }]}>
                <Ionicons name="heart-outline" size={19} color="#5EEAD4" />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.rowTitle}>Get Help (24/7 Support)</Text>
                <Text style={styles.rowSub}>988 Lifeline & international helplines</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={SANCTUARY_TOKENS.textMuted} />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={logout}
              style={({ pressed }) => [styles.rowBtn, pressed && styles.pressed]}
            >
              <View style={[styles.rowIcon, { backgroundColor: 'rgba(244, 63, 94, 0.14)' }]}>
                <Ionicons name="log-out-outline" size={19} color="#FB7185" />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.rowTitle, { color: '#FDA4AF' }]}>Sign Out</Text>
                <Text style={styles.rowSub}>Return to sign-in screen</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#FB7185" />
            </Pressable>
          </LuminousGlass>

          <Pressable onPress={handleDeleteRequest} style={styles.deleteBtn}>
            <Text style={styles.deleteText}>Request Account Deletion</Text>
          </Pressable>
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
  maxWide: { maxWidth: 780, paddingHorizontal: 28 },
  maxMobile: { paddingHorizontal: 16 },
  saveHeaderBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: 'rgba(92, 235, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.5)',
  },
  saveHeaderText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    color: SANCTUARY_TOKENS.cyanBright,
  },
  heroCard: { padding: 24, alignItems: 'center', gap: 8 },
  avatarRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    padding: 3,
    borderWidth: 2,
    borderColor: 'rgba(103, 243, 255, 0.7)',
    backgroundColor: 'rgba(16, 35, 70, 0.9)',
    marginBottom: 4,
  },
  avatarImg: { width: '100%', height: '100%', borderRadius: 44 },
  avatarFallback: {
    flex: 1,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 38,
    color: '#FFFFFF',
  },
  userName: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 28,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  userEmail: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
  },
  memberPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(8, 17, 38, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.35)',
  },
  memberPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
  },
  statsRow: { flexDirection: 'row', gap: 10 },
  statWrap: { flex: 1 },
  statCard: { paddingVertical: 16, paddingHorizontal: 10, alignItems: 'center', gap: 4 },
  statVal: { fontFamily: SANCTUARY_FONTS.serif, fontSize: 24 },
  statLbl: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 11,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
  },
  cardPad: { padding: 20, gap: 14 },
  sectionKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.5,
    color: SANCTUARY_TOKENS.cyan,
  },
  fieldGroup: { gap: 6 },
  fieldLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(8, 17, 38, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.34)',
  },
  inputDisabled: { opacity: 0.72 },
  input: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  readonlyText: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    color: SANCTUARY_TOKENS.textMuted,
  },
  fieldHint: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
  },
  rowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  rowSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  divider: { height: 1, backgroundColor: 'rgba(92, 235, 255, 0.14)' },
  switchTrack: {
    width: 48,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
    padding: 3,
    justifyContent: 'center',
  },
  switchTrackOn: {
    backgroundColor: 'rgba(11, 141, 181, 0.75)',
    borderColor: SANCTUARY_TOKENS.cyanBright,
  },
  switchThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#A6CAE2',
    transform: [{ translateX: 0 }],
  },
  switchThumbOn: {
    backgroundColor: '#FFFFFF',
    transform: [{ translateX: 22 }],
  },
  deleteBtn: { alignItems: 'center', paddingVertical: 10 },
  deleteText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: '#FDA4AF',
    textDecorationLine: 'underline',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
