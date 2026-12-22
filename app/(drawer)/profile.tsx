import React, { useEffect, useState } from 'react';
import { Text, View, StyleSheet, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMutation } from 'convex/react';

import { api } from '../../convex/_generated/api';
import { useAuth } from '@/auth/useAuth';
import { useAuroraAccountData } from '@/hooks/useAuroraAccountData';
import { ICONS_3D } from '@/components/home/SanctuaryAssets';
import { SANCTUARY_FONTS } from '@/components/home/LuminousSurface';
import {
  SoulScreen,
  GlassCard,
  DisplayTitle,
  BodyText,
  FieldLabel,
  GradientButton,
  GlassButton,
  RowCard,
  SOUL_COLORS,
  SOUL_INPUT_STYLE,
} from '@/components/home/SoulUI';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { profile, progress, hub } = useAuroraAccountData();
  const updateProfile = useMutation(api.users.updateProfile);

  const [nickname, setNickname] = useState(profile?.name ?? '');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile?.name && !nickname) {
      setNickname(profile.name);
    }
  }, [profile?.name, nickname]);

  const emailAddress = user?.primaryEmailAddress?.emailAddress ?? '';
  const displayName = nickname.trim() || profile?.name || 'Friend';
  const initial = (displayName[0] || emailAddress[0] || 'S').toUpperCase();
  const daysTogether = progress?.gamificationEnabled === false ? '—' : progress?.lifetimeDays ?? '—';
  const sparks = hub?.wallet.balance ?? '—';

  async function handleSave() {
    const trimmed = nickname.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      await updateProfile({ name: trimmed });
      setNotice('Saved your preferred name.');
    } catch {
      setError('Couldn’t save your name. Please check it and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SoulScreen title="Profile" eyebrow="SOULKINDRED">
      {/* Identity Card */}
      <GlassCard contentStyle={styles.heroCard}>
        <View style={styles.avatarRow}>
          <LinearGradient
            colors={['#22D3EE', '#38BDF8', '#7C3AED']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatarCircle}
          >
            <Text style={styles.avatarInitial}>{initial}</Text>
          </LinearGradient>
          <View style={styles.flex1}>
            <DisplayTitle size={26} accentDot>
              {displayName}
            </DisplayTitle>
            {!!emailAddress && <BodyText>{emailAddress}</BodyText>}
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{daysTogether}</Text>
            <Text style={styles.statLabel}>Days Together</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: SOUL_COLORS.gold }]}>{sparks}</Text>
            <Text style={styles.statLabel}>Kindred Sparks</Text>
          </View>
        </View>
      </GlassCard>

      {/* Edit preferred name (real Convex mutation) */}
      <GlassCard>
        <DisplayTitle size={22}>About you</DisplayTitle>
        <View style={styles.fieldGroup}>
          <FieldLabel>Preferred name</FieldLabel>
          <TextInput
            accessibilityLabel="Preferred name"
            value={nickname}
            onChangeText={(v) => {
              setNickname(v);
              setNotice('');
              setError('');
            }}
            editable={!busy}
            placeholder="How should your companion greet you?"
            placeholderTextColor="rgba(159, 178, 204, 0.55)"
            maxLength={40}
            style={SOUL_INPUT_STYLE}
          />
          <BodyText>Used in daily greetings and reflections.</BodyText>
        </View>

        {!!notice && <Text style={styles.notice}>{notice}</Text>}
        {!!error && <BodyText alert>{error}</BodyText>}

        <GradientButton
          label={busy ? 'Saving…' : 'Save changes'}
          disabled={busy || !nickname.trim()}
          onPress={() => void handleSave()}
        />
      </GlassCard>

      {/* Account & Sanctuary Links */}
      <View style={styles.rows}>
        <RowCard
          icon={{ image: ICONS_3D.kindreds, size: 30 }}
          title="Companion Profile"
          subtitle="Identity, tone, and memory settings"
          onPress={() => router.push('/(drawer)/companion')}
        />
        <RowCard
          icon={{ image: ICONS_3D.subscription, size: 30 }}
          title="Plan & Usage"
          subtitle="Your allowance and plan overview"
          onPress={() => router.push('/(drawer)/plan')}
        />
        <RowCard
          icon={{ image: ICONS_3D.settings, size: 30 }}
          title="Privacy & Account Controls"
          subtitle="Rest Mode, erase memories, or delete account"
          onPress={() => router.push('/(drawer)/settings')}
        />
        <RowCard
          icon={{ image: ICONS_3D.help, size: 30 }}
          title="Get Help"
          subtitle="24/7 free human crisis support (9-8-8)"
          onPress={() => router.push('/get-help')}
        />
      </View>

      <GlassButton
        full
        icon="log-out-outline"
        label="Sign Out"
        tone="danger"
        onPress={() =>
          void logout()
            .then(() => router.replace('/'))
            .catch(() => setError('Couldn’t sign out. Try again.'))
        }
      />
    </SoulScreen>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  heroCard: {
    gap: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(138, 246, 255, 0.75)',
  },
  avatarInitial: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 30,
    color: '#FFFFFF',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statBox: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
    backgroundColor: 'rgba(8, 17, 38, 0.7)',
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    color: SOUL_COLORS.cyan,
  },
  statLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SOUL_COLORS.muted,
  },
  fieldGroup: {
    gap: 8,
  },
  notice: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: '#5EEAD4',
  },
  rows: {
    gap: 12,
  },
});
