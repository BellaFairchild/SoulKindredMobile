import React, { useState, useMemo } from 'react';
import {
  Text,
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Platform,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useSoulKindred } from '@/state/useSoulKindred';
import { useAppStore } from '@/state/store';
import { tabBarScrollPadding } from '@/constants/layout';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { HOME_IMAGES, HOME_EMOJIS, HOME_SVG_ICONS } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuaryTopHeader, SANCTUARY_HEADER_HEIGHT } from '@/components/home/SanctuaryTopHeader';

const MOODS_DATA = [
  { label: 'Heavy', emoji: '😔', color: '#94A3B8' },
  { label: 'Quiet', emoji: '😐', color: '#7DD3FC' },
  { label: 'Grounded', emoji: '🙂', color: '#5CEBFF' },
  { label: 'Warm', emoji: '😊', color: '#A78BFA' },
  { label: 'Inspired', emoji: '✨', color: '#F2D082' },
] as const;

const SUGGESTED_TAGS = ['#Reflection', '#Gratitude', '#Work', '#Family', '#Rest', '#Clarity'] as const;

export default function JournalScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const { isRecording, isProcessing, startRecording, stopRecording } = useVoiceRecorder();
  const { displayName } = useSoulKindred();
  const companionName = useAppStore((s) => s.companionName);
  const daysTogether = useAppStore((s) => s.daysTogether);
  const addToVault = useAppStore((s) => s.addToVault);
  const completeDailyCheckIn = useAppStore((s) => s.completeDailyCheckIn);
  const vaultItems = useAppStore((s) => s.vaultItems);

  const [mood, setMood] = useState(2);
  const [reflection, setReflection] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>(['#Reflection']);
  const [gratitudes, setGratitudes] = useState(['', '', '']);
  const [isSaving, setIsSaving] = useState(false);

  const resolvedUserName =
    displayName && displayName.trim().length > 0 && displayName !== 'You' ? displayName : 'Jamie';
  const resolvedCompanion =
    companionName && companionName.trim().length > 0 && companionName !== 'Soul Kindred'
      ? companionName
      : 'Aria';

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
    []
  );

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleMicPress = async () => {
    if (isRecording) {
      const text = await stopRecording();
      if (text) {
        setReflection((prev) => prev + (prev ? ' ' : '') + text);
      }
    } else {
      await startRecording();
    }
  };

  const handleSave = () => {
    const hasGratitude = gratitudes.some((g) => g.trim().length > 0);
    if (!reflection.trim() && !hasGratitude) {
      Alert.alert('Take your time', 'Write a few words or one small gratitude before saving.');
      return;
    }

    setIsSaving(true);
    completeDailyCheckIn(mood);

    const selectedMood = MOODS_DATA[mood];
    const gratitudeTags = gratitudes
      .filter((g) => g.trim().length > 0)
      .map((g) => `#${g.trim().split(/\s+/).slice(0, 2).join('')}`);

    addToVault({
      id: Date.now().toString(),
      type: 'journal',
      title: `Reflection · ${selectedMood.label}`,
      content: reflection.trim() || gratitudes.filter(Boolean).join(' • '),
      date: new Date().toISOString(),
      mood: selectedMood.label,
      moodColor: selectedMood.color,
      tags: Array.from(new Set([...selectedTags, ...gratitudeTags])),
    });

    setIsSaving(false);
    setReflection('');
    setGratitudes(['', '', '']);
    Alert.alert('Saved to your Vault', 'Your reflection has been quietly kept for you.');
  };

  const recentJournals = useMemo(
    () => vaultItems.filter((item) => item.type === 'journal').slice(0, 3),
    [vaultItems]
  );

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuaryTopHeader />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + SANCTUARY_HEADER_HEIGHT + (isWide ? 28 : 18),
            paddingBottom: tabBarScrollPadding(insets.bottom),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={isWide ? styles.maxContentWide : styles.maxContentMobile}>
          {/* Page Header */}
          <View style={[styles.headerRow, !isWide && styles.headerRowStacked]}>
            <View style={styles.headerLeft}>
              <View style={styles.eyebrowRow}>
                <ExpoImage
                  source={HOME_SVG_ICONS.moon.source}
                  style={{ width: 20, height: 20 }}
                  contentFit="contain"
                />
                <Text style={styles.eyebrowText}>{todayLabel.toUpperCase()} · REFLECTION LAKE</Text>
              </View>
              <Text style={[styles.pageTitle, !isWide && styles.pageTitleMobile]}>
                {greeting}, {resolvedUserName}
                <Text style={styles.cyanAccent}>.</Text>
              </Text>
              <Text style={styles.pageSub}>
                “Growth begins when we slow down long enough to listen to ourselves.”
              </Text>
            </View>

            <Pressable
              onPress={() => router.push('/(drawer)/vault')}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <LuminousGlass radius={16} contentStyle={styles.vaultPillContent}>
                <ExpoImage
                  source={HOME_SVG_ICONS.calendar.source}
                  style={{ width: 22, height: 22 }}
                  contentFit="contain"
                />
                <Text style={styles.vaultPillText}>
                  <Text style={styles.vaultPillBold}>Day {daysTogether}</Text> · Open Soul Vault
                </Text>
                <ExpoImage
                  source={HOME_SVG_ICONS.chevronRight.source}
                  style={{ width: 18, height: 18 }}
                  contentFit="contain"
                />
              </LuminousGlass>
            </Pressable>
          </View>

          {/* Main 2-Column Layout on Wide / Stacked on Mobile */}
          <View style={[styles.grid, isWide ? styles.gridWide : styles.gridStacked]}>
            {/* Left Primary Column: Mood + Reflection Editor */}
            <View style={styles.primaryCol}>
              {/* Mood Check-In Card */}
              <LuminousGlass radius={24} showTopLightPass contentStyle={styles.cardPad}>
                <View style={styles.cardHeaderRow}>
                  <View style={styles.kickerRow}>
                    <ExpoImage
                      source={HOME_SVG_ICONS.heart.source}
                      style={{ width: 20, height: 20 }}
                      contentFit="contain"
                    />
                    <Text style={styles.cardKicker}>EMOTIONAL WEATHER</Text>
                  </View>
                  <ExpoImage
                    source={HOME_EMOJIS.checkin}
                    style={{ width: 34, height: 34 }}
                    contentFit="contain"
                  />
                </View>

                <Text style={styles.cardTitle}>How are you feeling right now?</Text>

                <View style={styles.moodRow}>
                  {MOODS_DATA.map((m, idx) => {
                    const active = idx === mood;
                    return (
                      <Pressable
                        key={m.label}
                        onPress={() => setMood(idx)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={`Mood: ${m.label}`}
                        style={[styles.moodTile, active && styles.moodTileActive]}
                      >
                        <Text style={styles.moodEmoji}>{m.emoji}</Text>
                        <Text style={[styles.moodLabel, active && styles.moodLabelActive]}>
                          {m.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </LuminousGlass>

              {/* Today's Reflection Editor */}
              <LuminousGlass radius={24} showTopLightPass contentStyle={styles.cardPad}>
                <View style={styles.cardHeaderRow}>
                  <View>
                    <Text style={styles.cardKicker}>PRIVATE PAGE</Text>
                    <Text style={styles.cardTitle}>Today’s Reflection</Text>
                  </View>
                  <Pressable
                    onPress={handleMicPress}
                    accessibilityRole="button"
                    accessibilityLabel={isRecording ? 'Stop voice note' : 'Record voice note'}
                    style={({ pressed }) => [
                      styles.micBtn,
                      isRecording && styles.micBtnRecording,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name={isRecording ? 'stop' : isProcessing ? 'ellipsis-horizontal' : 'mic-outline'}
                      size={20}
                      color="#FFFFFF"
                    />
                  </Pressable>
                </View>
                <Text style={styles.cardSub}>
                  What lingered in your mind today, even briefly?
                </Text>

                <View style={styles.editorBox}>
                  <TextInput
                    style={styles.editorInput}
                    placeholder="Start writing freely... your words stay private in your sanctuary."
                    placeholderTextColor="rgba(166, 202, 226, 0.5)"
                    multiline
                    value={reflection}
                    onChangeText={setReflection}
                    textAlignVertical="top"
                  />
                </View>

                {/* Tags */}
                <View style={styles.tagRow}>
                  {SUGGESTED_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <Pressable
                        key={tag}
                        onPress={() => toggleTag(tag)}
                        style={[styles.tagChip, active && styles.tagChipActive]}
                      >
                        <Text style={[styles.tagText, active && styles.tagTextActive]}>{tag}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Primary Save CTA */}
                <Pressable
                  onPress={handleSave}
                  disabled={isSaving}
                  accessibilityRole="button"
                  accessibilityLabel="Save reflection entry"
                  style={({ pressed }) => [styles.saveBtnWrap, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={SANCTUARY_TOKENS.ctaGradient}
                    locations={[0.06, 0.48, 0.94]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.saveBtn}
                  >
                    {isSaving ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <>
                        <Text style={styles.saveBtnText}>Save Reflection</Text>
                        <ExpoImage
                          source={HOME_SVG_ICONS.arrowWhite.source}
                          style={{ width: 20, height: 20 }}
                          contentFit="contain"
                        />
                      </>
                    )}
                  </LinearGradient>
                </Pressable>
              </LuminousGlass>
            </View>

            {/* Right Rail: Aria Remembers + Gratitude + Recent Pages */}
            <View style={[styles.sideCol, isWide ? styles.sideColWide : styles.sideColMobile]}>
              {/* Companion Memory Prompt */}
              <LuminousGlass radius={24} showTopLightPass contentStyle={styles.cardPad}>
                <View style={styles.memoryHeader}>
                  <View style={styles.memoryAvatarRing}>
                    <ExpoImage
                      source={HOME_IMAGES.companionAvatar}
                      style={styles.memoryAvatar}
                      contentFit="cover"
                    />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={styles.cardKicker}>{resolvedCompanion.toUpperCase()} REMEMBERS</Text>
                    <Text style={styles.memoryTitle}>A gentle thread</Text>
                  </View>
                </View>
                <Text style={styles.memoryQuote}>
                  “Earlier this week you wanted more unhurried evenings. Did you find a quiet pocket of time for yourself today?”
                </Text>
              </LuminousGlass>

              {/* Gratitude Moment */}
              <LuminousGlass radius={24} contentStyle={styles.cardPad}>
                <View style={styles.kickerRow}>
                  <ExpoImage
                    source={HOME_EMOJIS.spark}
                    style={{ width: 18, height: 18 }}
                    contentFit="contain"
                  />
                  <Text style={styles.goldKicker}>GRATITUDE MOMENT</Text>
                </View>
                <Text style={styles.cardTitleSmall}>Three small bright spots</Text>

                <View style={styles.gratitudeList}>
                  {[0, 1, 2].map((i) => (
                    <View key={i} style={styles.gratitudeRow}>
                      <Text style={styles.gratitudeNum}>{i + 1}.</Text>
                      <TextInput
                        style={styles.gratitudeInput}
                        placeholder="I’m grateful for..."
                        placeholderTextColor="rgba(166, 202, 226, 0.48)"
                        value={gratitudes[i]}
                        onChangeText={(val) => {
                          const next = [...gratitudes];
                          next[i] = val;
                          setGratitudes(next);
                        }}
                      />
                    </View>
                  ))}
                </View>
              </LuminousGlass>

              {/* Recent Saved Pages */}
              {recentJournals.length > 0 && (
                <LuminousGlass radius={24} contentStyle={styles.cardPad}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardTitleSmall}>Recent Pages</Text>
                    <Pressable onPress={() => router.push('/(drawer)/vault')}>
                      <Text style={styles.linkCyan}>See Vault →</Text>
                    </Pressable>
                  </View>
                  <View style={styles.recentList}>
                    {recentJournals.map((entry) => (
                      <View key={entry.id} style={styles.recentItem}>
                        <Text style={styles.recentTitle} numberOfLines={1}>
                          {entry.title}
                        </Text>
                        <Text style={styles.recentBody} numberOfLines={2}>
                          {entry.content}
                        </Text>
                      </View>
                    ))}
                  </View>
                </LuminousGlass>
              )}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
  },
  flex1: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  maxContentWide: {
    maxWidth: 1232,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 28,
  },
  maxContentMobile: {
    width: '100%',
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerRowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flexShrink: 1,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyebrowText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 1.9,
    color: SANCTUARY_TOKENS.cyan,
  },
  pageTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 46,
    lineHeight: 52,
    letterSpacing: -1.3,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 6,
  },
  pageTitleMobile: {
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
  },
  cyanAccent: {
    color: SANCTUARY_TOKENS.cyan,
  },
  pageSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 22,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 6,
  },
  vaultPillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  vaultPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    color: SANCTUARY_TOKENS.textMuted,
  },
  vaultPillBold: {
    fontWeight: '800',
    color: SANCTUARY_TOKENS.textPrimary,
  },
  grid: {
    marginTop: 24,
    gap: 20,
  },
  gridWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  gridStacked: {
    flexDirection: 'column',
  },
  primaryCol: {
    flex: 1,
    gap: 20,
  },
  sideCol: {
    gap: 16,
  },
  sideColWide: {
    width: 360,
  },
  sideColMobile: {
    width: '100%',
  },
  cardPad: {
    padding: 20,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1.4,
    color: SANCTUARY_TOKENS.cyan,
  },
  goldKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1.4,
    color: SANCTUARY_TOKENS.gold,
  },
  cardTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 26,
    lineHeight: 32,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 6,
  },
  cardTitleSmall: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 21,
    lineHeight: 28,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 4,
  },
  cardSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 20,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 4,
  },
  moodRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  moodTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.2)',
    backgroundColor: 'rgba(7, 15, 34, 0.65)',
  },
  moodTileActive: {
    borderColor: SANCTUARY_TOKENS.cyanBright,
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
  },
  moodEmoji: {
    fontSize: 26,
  },
  moodLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    fontWeight: '600',
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 6,
  },
  moodLabelActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  micBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(21, 43, 84, 0.85)',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.glassBorderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micBtnRecording: {
    backgroundColor: '#DC2626',
    borderColor: '#FCA5A5',
  },
  editorBox: {
    marginTop: 14,
    minHeight: 190,
    borderRadius: 16,
    backgroundColor: 'rgba(6, 13, 30, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.24)',
    padding: 16,
  },
  editorInput: {
    flex: 1,
    minHeight: 158,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 16,
    lineHeight: 24,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  tagChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.24)',
    backgroundColor: 'rgba(10, 22, 48, 0.65)',
  },
  tagChipActive: {
    borderColor: SANCTUARY_TOKENS.cyan,
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
  },
  tagText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    fontWeight: '700',
    color: SANCTUARY_TOKENS.textMuted,
  },
  tagTextActive: {
    color: '#FFFFFF',
  },
  saveBtnWrap: {
    marginTop: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0px 0px 20px 0px rgba(82, 235, 255, 0.45), 0px 6px 20px 0px rgba(168, 85, 247, 0.55)',
      } as any,
    }),
  },
  saveBtn: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  saveBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: '#FFFFFF',
  },
  memoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  memoryAvatarRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(103, 243, 255, 0.6)',
    overflow: 'hidden',
  },
  memoryAvatar: {
    width: '100%',
    height: '100%',
  },
  memoryTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 19,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 2,
  },
  memoryQuote: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 22,
    color: SANCTUARY_TOKENS.textQuote,
  },
  gratitudeList: {
    marginTop: 12,
    gap: 10,
  },
  gratitudeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(6, 13, 30, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.22)',
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  gratitudeNum: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.gold,
    width: 18,
  },
  gratitudeInput: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
    paddingVertical: 10,
  },
  linkCyan: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    color: SANCTUARY_TOKENS.cyan,
  },
  recentList: {
    marginTop: 12,
    gap: 10,
  },
  recentItem: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(6, 13, 30, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.16)',
  },
  recentTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  recentBody: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 3,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
