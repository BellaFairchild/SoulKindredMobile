import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from 'convex/react';

import { api } from '../../convex/_generated/api';
import { WELLNESS_EMOJIS } from '@/components/home/SanctuaryAssets';
import { SANCTUARY_FONTS } from '@/components/home/LuminousSurface';
import {
  SoulScreen,
  GlassCard,
  BodyText,
  GlassButton,
  GradientButton,
  SOUL_COLORS,
} from '@/components/home/SoulUI';

const MOOD_META: Record<string, { label: string; icon: number }> = {
  Sad: { label: 'Low', icon: WELLNESS_EMOJIS.low },
  Neutral: { label: 'Uneasy', icon: WELLNESS_EMOJIS.uneasy },
  Calm: { label: 'Okay', icon: WELLNESS_EMOJIS.okay },
  Happy: { label: 'Good', icon: WELLNESS_EMOJIS.good },
  Inspired: { label: 'Bright', icon: WELLNESS_EMOJIS.bright },
};

function formatIsoDay(ts: number) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function Insights() {
  const router = useRouter();
  const moods = useQuery(api.reflections.recentMoods);
  const firstDay = new Date();
  firstDay.setHours(0, 0, 0, 0);
  firstDay.setDate(firstDay.getDate() - 6);
  const thisWeek = moods?.filter((row) => row.timestamp >= firstDay.getTime());

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace('/(drawer)/(tabs)/wellness');

  return (
    <SoulScreen title="Wellness Insights" eyebrow="SOULKINDRED" onBack={goBack}>
      <GlassCard>
        <BodyText>Your own check-ins, not a diagnosis or score.</BodyText>

        {thisWeek === undefined ? (
          <View style={styles.centerRow}>
            <ActivityIndicator color={SOUL_COLORS.cyan} accessibilityLabel="Loading moods" />
            <BodyText>Loading your check-ins…</BodyText>
          </View>
        ) : thisWeek.length === 0 ? (
          <View style={styles.emptyWrap}>
            <BodyText muted={false}>Log a mood check-in to see your past seven days here.</BodyText>
            <GradientButton
              full
              label="Log a mood"
              onPress={() => router.push('/(drawer)/mood')}
            />
          </View>
        ) : (
          <>
            <View style={styles.rows}>
              {thisWeek.map((row) => {
                const meta = MOOD_META[row.emotion] ?? {
                  label: row.emotion,
                  icon: WELLNESS_EMOJIS.okay,
                };
                const clamped = Math.max(1, Math.min(5, row.intensity || 3));
                const pct = `${Math.round((clamped / 5) * 100)}%` as `${number}%`;
                return (
                  <View key={row._id} style={styles.barRow}>
                    <Text style={styles.dateText}>{formatIsoDay(row.timestamp)}</Text>
                    <ExpoImage source={meta.icon} style={styles.emoji} contentFit="contain" />
                    <View style={styles.barTrack}>
                      <LinearGradient
                        colors={['#5CEBFF', '#A78BFA']}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={[styles.barFill, { width: pct }]}
                      />
                    </View>
                    <Text style={styles.moodText} numberOfLines={1}>
                      {meta.label}
                    </Text>
                  </View>
                );
              })}
            </View>

            <BodyText>
              {thisWeek.length} recorded {thisWeek.length === 1 ? 'moment' : 'moments'} in the last
              seven days.
            </BodyText>
          </>
        )}

        <GlassButton full label="Back to Wellness" onPress={goBack} />
      </GlassCard>

      {thisWeek && thisWeek.length > 0 && (
        <GradientButton
          full
          label="Log another check-in"
          onPress={() => router.push('/(drawer)/mood')}
        />
      )}
    </SoulScreen>
  );
}

const styles = StyleSheet.create({
  centerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  emptyWrap: {
    gap: 14,
    paddingVertical: 6,
  },
  rows: {
    gap: 14,
    paddingVertical: 6,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dateText: {
    width: 84,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SOUL_COLORS.moonlight,
  },
  emoji: {
    width: 28,
    height: 28,
  },
  barTrack: {
    flex: 1,
    height: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(159, 178, 204, 0.14)',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  moodText: {
    width: 56,
    textAlign: 'right',
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SOUL_COLORS.moonlight,
  },
});
