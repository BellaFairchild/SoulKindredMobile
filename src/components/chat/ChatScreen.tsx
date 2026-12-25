import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useConvexAuth, useQuery } from 'convex/react';
import * as Crypto from 'expo-crypto';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { StatusBar } from 'expo-status-bar';

import { api } from '../../../convex/_generated/api';
import { useChat } from '@/hooks/useChat';
import { detectSafetyConcern } from '../../../convex/lib/safety';
import { TAB_BAR_HEIGHT } from '@/constants/layout';
import ChatBubble from './ChatBubble';
import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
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
import {
  PageTitle,
  GlassCard,
  GlassButton,
  GradientButton,
  FieldLabel,
  BodyText,
  SOUL_COLORS,
  SOUL_INPUT_STYLE,
} from '@/components/home/SoulUI';

const QUICK_PROMPTS = [
  'I need a calm moment to unwind',
  'Help me sort through a heavy thought',
  'Let’s do a quick gentle check-in',
];

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const { isAuthenticated } = useConvexAuth();
  const profile = useQuery(api.users.getUser, isAuthenticated ? {} : 'skip');
  const { messages, isLoading, sendMessage, sessionError, ready, retrySession } = useChat();

  const [draft, setDraft] = useState('');
  const [failed, setFailed] = useState(false);
  const [working, setWorking] = useState(false);
  const last = useRef<{ content: string; id: string } | null>(null);
  const submitting = useRef(false);

  const canSend = !working && Boolean(draft.trim()) && (ready || detectSafetyConcern(draft).flagged);
  const companion = profile?.companion?.name || 'Aria';

  async function submit(overrideText?: string) {
    const raw = overrideText ?? draft;
    if (submitting.current || !raw.trim()) return;
    if (!overrideText && !canSend) return;
    const content = raw.trim();
    const id = last.current?.content === content ? last.current.id : Crypto.randomUUID();
    last.current = { content, id };
    submitting.current = true;
    setWorking(true);
    setFailed(false);
    try {
      if (await sendMessage(content, id)) {
        setDraft('');
        last.current = null;
      } else {
        setFailed(true);
      }
    } finally {
      submitting.current = false;
      setWorking(false);
    }
  }

  // Clear the floating orb tab bar cleanly while leaving maximum room for chat messages.
  const bottomClearance = Math.max(insets.bottom, 10) + TAB_BAR_HEIGHT + 34;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuaryTopHeader />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex1}
      >
        <View
          style={[
            styles.pageWrap,
            isWide && styles.maxWide,
            {
              paddingTop: insets.top + SANCTUARY_HEADER_HEIGHT + 16,
              paddingBottom: bottomClearance,
            },
          ]}
        >
          <PageTitle title="Text Chat" eyebrow="SOULKINDRED" />

          {/* Figma Companion identity + quick action pills card */}
          <GlassCard contentStyle={styles.companionCard}>
            <View style={styles.companionHeader}>
              <View style={styles.avatarRing}>
                <ExpoImage
                  source={HOME_IMAGES.companionAvatar}
                  style={styles.avatarImg}
                  contentFit="cover"
                />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.companionName} numberOfLines={1}>
                  {companion}
                </Text>
                <Text style={styles.companionSub}>AI companion · Always here</Text>
              </View>
            </View>

            <View style={styles.pillRow}>
              <GlassButton
                icon="mic-outline"
                label="Voice call"
                style={styles.compactPill}
                onPress={() => router.push('/(drawer)/voice')}
              />
              <GlassButton
                icon="book-outline"
                label="Memory"
                style={styles.compactPill}
                onPress={() => router.push('/(drawer)/memories')}
              />
              <GlassButton
                icon="heart-outline"
                label="Get Help"
                accessibilityLabel="Get Help. Crisis lines including 988."
                style={styles.compactPill}
                onPress={() => router.push('/get-help')}
              />
            </View>
          </GlassCard>

          {/* Figma Chat thread + composer glass card */}
          <LuminousGlass radius={20} style={styles.threadShell} contentStyle={styles.threadCard}>
            {sessionError ? (
              <Pressable
                accessibilityRole="button"
                onPress={retrySession}
                style={({ pressed }) => [styles.statusBanner, pressed && styles.pressed]}
              >
                <Ionicons name="refresh-outline" size={18} color={SOUL_COLORS.cyan} />
                <Text style={styles.statusText}>Chat couldn’t connect. Tap to try again.</Text>
              </Pressable>
            ) : !ready && isAuthenticated ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator
                  size="small"
                  color={SOUL_COLORS.cyan}
                  accessibilityLabel="Opening chat"
                />
                <Text style={styles.loadingText}>Opening your sanctuary chat…</Text>
              </View>
            ) : null}

            <FlatList
              inverted
              data={messages}
              keyExtractor={(m) => m._id}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <View style={styles.welcomeBubble}>
                    <Text style={styles.welcomeText}>
                      Hey, I’m glad you’re here. Would you like to talk about your day, or just sit
                      together for a while?
                    </Text>
                  </View>
                  <View style={styles.promptChips}>
                    {QUICK_PROMPTS.map((p) => (
                      <Pressable
                        key={p}
                        onPress={() => void submit(p)}
                        style={({ pressed }) => [styles.promptChip, pressed && styles.pressed]}
                      >
                        <Text style={styles.promptChipText}>{p}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              }
              renderItem={({ item }) => (
                <View style={styles.msgGroup}>
                  <Text
                    style={[
                      styles.senderLabel,
                      { textAlign: item.user._id === 1 ? 'right' : 'left' },
                    ]}
                  >
                    {item.user._id === 1 ? 'You' : companion}
                  </Text>
                  <ChatBubble
                    message={item.text}
                    isUser={item.user._id === 1}
                    safety={item.safety}
                    onGetHelp={() => router.push('/get-help')}
                  />
                </View>
              )}
            />

            {/* Composer matching Figma */}
            <View style={styles.composer}>
              {isLoading && (
                <Text accessibilityLiveRegion="polite" style={styles.thinkingText}>
                  {companion} is thinking…
                </Text>
              )}
              {failed && (
                <BodyText alert>
                  Couldn’t send your message. It’s still here — tap Retry.
                </BodyText>
              )}

              <FieldLabel>Message to your Kindred</FieldLabel>
              <TextInput
                accessibilityLabel="Your message"
                multiline
                value={draft}
                onChangeText={(s) => {
                  setDraft(s);
                  setFailed(false);
                }}
                editable={!working}
                placeholder="Write a message..."
                placeholderTextColor="rgba(159, 178, 204, 0.55)"
                maxLength={2000}
                style={[SOUL_INPUT_STYLE, styles.input]}
              />

              <GradientButton
                label={failed ? 'Retry' : working ? 'Sending…' : 'Send message'}
                disabled={!canSend}
                onPress={() => void submit()}
              />
            </View>
          </LuminousGlass>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  flex1: { flex: 1 },
  pageWrap: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 16,
    gap: 14,
  },
  maxWide: { maxWidth: 760 },
  companionCard: {
    padding: 16,
    gap: 12,
  },
  companionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: 'rgba(103, 243, 255, 0.65)',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  companionName: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    color: SOUL_COLORS.moonlight,
  },
  companionSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SOUL_COLORS.muted,
    marginTop: 2,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  compactPill: {
    minHeight: 44,
    paddingHorizontal: 14,
  },
  threadShell: {
    flex: 1,
  },
  threadCard: {
    flex: 1,
    padding: 16,
    gap: 10,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(14, 28, 58, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.35)',
  },
  statusText: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    fontWeight: '600',
    color: SOUL_COLORS.moonlight,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  loadingText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SOUL_COLORS.muted,
  },
  listContent: {
    paddingVertical: 6,
    flexGrow: 1,
  },
  emptyWrap: {
    gap: 12,
    paddingVertical: 4,
  },
  welcomeBubble: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: 'rgba(10, 20, 44, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.3)',
  },
  welcomeText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 23,
    color: SOUL_COLORS.moonlight,
  },
  promptChips: { gap: 8 },
  promptChip: {
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(13, 27, 56, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
  },
  promptChipText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    fontWeight: '600',
    color: SOUL_COLORS.moonlight,
  },
  msgGroup: { gap: 4 },
  senderLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: SOUL_COLORS.muted,
    marginHorizontal: 6,
  },
  composer: {
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(92, 235, 255, 0.16)',
  },
  thinkingText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SOUL_COLORS.cyan,
  },
  input: {
    minHeight: 48,
    maxHeight: 110,
  },
  pressed: { opacity: 0.84, transform: [{ scale: 0.985 }] },
});
