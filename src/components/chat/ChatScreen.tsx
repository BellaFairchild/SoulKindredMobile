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
import { LinearGradient } from 'expo-linear-gradient';
import { Image as ExpoImage } from 'expo-image';
import { StatusBar } from 'expo-status-bar';

import { api } from '../../../convex/_generated/api';
import { useChat } from '@/hooks/useChat';
import { detectSafetyConcern } from '../../../convex/lib/safety';
import { tabBarScrollPadding } from '@/constants/layout';
import ChatBubble from './ChatBubble';
import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  AuroraHairline,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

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

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />

      {/* Top Luminous Chat Header */}
      <View style={[styles.headerShell, { paddingTop: insets.top + 8 }]}>
        <View style={[styles.headerInner, isWide && styles.maxWide]}>
          <View style={styles.companionRow}>
            <View style={styles.avatarRing}>
              <ExpoImage
                source={HOME_IMAGES.companionAvatar}
                style={styles.avatarImg}
                contentFit="cover"
              />
            </View>
            <View style={styles.flex1}>
              <Text accessibilityRole="header" style={styles.companionName} numberOfLines={1}>
                {companion}
                <Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
              </Text>
              <Text style={styles.companionSub}>AI companion · always listening</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => router.push('/(drawer)/voice')}
              accessibilityRole="button"
              accessibilityLabel="Open Voice Studio"
              style={({ pressed }) => [styles.headerPill, pressed && styles.pressed]}
            >
              <Ionicons name="mic-outline" size={16} color={SANCTUARY_TOKENS.cyanBright} />
              <Text style={styles.headerPillText}>Voice</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/get-help')}
              accessibilityRole="button"
              accessibilityLabel="Get Help"
              style={({ pressed }) => [styles.helpPill, pressed && styles.pressed]}
            >
              <Ionicons name="heart-outline" size={15} color="#5EEAD4" />
              <Text style={styles.helpPillText}>Get Help</Text>
            </Pressable>
          </View>
        </View>
        <AuroraHairline style={{ width: '100%' }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex1}
      >
        <View style={[styles.chatBody, isWide && styles.maxWide]}>
          {sessionError ? (
            <Pressable
              accessibilityRole="button"
              onPress={retrySession}
              style={({ pressed }) => [styles.statusCardWrap, pressed && styles.pressed]}
            >
              <LuminousGlass radius={18} contentStyle={styles.statusCard}>
                <Ionicons name="refresh-outline" size={18} color={SANCTUARY_TOKENS.cyan} />
                <Text style={styles.statusText}>Chat couldn’t connect. Tap to try again.</Text>
              </LuminousGlass>
            </Pressable>
          ) : !ready && isAuthenticated ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator
                size="small"
                color={SANCTUARY_TOKENS.cyan}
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
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <LuminousGlass radius={24} showTopLightPass contentStyle={styles.emptyCard}>
                  <Text style={styles.emptyKicker}>QUIET CONVERSATION</Text>
                  <Text style={styles.emptyTitle}>
                    Say whatever is on your heart<Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
                  </Text>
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
                </LuminousGlass>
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

          {/* Composer */}
          <View
            style={[
              styles.composerOuter,
              { paddingBottom: tabBarScrollPadding(insets.bottom) + 12 },
            ]}
          >
            {isLoading && (
              <Text accessibilityLiveRegion="polite" style={styles.thinkingText}>
                {companion} is thinking…
              </Text>
            )}
            {failed && (
              <Text accessibilityRole="alert" style={styles.errorText}>
                Couldn’t send your message. It’s still here — tap Retry.
              </Text>
            )}

            <LuminousGlass radius={24} strongBorder contentStyle={styles.composerRow}>
              <TextInput
                accessibilityLabel="Your message"
                multiline
                value={draft}
                onChangeText={(s) => {
                  setDraft(s);
                  setFailed(false);
                }}
                editable={!working}
                placeholder={`Write to ${companion}…`}
                placeholderTextColor="rgba(166, 202, 226, 0.52)"
                maxLength={2000}
                style={styles.input}
              />

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !canSend, busy: working }}
                disabled={!canSend}
                onPress={() => void submit()}
                style={({ pressed }) => [
                  styles.sendWrap,
                  !canSend && { opacity: 0.45 },
                  pressed && styles.pressed,
                ]}
              >
                <LinearGradient
                  colors={SANCTUARY_TOKENS.ctaGradient}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.sendGrad}
                >
                  {failed ? (
                    <Text style={styles.sendRetryText}>Retry</Text>
                  ) : (
                    <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
                  )}
                </LinearGradient>
              </Pressable>
            </LuminousGlass>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  flex1: { flex: 1 },
  maxWide: { maxWidth: 880, width: '100%', alignSelf: 'center' },
  headerShell: {
    backgroundColor: SANCTUARY_TOKENS.headerBg,
    zIndex: 20,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 10,
  },
  companionRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarRing: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: 'rgba(103, 243, 255, 0.65)',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  companionName: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 21,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  companionSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 11,
    color: SANCTUARY_TOKENS.textMuted,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.4)',
  },
  headerPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    color: SANCTUARY_TOKENS.cyanBright,
  },
  helpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(45, 212, 191, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.45)',
  },
  helpPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    color: '#5EEAD4',
  },
  chatBody: { flex: 1 },
  statusCardWrap: { paddingHorizontal: 16, paddingTop: 12 },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
  },
  statusText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  loadingText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
  },
  listContent: { paddingHorizontal: 14, paddingVertical: 12, flexGrow: 1 },
  msgGroup: { marginBottom: 8 },
  senderLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 11,
    color: SANCTUARY_TOKENS.textMuted,
    paddingHorizontal: 12,
    marginBottom: 3,
  },
  emptyWrap: { paddingVertical: 24, paddingHorizontal: 4 },
  emptyCard: { padding: 22, gap: 12, alignItems: 'center' },
  emptyKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.6,
    color: SANCTUARY_TOKENS.cyan,
  },
  emptyTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    color: SANCTUARY_TOKENS.textPrimary,
    textAlign: 'center',
  },
  promptChips: { gap: 8, width: '100%' },
  promptChip: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(8, 17, 38, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.28)',
  },
  promptChipText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '600',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textPrimary,
    textAlign: 'center',
  },
  composerOuter: { paddingHorizontal: 14, paddingTop: 6, gap: 6 },
  thinkingText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    color: SANCTUARY_TOKENS.cyanSoft,
    paddingLeft: 10,
  },
  errorText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 12,
    color: '#FDE68A',
    paddingLeft: 10,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingVertical: 8,
    paddingLeft: 16,
    paddingRight: 8,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textPrimary,
    paddingVertical: 8,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  sendWrap: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
  },
  sendGrad: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendRetryText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    color: '#FFFFFF',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
});
