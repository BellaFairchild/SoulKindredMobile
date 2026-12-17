import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useAppStore } from '@/state/store';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { elevenLabsService } from '@/services/elevenlabs';
import {
  VOICE_ENABLED,
  VOICE_COMING_SOON_TITLE,
  VOICE_COMING_SOON_MESSAGE,
} from '@/constants/features';
import { COMPANION_VOICES as FALLBACK_VOICES } from '@/utils/constants';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

type VoiceRecord = {
  voice_id?: string;
  id?: string;
  name: string;
  gender?: string;
  description?: string;
  labels?: {
    gender?: string;
    accent?: string;
    description?: string;
    use_case?: string;
  };
};

type GenderFilter = 'All' | 'Female' | 'Male';

const getFlag = (accent: string) => {
  const a = accent.toLowerCase().trim();
  if (a.includes('american') || a.includes('usa')) return '🇺🇸';
  if (a.includes('british') || a.includes('uk')) return '🇬🇧';
  if (a.includes('australian')) return '🇦🇺';
  if (a.includes('irish')) return '🇮🇪';
  if (a.includes('indian')) return '🇮🇳';
  if (a.includes('italian')) return '🇮🇹';
  if (a.includes('german')) return '🇩🇪';
  if (a.includes('spanish')) return '🇪🇸';
  if (a.includes('mexican')) return '🇲🇽';
  if (a.includes('canadian')) return '🇨🇦';
  return '✨';
};

export default function VoiceSettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const { companionVoiceId, setCompanionVoiceId, companionName } = useAppStore();
  const { speak, stop, isSpeaking } = useTextToSpeech();

  const [voices, setVoices] = useState<VoiceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(companionVoiceId);
  const [query, setQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('All');

  useEffect(() => {
    let active = true;
    const loadVoices = async () => {
      setIsLoading(true);
      try {
        const fetched = await elevenLabsService.getVoices();
        if (!active) return;
        if (fetched && fetched.length > 0) {
          const sorted = [...fetched].sort((a: any, b: any) => {
            if (a.voice_id === 'Awx8TeMHHpDzbm42nIB6') return -1;
            if (b.voice_id === 'Awx8TeMHHpDzbm42nIB6') return 1;
            if (a.voice_id === '21m00Tcm4TlvDq8ikWAM') return -1;
            if (b.voice_id === '21m00Tcm4TlvDq8ikWAM') return 1;
            return (a.name || '').localeCompare(b.name || '');
          });
          setVoices(sorted);
        } else {
          setVoices(FALLBACK_VOICES.map((v) => ({ voice_id: v.id, ...v })));
        }
      } catch {
        if (active) {
          setVoices(FALLBACK_VOICES.map((v) => ({ voice_id: v.id, ...v })));
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    loadVoices();
    return () => {
      active = false;
      stop();
    };
  }, []);

  useEffect(() => {
    if (!isSpeaking) {
      setPlayingVoiceId(null);
    }
  }, [isSpeaking]);

  const filteredVoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return voices.filter((v) => {
      const gender = (v.labels?.gender || v.gender || '').toLowerCase();
      if (genderFilter === 'Female' && !gender.includes('female')) return false;
      if (genderFilter === 'Male' && !(gender.includes('male') && !gender.includes('female'))) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        v.name,
        v.labels?.accent,
        v.labels?.description,
        v.description,
        gender,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [voices, query, genderFilter]);

  const selectedVoice = useMemo(
    () => voices.find((v) => (v.voice_id || v.id) === selectedId),
    [voices, selectedId]
  );

  const displayCompanion =
    companionName && companionName !== 'Soul Kindred' ? companionName : 'Aria';

  const handlePreview = async (voiceId: string, name: string) => {
    if (!VOICE_ENABLED) {
      Alert.alert(VOICE_COMING_SOON_TITLE, VOICE_COMING_SOON_MESSAGE);
      return;
    }
    if (playingVoiceId === voiceId) {
      stop();
      setPlayingVoiceId(null);
    } else {
      setPlayingVoiceId(voiceId);
      await speak(`Hello, I am ${name}. I am right here with you.`, voiceId);
    }
  };

  const handleSave = () => {
    if (!selectedId) return;
    stop();
    setCompanionVoiceId(selectedId);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(drawer)/companion');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="COMPANION VOICE"
        title="Choose a voice"
        accentColor={SANCTUARY_TOKENS.cyan}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 110 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          {/* Beta / Coming Soon Notice */}
          {!VOICE_ENABLED && (
            <LuminousGlass radius={20} showTopLightPass contentStyle={styles.noticeCard}>
              <View style={styles.noticeIcon}>
                <Ionicons name="sparkles" size={18} color={SANCTUARY_TOKENS.gold} />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.noticeTitle}>{VOICE_COMING_SOON_TITLE}</Text>
                <Text style={styles.noticeBody}>
                  {VOICE_COMING_SOON_MESSAGE} Pick a favorite voice for {displayCompanion} now so it is saved for launch.
                </Text>
              </View>
            </LuminousGlass>
          )}

          {/* Active Selection Summary */}
          <LuminousGlass radius={20} contentStyle={styles.summaryRow}>
            <View style={styles.summaryBadge}>
              <Ionicons name="mic-outline" size={20} color={SANCTUARY_TOKENS.cyan} />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.summaryKicker}>SELECTED VOICE</Text>
              <Text style={styles.summaryValue}>
                {selectedVoice ? selectedVoice.name : 'Choose a voice below'}
              </Text>
            </View>
            <View style={styles.countPill}>
              <Text style={styles.countText}>{filteredVoices.length} available</Text>
            </View>
          </LuminousGlass>

          {/* Search & Filter Row */}
          <View style={styles.filterBlock}>
            <View style={styles.searchWrap}>
              <Ionicons
                name="search"
                size={16}
                color="rgba(166, 202, 226, 0.7)"
                style={{ marginRight: 8 }}
              />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Filter by name, tone, or accent..."
                placeholderTextColor="rgba(166, 202, 226, 0.5)"
                style={styles.searchInput}
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color="rgba(166, 202, 226, 0.7)" />
                </Pressable>
              )}
            </View>

            <View style={styles.filterPills}>
              {(['All', 'Female', 'Male'] as GenderFilter[]).map((tab) => {
                const active = genderFilter === tab;
                return (
                  <Pressable
                    key={tab}
                    onPress={() => setGenderFilter(tab)}
                    style={({ pressed }) => [
                      styles.filterChip,
                      active && styles.filterChipActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {tab}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Voice Cards */}
          {isLoading ? (
            <LuminousGlass radius={24} contentStyle={styles.loadingCard}>
              <ActivityIndicator size="large" color={SANCTUARY_TOKENS.cyan} />
              <Text style={styles.loadingText}>Tuning sanctuary voices...</Text>
            </LuminousGlass>
          ) : filteredVoices.length === 0 ? (
            <LuminousGlass radius={24} contentStyle={styles.loadingCard}>
              <Ionicons name="volume-mute-outline" size={28} color={SANCTUARY_TOKENS.textMuted} />
              <Text style={styles.loadingText}>No voices match that filter.</Text>
            </LuminousGlass>
          ) : (
            <View style={[styles.grid, isWide && styles.gridWide]}>
              {filteredVoices.map((item) => {
                const id = item.voice_id || item.id || item.name;
                const isSelected = selectedId === id;
                const isPlaying = playingVoiceId === id;
                const gender = item.labels?.gender || item.gender || 'Neutral';
                const accent = item.labels?.accent || '';
                const desc = item.labels?.description || item.description || '';
                const flag = accent ? getFlag(accent) : '✨';

                return (
                  <Pressable
                    key={id}
                    onPress={() => setSelectedId(id)}
                    style={({ pressed }) => [
                      styles.cardWrap,
                      isWide && styles.cardWrapWide,
                      pressed && styles.pressed,
                    ]}
                  >
                    <LuminousGlass
                      radius={20}
                      strongBorder={isSelected}
                      showTopLightPass={isSelected}
                      style={[
                        styles.voiceCard,
                        isSelected && styles.voiceCardSelected,
                      ]}
                      contentStyle={styles.voiceCardContent}
                    >
                      <View style={styles.flex1}>
                        <View style={styles.voiceNameRow}>
                          <Text style={styles.voiceFlag}>{flag}</Text>
                          <Text style={styles.voiceName} numberOfLines={1}>
                            {item.name}
                          </Text>
                          {isSelected && (
                            <View style={styles.selectedTag}>
                              <Text style={styles.selectedTagText}>ACTIVE</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.voiceMeta} numberOfLines={1}>
                          {gender}
                          {accent ? ` · ${accent}` : ''}
                        </Text>
                        {!!desc && (
                          <Text style={styles.voiceDesc} numberOfLines={2}>
                            {desc}
                          </Text>
                        )}
                      </View>

                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          handlePreview(id, item.name);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Preview ${item.name} voice`}
                        style={({ pressed }) => [
                          styles.playBtn,
                          isPlaying && styles.playBtnActive,
                          !VOICE_ENABLED && styles.playBtnMuted,
                          pressed && styles.pressed,
                        ]}
                      >
                        {isPlaying ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Ionicons
                            name={VOICE_ENABLED ? 'play' : 'volume-medium-outline'}
                            size={17}
                            color={VOICE_ENABLED ? '#FFFFFF' : SANCTUARY_TOKENS.cyanSoft}
                            style={VOICE_ENABLED ? { marginLeft: 2 } : undefined}
                          />
                        )}
                      </Pressable>
                    </LuminousGlass>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating Save Footer */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={[styles.footerInner, isWide ? styles.maxWide : styles.maxMobile]}>
          <Pressable
            onPress={handleSave}
            disabled={!selectedId}
            accessibilityRole="button"
            accessibilityLabel="Save Voice"
            style={({ pressed }) => [
              styles.saveBtn,
              !selectedId && { opacity: 0.45 },
              pressed && styles.pressed,
            ]}
          >
            <LinearGradient
              colors={SANCTUARY_TOKENS.ctaGradient}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.saveBtnGrad}
            >
              <Text style={styles.saveBtnText}>Save Voice</Text>
              <Ionicons name="checkmark" size={18} color="#FFFFFF" />
            </LinearGradient>
          </Pressable>
        </View>
      </View>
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
  scrollContent: {
    paddingTop: 16,
  },
  container: {
    alignSelf: 'center',
    width: '100%',
    gap: 16,
  },
  maxWide: {
    maxWidth: 920,
    paddingHorizontal: 28,
  },
  maxMobile: {
    paddingHorizontal: 16,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
  },
  noticeIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(242, 208, 130, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(242, 208, 130, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.gold,
    marginBottom: 4,
  },
  noticeBody: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  summaryBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.5,
    color: SANCTUARY_TOKENS.cyan,
  },
  summaryValue: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 20,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 2,
  },
  countPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
  },
  countText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
  },
  filterBlock: {
    gap: 10,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(8, 17, 38, 0.78)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.3)',
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  filterPills: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(13, 27, 56, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.24)',
  },
  filterChipActive: {
    backgroundColor: 'rgba(92, 235, 255, 0.18)',
    borderColor: SANCTUARY_TOKENS.cyan,
  },
  filterChipText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
  },
  filterChipTextActive: {
    color: SANCTUARY_TOKENS.textPrimary,
  },
  loadingCard: {
    padding: 36,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    color: SANCTUARY_TOKENS.textMuted,
  },
  grid: {
    gap: 12,
  },
  gridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  cardWrap: {
    width: '100%',
  },
  cardWrapWide: {
    width: '48.8%',
  },
  voiceCard: {
    width: '100%',
  },
  voiceCardSelected: {
    ...Platform.select({
      web: {
        boxShadow: '0px 0px 24px 0px rgba(92, 235, 255, 0.35)',
      } as any,
      ios: {
        shadowColor: '#5CEBFF',
        shadowOpacity: 0.4,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 0 },
      },
    }),
  },
  voiceCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  voiceNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  voiceFlag: {
    fontSize: 16,
  },
  voiceName: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 18,
    color: SANCTUARY_TOKENS.textPrimary,
    flexShrink: 1,
  },
  selectedTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(92, 235, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.65)',
  },
  selectedTagText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1,
    color: SANCTUARY_TOKENS.cyanBright,
  },
  voiceMeta: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '600',
    fontSize: 12,
    color: SANCTUARY_TOKENS.cyanSoft,
    textTransform: 'capitalize',
  },
  voiceDesc: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    lineHeight: 17,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 4,
  },
  playBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(43, 110, 245, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(138, 246, 255, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnActive: {
    backgroundColor: '#7C3AED',
    borderColor: SANCTUARY_TOKENS.cyanBright,
  },
  playBtnMuted: {
    backgroundColor: 'rgba(16, 35, 70, 0.75)',
    borderColor: 'rgba(92, 235, 255, 0.35)',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 14,
    backgroundColor: 'rgba(7, 14, 32, 0.86)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(92, 235, 255, 0.18)',
  },
  footerInner: {
    alignSelf: 'center',
    width: '100%',
  },
  saveBtn: {
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
  },
  saveBtnGrad: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
