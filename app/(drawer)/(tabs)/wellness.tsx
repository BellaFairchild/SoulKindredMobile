import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import { useQuery } from 'convex/react';

import { api } from '../../../convex/_generated/api';
import { useAuroraAccountData } from '@/hooks/useAuroraAccountData';
import { recentAuroraMoodPoints } from '@/lib/auroraMood';
import {
  HOME_IMAGES,
  HOME_EMOJIS,
  WELLNESS_EMOJIS,
} from '@/components/home/SanctuaryAssets';
import { SANCTUARY_FONTS, SANCTUARY_TOKENS } from '@/components/home/LuminousSurface';
import {
  SoulScreen,
  GlassCard,
  RowCard,
  GlassButton,
  DisplayTitle,
  BodyText,
  CyanLink,
  SOUL_COLORS,
} from '@/components/home/SoulUI';

const WELLNESS_ITEMS = [
  {
    id: 'mood',
    title: 'Daily Mood Check-in',
    subtitle: 'Notice how today feels.',
    icon: WELLNESS_EMOJIS.good,
    route: '/(drawer)/mood' as const,
  },
  {
    id: 'breathing',
    title: 'Guided Breathing',
    subtitle: 'A moment to slow down.',
    icon: WELLNESS_EMOJIS.breathing,
    route: '/tools?tab=breathe' as const,
  },
  {
    id: 'grounding',
    title: 'Grounding',
    subtitle: 'Gently return to the present.',
    icon: WELLNESS_EMOJIS.grounding,
    route: '/tools?tab=tap' as const,
  },
  {
    id: 'worry-fire',
    title: 'Worry Fire',
    subtitle: 'Let go of what you choose.',
    icon: WELLNESS_EMOJIS.worryFire,
    route: '/burn' as const,
  },
  {
    id: 'relaxation',
    title: 'Body Relaxation',
    subtitle: 'Slow head-to-toe grounding scan.',
    icon: WELLNESS_EMOJIS.relaxation,
    route: '/tools?tab=scan' as const,
  },
  {
    id: 'quiet-together',
    title: 'Quiet Together',
    subtitle: 'Company without words.',
    icon: WELLNESS_EMOJIS.quietTime,
    route: '/tools?tab=breathe' as const,
  },
  {
    id: 'journeys',
    title: 'Kindred Life Journeys',
    subtitle: 'Quiet guided series & keepsakes.',
    icon: WELLNESS_EMOJIS.map,
    route: '/(drawer)/journeys' as const,
  },
  {
    id: 'insights',
    title: 'Wellness Insights',
    subtitle: 'Your own check-ins over the past week.',
    icon: WELLNESS_EMOJIS.peaceful,
    route: '/(drawer)/insights' as const,
  },
  {
    id: 'gratitude',
    title: 'Gratitude Reflection',
    subtitle: 'Write a gentle note in your journal.',
    icon: WELLNESS_EMOJIS.gratitude,
    route: '/(drawer)/(tabs)/journal' as const,
  },
] as const;

const MOOD_ICONS_BY_VALUE = [
  { label: 'Low', icon: WELLNESS_EMOJIS.low },
  { label: 'Uneasy', icon: WELLNESS_EMOJIS.uneasy },
  { label: 'Okay', icon: WELLNESS_EMOJIS.okay },
  { label: 'Good', icon: WELLNESS_EMOJIS.good },
  { label: 'Bright', icon: WELLNESS_EMOJIS.bright },
] as const;

export default function WellnessScreen() {
  const { userId } = useAuth();
  return <AccountWellness key={userId ?? 'signed-out'} />;
}

function AccountWellness() {
  const router = useRouter();
  const { userId, ready, progress, hub } = useAuroraAccountData();
  const moodRows = useQuery(api.reflections.recentMoods, ready ? {} : 'skip');
  const daysTogether = progress?.gamificationEnabled === false ? '—' : progress?.lifetimeDays ?? '—';
  const sparks = hub?.wallet.balance ?? '—';
  const keepsakes = hub?.keepsakes.filter((item) => item.earned).length ?? '—';
  const moodPoints = useMemo(
    () =>
      recentAuroraMoodPoints(
        ready ? (moodRows ?? []).filter((row) => row.userId === userId) : []
      ),
    [ready, moodRows, userId]
  );

  return (
    <SoulScreen tab title="Wellness Dashboard" eyebrow="SOULKINDRED">
      {/* Figma Mountain-Lake Hero Card */}
      <View style={styles.heroCard}>
        <ExpoImage
          source={HOME_IMAGES.worldReflectionLake}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <LinearGradient
          colors={['rgba(10, 20, 44, 0.35)', 'rgba(10, 20, 44, 0.62)', 'rgba(10, 20, 44, 0.88)']}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.heroInner}>
          <DisplayTitle size={32}>Take what you{'\n'}need.</DisplayTitle>
          <Text style={styles.heroSub}>
            Gentle tools for everyday moments, not a substitute for professional care.
          </Text>
        </View>
      </View>

      {/* Stacked Figma Wellness tool cards */}
      <View style={styles.list}>
        {WELLNESS_ITEMS.map((item) => (
          <RowCard
            key={item.id}
            icon={{ image: item.icon, size: 34 }}
            title={item.title}
            subtitle={item.subtitle}
            onPress={() => router.push(item.route)}
          />
        ))}
      </View>

      {/* Real Recent Saved Moods Summary (real data only) */}
      <GlassCard>
        <View style={styles.recentHeader}>
          <DisplayTitle size={20}>Recent check-ins</DisplayTitle>
          <CyanLink
            label="Insights"
            trailingIcon="arrow-forward"
            onPress={() => router.push('/(drawer)/insights')}
          />
        </View>
        {!ready || moodRows === undefined ? (
          <BodyText>Loading your saved moods…</BodyText>
        ) : moodPoints.length === 0 ? (
          <BodyText>Log a mood check-in to see your real rhythm here.</BodyText>
        ) : (
          <View style={styles.recentDots}>
            {moodPoints.map((pt, idx) => {
              const info = MOOD_ICONS_BY_VALUE[pt.value] ?? MOOD_ICONS_BY_VALUE[2];
              return (
                <View key={`${pt.timestamp}-${idx}`} style={styles.recentChip}>
                  <ExpoImage source={info.icon} style={{ width: 26, height: 26 }} contentFit="contain" />
                  <Text style={styles.recentLabel}>{info.label}</Text>
                </View>
              );
            })}
          </View>
        )}
      </GlassCard>

      {/* Real Account Progress Strip (no fabricated metrics) */}
      <GlassCard contentStyle={styles.statsRow}>
        <View style={styles.statCell}>
          <Text style={styles.statValue}>{daysTogether}</Text>
          <Text style={styles.statLabel}>Days Together</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCell}>
          <View style={styles.sparkRow}>
            <ExpoImage source={HOME_EMOJIS.spark} style={{ width: 16, height: 16 }} contentFit="contain" />
            <Text style={[styles.statValue, { color: SOUL_COLORS.gold }]}>{sparks}</Text>
          </View>
          <Text style={styles.statLabel}>Sparks</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCell}>
          <Text style={styles.statValue}>{keepsakes}</Text>
          <Text style={styles.statLabel}>Keepsakes</Text>
        </View>
      </GlassCard>

      {/* Always-free Crisis Support button */}
      <GlassButton
        full
        icon="help-circle-outline"
        label="Get free help"
        accessibilityLabel="Get free help. Crisis lines including 988."
        onPress={() => router.push('/(drawer)/support')}
      />
    </SoulScreen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    minHeight: 196,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.42)',
    justifyContent: 'flex-end',
  },
  heroInner: {
    padding: 20,
    gap: 10,
  },
  heroSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 22,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  list: {
    gap: 12,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  recentDots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
    backgroundColor: 'rgba(8, 17, 38, 0.72)',
  },
  recentLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SOUL_COLORS.moonlight,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  sparkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statValue: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    color: SOUL_COLORS.moonlight,
  },
  statLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SOUL_COLORS.muted,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(92, 235, 255, 0.2)',
  },
});
