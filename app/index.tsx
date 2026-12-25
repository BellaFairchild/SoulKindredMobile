import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';

import { api } from '../convex/_generated/api';
import { useAuth } from '@/auth/useAuth';
import { ADULTS_ONLY_MESSAGE, birthDateStatus } from '@/constants/age';
import { clearAgePass, hasAgePass } from '@/auth/ageAttestation';
import {
  SoulScreen,
  GlassCard,
  DisplayTitle,
  BodyText,
  FieldLabel,
  GradientButton,
  GlassButton,
  SOUL_COLORS,
  SOUL_INPUT_STYLE,
} from '@/components/home/SoulUI';

export default function Index() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const profile = useQuery(api.users.getUser, user && isAuthenticated ? {} : 'skip');
  const storeUser = useMutation(api.users.storeUser);
  const attest = useMutation(api.users.attestAdult);

  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);

  const userId = user?.id;
  const pending = Boolean(userId && hasAgePass(userId) && !profile?.adultConfirmed);

  useEffect(() => {
    if (!userId || !isAuthenticated || profile !== null) return;
    let ignore = false;
    void storeUser().catch(() => {
      if (!ignore) setError('Couldn’t set up your profile. Try again.');
    });
    return () => {
      ignore = true;
    };
  }, [userId, isAuthenticated, profile, storeUser, retry]);

  useEffect(() => {
    if (!userId || !profile || !pending || profile.deletionPending) return;
    let ignore = false;
    void attest()
      .then(() => clearAgePass(userId))
      .catch(() => {
        if (!ignore) setError('Couldn’t save your age check. Try again.');
      });
    return () => {
      ignore = true;
    };
  }, [userId, profile, pending, attest, retry]);

  if (!loading && !user) return <Redirect href="/(auth)/login" />;
  if (!loading && profile?.adultConfirmed && !profile.deletionPending) {
    return (
      <Redirect
        href={profile.onboardingComplete ? '/(drawer)/(tabs)' : '/Onboarding/companion-setup'}
      />
    );
  }

  const checkAge = async () => {
    const result = birthDateStatus(date);
    setDate('');
    if (result !== 'adult') {
      setError(
        result === 'underage' ? ADULTS_ONLY_MESSAGE : 'Enter a valid date as YYYY-MM-DD.'
      );
      return;
    }
    setError('');
    setSaving(true);
    try {
      await attest();
    } catch {
      setError('Couldn’t save your age check. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const showAge = profile && !pending && !profile.deletionPending;

  return (
    <SoulScreen hideAppHeader showBack={false} contentStyle={styles.centerContent}>
      <GlassCard>
        {showAge ? (
          <>
            <DisplayTitle size={28}>Check your age</DisplayTitle>
            <BodyText>
              Enter your birth date as YYYY-MM-DD. We keep only whether you are 18 or older—never
              your birth date.
            </BodyText>
            <FieldLabel>Birth date (YYYY-MM-DD)</FieldLabel>
            <TextInput
              accessibilityLabel="Birth date, YYYY-MM-DD"
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="rgba(159, 178, 204, 0.55)"
              maxLength={10}
              autoComplete="off"
              style={SOUL_INPUT_STYLE}
            />
            <GradientButton
              full
              label={saving ? 'Checking…' : 'Continue'}
              disabled={saving}
              onPress={() => void checkAge()}
            />
          </>
        ) : profile?.deletionPending ? (
          <>
            <DisplayTitle size={26}>Account deletion in progress</DisplayTitle>
            <BodyText>Your account deletion request is currently being processed.</BodyText>
          </>
        ) : error ? (
          <>
            <DisplayTitle size={26}>Connection issue</DisplayTitle>
            <GradientButton
              full
              label="Try again"
              onPress={() => {
                setError('');
                setRetry((x) => x + 1);
              }}
            />
          </>
        ) : !isLoading && user && !isAuthenticated ? (
          <>
            <DisplayTitle size={26}>Couldn’t connect</DisplayTitle>
            <BodyText>Couldn’t connect your account. Try signing out and back in.</BodyText>
          </>
        ) : (
          <View style={styles.loadingWrap}>
            <ActivityIndicator
              size="large"
              color={SOUL_COLORS.cyan}
              accessibilityLabel="Getting your account ready"
            />
            <BodyText>Getting your sanctuary ready…</BodyText>
          </View>
        )}

        {!!error && <BodyText alert>{error}</BodyText>}

        <View style={styles.footerBtns}>
          {user && (
            <GlassButton
              label="Sign out"
              tone="danger"
              onPress={() => void logout()}
            />
          )}
          <GlassButton
            icon="heart-outline"
            label="Get Help"
            onPress={() => router.push('/get-help')}
          />
        </View>
      </GlassCard>
    </SoulScreen>
  );
}

const styles = StyleSheet.create({
  centerContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  loadingWrap: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 20,
  },
  footerBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 6,
  },
});
