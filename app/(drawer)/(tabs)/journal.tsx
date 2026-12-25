import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Share,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery } from 'convex/react';

import { api } from '../../../convex/_generated/api';
import type { Id } from '../../../convex/_generated/dataModel';
import { useAuroraAccountData } from '@/hooks/useAuroraAccountData';
import { ownMatchingJournalRows, formatJournalExport } from '@/lib/journalExport';
import { WELLNESS_EMOJIS } from '@/components/home/SanctuaryAssets';
import {
  SoulScreen,
  GlassCard,
  GradientButton,
  GlassButton,
  RowCard,
  FieldLabel,
  BodyText,
  DisplayTitle,
  SOUL_COLORS,
  SOUL_INPUT_STYLE,
} from '@/components/home/SoulUI';

const GRATITUDE_PROMPTS = [
  'One small thing that made a difference today: ',
  'Something gentle I noticed today: ',
  'A worry I can set down for tonight: ',
];

export default function JournalScreen() {
  const account = useAuroraAccountData();
  if (!account.ready || !account.userId) return <ActivityIndicator accessibilityLabel="Loading your journal" />;
  return <AccountJournal key={account.userId} userId={account.userId} />;
}

function AccountJournal({ userId }: { userId: string }) {
  const router = useRouter();
  const entries = useQuery(api.reflections.journal);
  const isAuthenticated = true;
  const create = useMutation(api.reflections.createEntry);
  const edit = useMutation(api.reflections.editEntry);
  const remove = useMutation(api.reflections.deleteEntry);

  const [editing, setEditing] = useState<Id<'journals'> | 'new' | null>(null);
  const [draft, setDraft] = useState('');
  const [original, setOriginal] = useState('');
  const [query, setQuery] = useState('');
  const [confirmExport, setConfirmExport] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [promptIdx, setPromptIdx] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);

  const filteredEntries = useMemo(() => ownMatchingJournalRows(entries, userId, query), [entries, userId, query]);

  function close() {
    setEditing(null);
    setDraft('');
    setOriginal('');
    setConfirmDelete(false);
    setDiscard(false);
    setError('');
  }

  function open(id: Id<'journals'> | 'new', text = '') {
    setConfirmExport(false);
    setEditing(id);
    setDraft(text);
    setOriginal(text);
    setConfirmDelete(false);
    setDiscard(false);
    setError('');
  }

  function insertPrompt() {
    const prompt = GRATITUDE_PROMPTS[promptIdx % GRATITUDE_PROMPTS.length];
    setPromptIdx((i) => i + 1);
    setDraft((prev) => (prev.trim() ? `${prev.trimEnd()}\n\n${prompt}` : prompt));
  }

  async function handleExport() {
    if (!confirmExport || exporting || !filteredEntries.length) return;
    setConfirmExport(false);
    setExporting(true);
    try {
      await Share.share({
        title: 'SoulKindred Journal Export',
        message: formatJournalExport(filteredEntries),
      });
    } catch {
      Alert.alert('Could not open sharing', 'Your entries remain safely stored in your private journal.');
    } finally {
      setExporting(false);
    }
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

  const handleBack = editing
    ? () => (draft === original ? close() : setDiscard(true))
    : undefined;

  return (
    <SoulScreen
      tab
      title={editing ? (editing === 'new' ? 'New Journal Entry' : 'Journal Entry') : 'Journal Dashboard'}
      eyebrow="SOULKINDRED"
      onBack={handleBack}
    >
      {editing ? (
        <GlassCard>
          <BodyText>
            Private by default. Only you can read your entries—they are never sent to analytics or
            shared externally unless you explicitly choose to share them.
          </BodyText>

          <FieldLabel>Your reflection</FieldLabel>
          <TextInput
            accessibilityLabel="Journal entry"
            multiline
            textAlignVertical="top"
            value={draft}
            onChangeText={setDraft}
            editable={!busy}
            maxLength={6000}
            placeholder="What made a little difference today?"
            placeholderTextColor="rgba(159, 178, 204, 0.55)"
            style={[SOUL_INPUT_STYLE, styles.editorInput]}
          />

          <GlassButton
            icon="sparkles-outline"
            label="Add gratitude prompt"
            disabled={busy}
            onPress={insertPrompt}
          />

          {!!error && <BodyText alert>{error}</BodyText>}

          {discard ? (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmTitle}>Discard your unsaved changes?</Text>
              <View style={styles.btnRow}>
                <GlassButton label="Keep writing" onPress={() => setDiscard(false)} />
                <GlassButton label="Discard" tone="danger" onPress={close} />
              </View>
            </View>
          ) : confirmDelete ? (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmTitle}>Delete this entry permanently?</Text>
              <View style={styles.btnRow}>
                <GlassButton label="Keep entry" disabled={busy} onPress={() => setConfirmDelete(false)} />
                <GlassButton
                  label={busy ? 'Deleting…' : 'Delete forever'}
                  tone="danger"
                  disabled={busy}
                  onPress={() => void commit(true)}
                />
              </View>
            </View>
          ) : (
            <View style={styles.actionsCol}>
              <GradientButton
                full
                icon="checkmark"
                label={busy ? 'Saving…' : 'Save private entry'}
                disabled={busy || !draft.trim()}
                onPress={() => void commit(false)}
              />
              <View style={styles.btnRow}>
                <GlassButton
                  label="Back to Journal"
                  disabled={busy}
                  onPress={() => (draft === original ? close() : setDiscard(true))}
                />
                {editing !== 'new' && (
                  <GlassButton
                    label="Delete"
                    tone="danger"
                    disabled={busy}
                    onPress={() => setConfirmDelete(true)}
                  />
                )}
              </View>
            </View>
          )}
        </GlassCard>
      ) : (
        <>
          {/* Figma Journal Dashboard control card */}
          <GlassCard>
            <GradientButton
              icon="add"
              label="Create entry"
              onPress={() => open('new')}
            />

            <View style={styles.btnRow}>
              <GlassButton
                icon="camera-outline"
                label="Memory Album"
                onPress={() => router.push('/(drawer)/vault')}
              />
              <GlassButton
                label={`Export ${filteredEntries.length} shown`}
                disabled={!filteredEntries.length || exporting}
                onPress={() => setConfirmExport(true)}
              />
            </View>

            {confirmExport && (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmTitle}>Share {filteredEntries.length} shown {filteredEntries.length === 1 ? 'entry' : 'entries'}?</Text>
                <BodyText>Only the entries currently shown by your search will be included (up to 50 recent entries). They contain private text. Continue only if you want to open your device's sharing options.</BodyText>
                <View style={styles.btnRow}>
                  <GlassButton label="Cancel" onPress={() => setConfirmExport(false)} />
                  <GlassButton label="Continue to share" disabled={!filteredEntries.length || exporting} onPress={() => void handleExport()} />
                </View>
              </View>
            )}
            <FieldLabel>Search entries</FieldLabel>
            <TextInput
              accessibilityLabel="Search entries"
              value={query}
              onChangeText={(value) => { setConfirmExport(false); setQuery(value); }}
              placeholder="Search past reflections..."
              placeholderTextColor="rgba(159, 178, 204, 0.55)"
              style={SOUL_INPUT_STYLE}
            />
          </GlassCard>

          {/* Entries list */}
          {entries === undefined && isAuthenticated ? (
            <GlassCard contentStyle={styles.centeredCard}>
              <ActivityIndicator
                size="large"
                color={SOUL_COLORS.cyan}
                accessibilityLabel="Loading entries"
              />
              <BodyText>Opening your private journal…</BodyText>
            </GlassCard>
          ) : filteredEntries.length === 0 ? (
            <GlassCard contentStyle={styles.centeredCard}>
              <DisplayTitle size={22}>
                {query ? 'No matching entries' : 'Your journal is quiet'}
              </DisplayTitle>
              <BodyText style={styles.centeredText}>
                {query
                  ? 'Try another word or clear your search.'
                  : 'Start whenever you are ready. Every reflection stays private.'}
              </BodyText>
            </GlassCard>
          ) : (
            <View style={styles.entryList}>
              {filteredEntries.map((row) => {
                const lines = row.text.trim().split('\n');
                const firstLine = lines[0] || 'Untitled reflection';
                const dateLabel = new Date(row.timestamp).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                });
                const rest = lines.slice(1).join(' ').trim();
                const subtitle = rest ? `${dateLabel} · ${rest.slice(0, 72)}` : dateLabel;
                return (
                  <RowCard
                    key={row._id}
                    icon={{ image: WELLNESS_EMOJIS.good, size: 34 }}
                    title={firstLine}
                    subtitle={subtitle}
                    onPress={() => open(row._id, row.text)}
                  />
                );
              })}
            </View>
          )}
        </>
      )}
    </SoulScreen>
  );
}

const styles = StyleSheet.create({
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  editorInput: {
    minHeight: 190,
    paddingTop: 14,
  },
  actionsCol: {
    gap: 10,
    marginTop: 4,
  },
  confirmBox: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(253, 164, 175, 0.4)',
    backgroundColor: 'rgba(40, 14, 34, 0.55)',
    padding: 14,
    gap: 12,
  },
  confirmTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: SOUL_COLORS.moonlight,
  },
  centeredCard: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  centeredText: {
    textAlign: 'center',
  },
  entryList: {
    gap: 12,
  },
});
