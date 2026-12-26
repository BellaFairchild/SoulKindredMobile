import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Share,
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useConvexConnectionState, useMutation, useQuery } from 'convex/react';
import { useIsFocused } from '@react-navigation/native';
import * as Crypto from 'expo-crypto';

import { api } from '../../../convex/_generated/api';
import { useAuroraAccountData } from '@/hooks/useAuroraAccountData';
import { useTheme } from '@/context/AppTheme';
import { ownMatchingJournalRows, prepareJournalExport, confirmedJournalExport, type JournalExportConfirmation } from '@/lib/journalExport';
import { latestMappedCheckinToday, latestMappedMood, moodLocalDate, QUICK_CHECKIN_INTENSITY, type AuroraEmotion } from '@/lib/auroraMood';
import {
  applyConfirmedMoodSave,
  beginMoodSave,
  confirmMoodSave,
  createMoodCheckinState,
  isolateMoodCheckinState,
  syncMoodCheckinFromHistory,
  visibleMoodNotice,
} from '@/lib/moodCheckin';
import type { Id } from '../../../convex/_generated/dataModel';
import { tabBarScrollPadding } from '@/constants/layout';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import {
  SanctuaryTopHeader,
  SANCTUARY_HEADER_HEIGHT,
} from '@/components/home/SanctuaryTopHeader';
import { MoodCheckInSlider } from '@/components/mood/MoodCheckInSlider';

const JOURNAL_CTA_GRADIENT = ['#0878A8', '#2563EB', '#6D28D9'] as const;

const PROMPTS = [
  'What felt heavy today, and what felt unexpectedly gentle?',
  'Name one quiet thing you are grateful made it through the day with you.',
  'If you could set one worry down for tonight, what would it be?',
];

export default function JournalScreen() {
  const account = useAuroraAccountData();
  if (!account.ready || !account.userId) return <ActivityIndicator accessibilityLabel="Loading your journal" />;
  return <AccountJournal key={account.userId} userId={account.userId} />;
}

function AccountJournal({ userId }: { userId: string }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;
  const isFocused = useIsFocused();
  const { theme } = useTheme();
  const light = theme.mode === 'light';
  const account = useAuroraAccountData();
  const { isWebSocketConnected } = useConvexConnectionState();

  const entries = useQuery(api.reflections.journal);
  const moodRows = useQuery(api.reflections.recentMoods);
  const isAuthenticated = true;
  const create = useMutation(api.reflections.createEntry);
  const edit = useMutation(api.reflections.editEntry);
  const remove = useMutation(api.reflections.deleteEntry);
  const saveCheckin = useMutation(api.progress.recordAuroraCheckin);

  const [editing, setEditing] = useState<Id<'journals'> | 'new' | null>(null);
  const [draft, setDraft] = useState('');
  const [original, setOriginal] = useState('');
  const [query, setQuery] = useState('');
  const [exportConfirmation, setExportConfirmation] = useState<JournalExportConfirmation | null>(null);
  const [exporting, setExporting] = useState(false);
  const exportLock = useRef(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const [clock, setClock] = useState(() => Date.now());
  const ownedMoods = moodRows?.filter(row => row.userId === userId);
  const restoredToday = latestMappedCheckinToday(ownedMoods, account.timeZone, Date.now());
  const lastMood = latestMappedMood(ownedMoods);
  const localDate = moodLocalDate(Date.now(), account.timeZone);
  const [moodState, setMoodState] = useState(() => createMoodCheckinState(userId, restoredToday, lastMood, localDate));
  const moodStateRef = useRef(moodState);
  const moodLock = useRef(false);
  const moodHistoryRef = useRef({ ownedMoods, timeZone: account.timeZone });
  moodStateRef.current = moodState;
  moodHistoryRef.current = { ownedMoods, timeZone: account.timeZone };

  useEffect(() => {
    setClock(Date.now());
    const timer = setInterval(() => setClock(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [isFocused]);

  useEffect(() => {
    setMoodState(current => isolateMoodCheckinState(current, userId, restoredToday, lastMood, localDate));
  }, [userId, restoredToday, lastMood, localDate]);

  useEffect(() => {
    if (moodRows === undefined) return;
    setMoodState(current => {
      if (current.accountId !== userId) return current;
      const next = syncMoodCheckinFromHistory(current, restoredToday, lastMood, localDate);
      moodStateRef.current = next;
      return next;
    });
  }, [moodRows, restoredToday, lastMood, userId, clock, localDate]);

  async function chooseMood(mood: AuroraEmotion) {
    if (moodLock.current) return;
    let current = moodStateRef.current;
    if (current.status === 'error' && restoredToday && restoredToday === current.pendingMood && mood !== current.pendingMood) {
      current = syncMoodCheckinFromHistory(current, restoredToday, lastMood, localDate);
      moodStateRef.current = current;
      setMoodState(current);
    }
    const startedLocalDate = moodLocalDate(Date.now(), account.timeZone);
    const started = beginMoodSave(current, mood, Crypto.randomUUID(), startedLocalDate);
    moodStateRef.current = started.state;
    setMoodState(started.state);
    if (!started.shouldWrite) return;
    if (!isWebSocketConnected) {
      const failed = confirmMoodSave(started.state, false, startedLocalDate);
      moodStateRef.current = failed;
      setMoodState(failed);
      return;
    }
    moodLock.current = true;
    try {
      const result = await saveCheckin({
        eventId: started.state.pendingEventId!,
        timeZone: account.timeZone,
        emotion: mood,
        intensity: QUICK_CHECKIN_INTENSITY,
      });
      const now = Date.now();
      const currentLocalDate = moodLocalDate(now, account.timeZone);
      const savedLocalDate = typeof result?.timestamp === "number"
        ? moodLocalDate(result.timestamp, account.timeZone)
        : startedLocalDate;
      const latestHistory = moodHistoryRef.current;
      const restoredNow = latestMappedCheckinToday(latestHistory.ownedMoods, latestHistory.timeZone, now);
      const lastMoodNow = latestMappedMood(latestHistory.ownedMoods);
      setMoodState(currentState => {
        if (currentState.accountId !== userId) return currentState;
        const confirmed = applyConfirmedMoodSave(
          currentState,
          Boolean(result?.saved),
          savedLocalDate,
          currentLocalDate,
          restoredNow,
          lastMoodNow,
        );
        const next = syncMoodCheckinFromHistory(confirmed, restoredNow, lastMoodNow, currentLocalDate);
        moodStateRef.current = next;
        return next;
      });
    } catch {
      const now = Date.now();
      const currentLocalDate = moodLocalDate(now, account.timeZone);
      const latestHistory = moodHistoryRef.current;
      const restoredNow = latestMappedCheckinToday(latestHistory.ownedMoods, latestHistory.timeZone, now);
      const lastMoodNow = latestMappedMood(latestHistory.ownedMoods);
      setMoodState(currentState => {
        if (currentState.accountId !== userId) return currentState;
        const failed = confirmMoodSave(currentState, false, startedLocalDate);
        const next = syncMoodCheckinFromHistory(failed, restoredNow, lastMoodNow, currentLocalDate);
        moodStateRef.current = next;
        return next;
      });
    } finally {
      moodLock.current = false;
    }
  }

  const filteredEntries = useMemo(() => ownMatchingJournalRows(entries, userId, query), [entries, userId, query]);

  const confirmedMessage = useMemo(
    () => confirmedJournalExport(exportConfirmation, filteredEntries, userId, query),
    [exportConfirmation, filteredEntries, userId, query],
  );

  useEffect(() => {
    if (exportConfirmation && (!isFocused || confirmedMessage === null)) setExportConfirmation(null);
  }, [exportConfirmation, confirmedMessage, isFocused]);

  function changeSearch(value: string) {
    setExportConfirmation(null);
    setQuery(value);
  }

  function beginExport() {
    if (!isFocused || exportLock.current) return;
    setExportConfirmation(prepareJournalExport(filteredEntries, userId, query));
  }

  async function handleExport() {
    // Revalidate the exact current selection before opening native sharing.
    const message = confirmedJournalExport(exportConfirmation, filteredEntries, userId, query);
    if (!isFocused || exportLock.current || message === null) return;
    exportLock.current = true;
    setExportConfirmation(null);
    setExporting(true);
    try {
      await Share.share({ title: 'SoulKindred Journal Export', message });
    } catch {
      Alert.alert('Could not open sharing', 'Your entries remain in your private journal.');
    } finally {
      exportLock.current = false;
      setExporting(false);
    }
  }

  function close() {
    setEditing(null);
    setDraft('');
    setOriginal('');
    setConfirmDelete(false);
    setDiscard(false);
    setError('');
  }

  function open(id: Id<'journals'> | 'new', text = '') {
    setExportConfirmation(null);
    setEditing(id);
    setDraft(text);
    setOriginal(text);
    setConfirmDelete(false);
    setDiscard(false);
    setError('');
  }

  async function commit(deleting = false) {
    if (!editing || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      if (deleting && editing !== 'new') {
        await remove({ id: editing });
      } else if (editing === 'new') {
        await create({ text: draft.trim() });
      } else {
        await edit({ id: editing, text: draft.trim() });
      }
      close();
    } catch {
      setError(
        deleting
          ? 'Couldn’t delete the entry. Please try again.'
          : 'Couldn’t save the entry. Your writing is still safe right here.'
      );
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  return (
    <View style={[styles.root, light && styles.rootLight]}>
      <StatusBar style={light ? 'dark' : 'light'} />
      {light ? <View style={[StyleSheet.absoluteFill, { backgroundColor: '#F6F8FF' }]} /> : <SanctuaryAuroraBackdrop />}
      <SanctuaryTopHeader />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + SANCTUARY_HEADER_HEIGHT + 18,
            paddingBottom: tabBarScrollPadding(insets.bottom) + 28,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={[styles.kicker, light && styles.kickerLight]}>PRIVATE REFLECTIONS</Text>
              <Text style={[styles.title, light && styles.titleLight]}>
                {editing ? 'Journal Entry' : 'Your Journal'}
                <Text style={{ color: light ? '#0878A8' : SANCTUARY_TOKENS.cyan }}>.</Text>
              </Text>
            </View>
          </View>

          {editing ? (
            <LuminousGlass radius={26} showTopLightPass contentStyle={styles.editorCard}>
              <Text style={styles.editorHint}>
                Private to your sanctuary. Take all the time you need.
              </Text>

              <TextInput
                accessibilityLabel="Journal entry"
                multiline
                textAlignVertical="top"
                value={draft}
                onChangeText={setDraft}
                editable={!busy}
                maxLength={6000}
                placeholder="What is on your mind tonight?"
                placeholderTextColor="rgba(166, 202, 226, 0.5)"
                style={styles.editorInput}
              />

              {!!error && (
                <Text accessibilityRole="alert" style={styles.errorBanner}>
                  {error}
                </Text>
              )}

              {discard ? (
                <View style={styles.confirmBox}>
                  <Text style={styles.confirmTitle}>Discard your unsaved changes?</Text>
                  <View style={styles.actionRow}>
                    <Pressable
                      onPress={() => setDiscard(false)}
                      style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.secondaryBtnText}>Keep Writing</Text>
                    </Pressable>
                    <Pressable
                      onPress={close}
                      style={({ pressed }) => [styles.dangerBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.dangerBtnText}>Discard</Text>
                    </Pressable>
                  </View>
                </View>
              ) : confirmDelete ? (
                <View style={styles.confirmBox}>
                  <Text style={styles.confirmTitle}>Delete this entry permanently?</Text>
                  <View style={styles.actionRow}>
                    <Pressable
                      disabled={busy}
                      onPress={() => setConfirmDelete(false)}
                      style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.secondaryBtnText}>Keep Entry</Text>
                    </Pressable>
                    <Pressable
                      disabled={busy}
                      onPress={() => void commit(true)}
                      style={({ pressed }) => [styles.dangerBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.dangerBtnText}>
                        {busy ? 'Deleting…' : 'Delete Forever'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.editorActions}>
                  <Pressable
                    disabled={busy || !draft.trim()}
                    onPress={() => void commit(false)}
                    style={({ pressed }) => [
                      styles.ctaWrap,
                      (!draft.trim() || busy) && { opacity: 0.45 },
                      pressed && styles.pressed,
                    ]}
                  >
                    <LinearGradient
                      colors={SANCTUARY_TOKENS.ctaGradient}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.ctaGrad}
                    >
                      <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                      <Text style={styles.ctaText}>{busy ? 'Saving…' : 'Save Entry'}</Text>
                    </LinearGradient>
                  </Pressable>

                  <View style={styles.actionRow}>
                    <Pressable
                      disabled={busy}
                      onPress={() => (draft === original ? close() : setDiscard(true))}
                      style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.secondaryBtnText}>Back to Journal</Text>
                    </Pressable>

                    {editing !== 'new' && (
                      <Pressable
                        disabled={busy}
                        onPress={() => setConfirmDelete(true)}
                        style={({ pressed }) => [styles.dangerBtn, pressed && styles.pressed]}
                      >
                        <Text style={styles.dangerBtnText}>Delete</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              )}
            </LuminousGlass>
          ) : (
            <>
              {/* Gentle Prompt Card */}
              <LuminousGlass radius={22} showTopLightPass contentStyle={styles.promptCard}>
                <View style={styles.promptTop}>
                  <Ionicons name="sparkles-outline" size={16} color={SANCTUARY_TOKENS.gold} />
                  <Text style={styles.promptKicker}>GENTLE PROMPT</Text>
                </View>
                <Text style={styles.promptText}>{PROMPTS[0]}</Text>
                <Pressable
                  onPress={() => open('new', '')}
                  style={({ pressed }) => [styles.promptLink, pressed && styles.pressed]}
                >
                  <Text style={styles.promptLinkText}>Write a reflection →</Text>
                </Pressable>
              </LuminousGlass>

              <MoodCheckInSlider
                selected={moodState.selected}
                confirmed={moodState.confirmed}
                disabled={moodState.status === 'saving'}
                light={light}
                onChoose={(mood) => void chooseMood(mood)}
              />
              {!isWebSocketConnected && (
                <Text style={[styles.moodHint, light && styles.moodHintLight]}>Connect to save your mood. It is not saved offline.</Text>
              )}
              {!!visibleMoodNotice(moodState) && (
                <Text style={[styles.moodHint, light && styles.moodHintLight]}>{visibleMoodNotice(moodState)}</Text>
              )}
              {moodState.status === 'error' && !!moodState.error && (
                <View style={styles.moodErrorBox}>
                  <Text accessibilityRole="alert" style={[styles.moodError, light && styles.moodErrorLight]}>{moodState.error}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Retry saving mood"
                    onPress={() => moodState.selected && void chooseMood(moodState.selected)}
                    style={({ pressed }) => [styles.retryMoodBtn, light && styles.retryMoodBtnLight, pressed && styles.pressed]}
                  >
                    <Text style={[styles.retryMoodText, light && styles.retryMoodTextLight]}>Retry save</Text>
                  </Pressable>
                </View>
              )}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="New Entry"
                onPress={() => open('new')}
                style={({ pressed }) => [styles.fullCtaWrap, pressed && styles.pressed]}
              >
                <LinearGradient
                  colors={JOURNAL_CTA_GRADIENT}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.fullCtaGrad}
                >
                  <Ionicons name="add" size={20} color="#FFFFFF" />
                  <Text style={styles.fullCtaText}>New Entry</Text>
                </LinearGradient>
              </Pressable>

              {/* Sharing is local and opt-in. Never include entries outside the visible search. */}
              {exportConfirmation && confirmedMessage !== null && isFocused ? (
                <LuminousGlass radius={22} contentStyle={styles.promptCard}>
                  <View style={styles.confirmBox}>
                    <Text accessibilityRole="header" style={styles.confirmTitle}>
                      Share {exportConfirmation.rows.length} shown {exportConfirmation.rows.length === 1 ? 'entry' : 'entries'}?
                    </Text>
                    <Text style={styles.editorHint}>
                      Only these shown entries will be included, up to the 50 most recent entries.
                      They contain private text. Continue only if you want to open your device’s sharing options.
                    </Text>
                    <View style={styles.actionRow}>
                      <Pressable accessibilityRole="button" onPress={() => setExportConfirmation(null)} style={styles.secondaryBtn}>
                        <Text style={styles.secondaryBtnText}>Cancel</Text>
                      </Pressable>
                      <Pressable accessibilityRole="button" disabled={exporting} onPress={() => void handleExport()} style={styles.secondaryBtn}>
                        <Text style={styles.secondaryBtnText}>Continue to share</Text>
                      </Pressable>
                    </View>
                  </View>
                </LuminousGlass>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !filteredEntries.length || exporting }}
                  disabled={!filteredEntries.length || exporting}
                  onPress={beginExport}
                  style={[styles.exportPill, light && styles.exportPillLight, (!filteredEntries.length || exporting) && { opacity: 0.45 }]}
                >
                  <Ionicons name="share-outline" size={18} color={light ? '#0878A8' : '#9DF6FF'} />
                  <Text style={[styles.exportPillText, light && styles.exportPillTextLight]}>
                    {exporting ? 'Opening sharing…' : `Export ${filteredEntries.length} shown`}
                  </Text>
                </Pressable>
              )}

              {/* Search sits directly above the journal entries list. */}
              <View style={[styles.searchWrap, light && styles.searchWrapLight]}>
                <Ionicons name="search" size={16} color={light ? '#3D4A5C' : 'rgba(166, 202, 226, 0.7)'} />
                <TextInput
                  value={query}
                  onChangeText={changeSearch}
                  accessibilityLabel="Search journal entries"
                  placeholder="Search past reflections..."
                  placeholderTextColor={light ? '#3D4A5C' : 'rgba(166, 202, 226, 0.5)'}
                  style={[styles.searchInput, light && styles.searchInputLight]}
                />
                {query.length > 0 && (
                  <Pressable onPress={() => changeSearch('')} accessibilityRole="button" accessibilityLabel="Clear journal search" hitSlop={8}>
                    <Ionicons name="close-circle" size={18} color={light ? '#3D4A5C' : 'rgba(166, 202, 226, 0.7)'} />
                  </Pressable>
                )}
              </View>

              {/* Entries List */}
              {entries === undefined && isAuthenticated ? (
                <LuminousGlass radius={22} contentStyle={styles.emptyCard}>
                  <ActivityIndicator
                    size="large"
                    color={SANCTUARY_TOKENS.cyan}
                    accessibilityLabel="Loading entries"
                  />
                  <Text style={styles.emptyText}>Opening your journal…</Text>
                </LuminousGlass>
              ) : filteredEntries.length === 0 ? (
                <LuminousGlass radius={22} contentStyle={styles.emptyCard}>
                  <Ionicons name="book-outline" size={30} color={SANCTUARY_TOKENS.cyanSoft} />
                  <Text style={styles.emptyTitle}>
                    {query ? 'No matching entries' : 'Your journal is quiet'}
                  </Text>
                  <Text style={styles.emptyText}>
                    {query
                      ? 'Try another word or clear your search.'
                      : 'Start whenever you are ready. Every reflection stays private.'}
                  </Text>
                </LuminousGlass>
              ) : (
                <View style={styles.entryList}>
                  {filteredEntries.map((row) => {
                    const firstLine = row.text.trim().split('\n')[0] || 'Untitled reflection';
                    const preview = row.text.trim().slice(0, 140);
                    return (
                      <Pressable
                        key={row._id}
                        onPress={() => open(row._id, row.text)}
                        style={({ pressed }) => [pressed && styles.pressed]}
                      >
                        <LuminousGlass radius={20} contentStyle={styles.entryCard}>
                          <View style={styles.entryTop}>
                            <Text style={styles.entryDate}>
                              {new Date(row.timestamp).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </Text>
                            <Ionicons
                              name="chevron-forward"
                              size={16}
                              color={SANCTUARY_TOKENS.cyanSoft}
                            />
                          </View>
                          <Text style={styles.entryTitle} numberOfLines={1}>
                            {firstLine}
                          </Text>
                          {preview.length > firstLine.length && (
                            <Text style={styles.entryPreview} numberOfLines={2}>
                              {preview}
                            </Text>
                          )}
                        </LuminousGlass>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  rootLight: { backgroundColor: '#F6F8FF' },
  kickerLight: { color: '#0878A8' },
  titleLight: { color: '#0F2A44' },
  moodHint: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
  },
  moodHintLight: { color: '#3D4A5C' },
  moodErrorBox: { gap: 8, alignItems: 'center' },
  moodError: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: '#FDE68A',
    textAlign: 'center',
  },
  moodErrorLight: { color: '#9A3412' },
  retryMoodBtn: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.45)',
  },
  retryMoodBtnLight: { borderColor: '#0878A8', backgroundColor: '#FFFFFF' },
  retryMoodText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  retryMoodTextLight: { color: '#0F2A44' },
  fullCtaWrap: { width: '100%', borderRadius: 999, overflow: 'hidden' },
  fullCtaGrad: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fullCtaText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 17,
    color: '#FFFFFF',
  },
  exportPill: {
    width: '100%',
    minHeight: 56,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.45)',
    backgroundColor: 'rgba(13, 27, 56, 0.82)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  exportPillLight: { backgroundColor: '#FFFFFF', borderColor: '#0878A8' },
  exportPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 17,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  exportPillTextLight: { color: '#0F2A44' },
  searchWrapLight: { backgroundColor: '#FFFFFF', borderColor: 'rgba(35,150,224,0.4)' },
  searchInputLight: { color: '#0F2A44' },
  flex1: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  container: { alignSelf: 'center', width: '100%', gap: 16 },
  maxWide: { maxWidth: 820, paddingHorizontal: 28 },
  maxMobile: { paddingHorizontal: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  kicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.7,
    color: SANCTUARY_TOKENS.cyan,
  },
  title: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 32,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 2,
  },
  newBtnWrap: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
  },
  newBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    height: 44,
  },
  newBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: '#FFFFFF',
  },
  promptCard: { padding: 18, gap: 8 },
  promptTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  promptKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.5,
    color: SANCTUARY_TOKENS.gold,
  },
  promptText: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 19,
    lineHeight: 26,
    color: SANCTUARY_TOKENS.textQuote,
  },
  promptLink: { alignSelf: 'flex-start', paddingTop: 4 },
  promptLinkText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    color: SANCTUARY_TOKENS.cyanBright,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    borderRadius: 16,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(8, 17, 38, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.3)',
  },
  searchInput: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  emptyCard: { padding: 32, alignItems: 'center', gap: 10 },
  emptyTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  emptyText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
  },
  entryList: { gap: 12 },
  entryCard: { padding: 18, gap: 6 },
  entryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  entryDate: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: SANCTUARY_TOKENS.cyan,
  },
  entryTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 19,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  entryPreview: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
  },
  editorCard: { padding: 20, gap: 14 },
  editorHint: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
  },
  editorInput: {
    minHeight: 220,
    borderRadius: 18,
    padding: 16,
    backgroundColor: 'rgba(8, 17, 38, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.34)',
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 16,
    lineHeight: 24,
    color: SANCTUARY_TOKENS.textPrimary,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  errorBanner: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: '#FDE68A',
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.45)',
    borderRadius: 12,
    padding: 12,
  },
  confirmBox: { gap: 12 },
  confirmTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 18,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  editorActions: { gap: 10 },
  actionRow: { flexDirection: 'row', gap: 10 },
  ctaWrap: {
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
  },
  ctaGrad: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 22,
    backgroundColor: 'rgba(13, 27, 56, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  dangerBtn: {
    flex: 1,
    height: 46,
    borderRadius: 22,
    backgroundColor: 'rgba(225, 29, 72, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: '#FDA4AF',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
