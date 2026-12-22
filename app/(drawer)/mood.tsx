import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMutation } from 'convex/react';

import { api } from '../../convex/_generated/api';
import { WELLNESS_EMOJIS } from '@/components/home/SanctuaryAssets';
import { SANCTUARY_FONTS } from '@/components/home/LuminousSurface';
import {
  SoulScreen,
  GlassCard,
  DisplayTitle,
  BodyText,
  FieldLabel,
  Chip,
  GradientButton,
  GlassButton,
  SOUL_COLORS,
  SOUL_INPUT_STYLE,
} from '@/components/home/SoulUI';

/**
 * Figma 5-mood grid mapped directly to the existing Convex AURORA_EMOTIONS
 * so Mood check-ins, Wellness Insights, and Home check-ins stay unified.
 */
const MOOD_TILES = [
  { emotion: 'Sad', label: 'Low', icon: WELLNESS_EMOJIS.low },
  { emotion: 'Neutral', label: 'Uneasy', icon: WELLNESS_EMOJIS.uneasy },
  { emotion: 'Calm', label: 'Okay', icon: WELLNESS_EMOJIS.okay },
  { emotion: 'Happy', label: 'Good', icon: WELLNESS_EMOJIS.good },
  { emotion: 'Inspired', label: 'Bright', icon: WELLNESS_EMOJIS.bright },
] as const;

export default function Mood() {
  const router = useRouter();
  const log = useMutation(api.reflections.logMood);
  const [mood, setMood] = useState('');
  const [intensity, setIntensity] = useState(3);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function save() {
    if (busy || !mood || !intensity) return;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      await log({ emotion: mood, intensity, note: note.trim() || undefined });
      setMood('');
      setIntensity(3);
      setNote('');
      setNotice('Check-in saved. Thanks for noticing how today feels.');
    } catch {
      setError('Couldn’t save your check-in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace('/(drawer)/(tabs)/wellness');

  return (
    <SoulScreen title="Daily Mood Check-in" eyebrow="SOULKINDRED" onBack={goBack}>
      <GlassCard>
        <DisplayTitle size={26}>How does today feel?</DisplayTitle>
        <BodyText>There are no right answers. You can skip this any time.</BodyText>

        {/* 2-column Figma mood emoji grid */}
        <View style={styles.moodGrid}>
          {MOOD_TILES.map((item) => {
            const selected = mood === item.emotion;
            return (
              <Pressable
                key={item.emotion}
                disabled={busy}
                onPress={() => setMood(item.emotion)}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                accessibilityState={{ selected, disabled: busy }}
                style={({ pressed }) => [
                  styles.moodTile,
                  selected && styles.moodTileSelected,
                  pressed && styles.pressed,
                ]}
              >
                <ExpoImage source={item.icon} style={styles.moodEmoji} contentFit="contain" />
                <Text style={[styles.moodLabel, selected && { color: '#FFFFFF' }]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.intensityBlock}>
          <FieldLabel>How strong is that feeling? (1 mild · 5 strong)</FieldLabel>
          <View style={styles.intensityRow}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Chip
                key={value}
                label={String(value)}
                selected={intensity === value}
                disabled={busy}
                onPress={() => setIntensity(value)}
              />
            ))}
          </View>
        </View>

        <View style={styles.noteBlock}>
          <FieldLabel>Private note (optional)</FieldLabel>
          <TextInput
            accessibilityLabel="Optional mood note"
            value={note}
            onChangeText={setNote}
            editable={!busy}
            maxLength={500}
            multiline
            textAlignVertical="top"
            placeholder="A few private words for yourself..."
            placeholderTextColor="rgba(159, 178, 204, 0.55)"
            style={[SOUL_INPUT_STYLE, styles.noteInput]}
          />
        </View>

        {!!notice && <Text style={styles.notice}>{notice}</Text>}
        {!!error && <BodyText alert>{error}</BodyText>}

        <View style={styles.btnRow}>
          <GradientButton
            label={busy ? 'Saving…' : 'Save check-in'}
            disabled={busy || !mood || !intensity}
            onPress={() => void save()}
          />
          <GlassButton label="Skip" disabled={busy} onPress={goBack} />
        </View>
      </GlassCard>

      <View style={styles.footerBtns}>
        <GlassButton
          full
          icon="analytics-outline"
          label="View Wellness Insights"
          onPress={() => router.push('/(drawer)/insights')}
        />
        <GlassButton
          full
          icon="help-circle-outline"
          label="Get free help"
          onPress={() => router.push('/get-help')}
        />
      </View>
    </SoulScreen>
  );
}

const styles = StyleSheet.create({
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  moodTile: {
    width: '47.5%',
    minHeight: 108,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.28)',
    backgroundColor: 'rgba(8, 17, 38, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    gap: 8,
  },
  moodTileSelected: {
    borderWidth: 1.5,
    borderColor: SOUL_COLORS.cyan,
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
  },
  moodEmoji: {
    width: 44,
    height: 44,
  },
  moodLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 15,
    color: SOUL_COLORS.moonlight,
  },
  intensityBlock: {
    gap: 8,
    marginTop: 4,
  },
  intensityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  noteBlock: {
    gap: 8,
  },
  noteInput: {
    minHeight: 88,
    paddingTop: 12,
  },
  notice: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: '#5EEAD4',
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  footerBtns: {
    gap: 10,
  },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
});
