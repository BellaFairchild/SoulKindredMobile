import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { useQuery } from "convex/react";
import * as Crypto from "expo-crypto";
import { api } from "../../../convex/_generated/api";
import { useTheme } from "@/context/AppTheme";
import { useChat } from "@/hooks/useChat";
import { detectSafetyConcern } from "../../../convex/lib/safety";
import {
  clearPendingChatDraft,
  loadPendingChatDraft,
  resolveRetryRequestId,
  savePendingChatDraft,
  type PendingChatDraft,
} from "@/lib/offlineResilience";
import { tabBarScrollPadding } from "@/constants/layout";
import ChatBubble from "./ChatBubble";

export default function ChatScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const profile = useQuery(api.users.getUser);
  const { messages, isLoading, sendMessage, sessionError, ready, retrySession } = useChat();
  const [draft, setDraft] = useState("");
  const [failed, setFailed] = useState(false);
  const [working, setWorking] = useState(false);
  const pendingRef = useRef<PendingChatDraft | null>(null);
  const submitting = useRef(false);
  const draftScope = profile?.clerkId ?? "";

  useEffect(() => {
    if (!draftScope) return;
    let active = true;
    void loadPendingChatDraft(draftScope).then((saved) => {
      if (!active || !saved) return;
      pendingRef.current = saved;
      setDraft((curr) => (curr ? curr : saved.content));
      setFailed(true);
    });
    return () => { active = false; };
  }, [draftScope]);

  const canSend = !working && Boolean(draft.trim()) && (ready || detectSafetyConcern(draft).flagged);
  const companion = profile?.companion?.name || "Kindred";
  const text = { color: theme.primaryText, fontSize: 16 };
  const link = { color: theme.accentText, fontSize: 16, paddingVertical: 10, minHeight: 44 };

  async function submit() {
    if (!canSend || submitting.current) return;
    const content = draft.trim();
    const pending = resolveRetryRequestId(pendingRef.current, content, () => Crypto.randomUUID());
    pendingRef.current = pending;
    submitting.current = true;
    setWorking(true);
    setFailed(false);
    try {
      if (await sendMessage(content, pending.requestId)) {
        setDraft("");
        pendingRef.current = null;
        if (draftScope) void clearPendingChatDraft(draftScope);
      } else {
        setFailed(true);
        if (draftScope) void savePendingChatDraft(draftScope, pending);
      }
    } finally {
      submitting.current = false;
      setWorking(false);
    }
  }

  return <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.appBackground }}>
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      style={{ flex: 1 }}
    >
      <View style={{ paddingHorizontal: 18, minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <Text accessibilityRole="header" style={{ ...text, fontWeight: "700", flexShrink: 1 }}>{companion} · AI companion</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Link href="/(drawer)/voice" accessibilityRole="link" accessibilityLabel="Open Voice Studio" style={link}>Voice</Link>
          <Link href="/get-help" accessibilityRole="link" accessibilityLabel="Get Help crisis support" style={link}>Get Help</Link>
        </View>
      </View>
      {sessionError ? <Pressable accessibilityRole="button" accessibilityLabel="Retry connecting to chat" onPress={retrySession} style={{ padding: 16, minHeight: 48, justifyContent: "center" }}>
        <Text style={link}>Chat couldn’t connect. Try again.</Text>
      </Pressable> : !ready && <ActivityIndicator accessibilityLabel="Opening chat" />}
      <FlatList inverted data={messages} keyExtractor={(m) => m._id}
        keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 12 }}
        renderItem={({ item }) => <View>
          <Text style={{ color: theme.secondaryText, paddingHorizontal: 14, textAlign: item.user._id === 1 ? "right" : "left" }}>
            {item.user._id === 1 ? "You" : companion}
          </Text>
          <ChatBubble message={item.text} isUser={item.user._id === 1} safety={item.safety}
            onGetHelp={() => router.push("/get-help")} />
        </View>} />
      <View style={{ paddingHorizontal: 16, paddingBottom: tabBarScrollPadding(insets.bottom), gap: 8 }}>
        {isLoading && <Text accessibilityLiveRegion="polite" style={text}>Thinking…</Text>}
        {failed && <Text accessibilityRole="alert" style={text}>Couldn’t send your message. It’s still here. Tap Retry.</Text>}
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <TextInput
            accessibilityLabel="Your message"
            accessibilityHint="Type a message to your AI companion"
            multiline
            value={draft}
            onChangeText={(s) => {
              setDraft(s);
              setFailed(false);
              if (!s.trim() && draftScope) {
                pendingRef.current = null;
                void clearPendingChatDraft(draftScope);
              }
            }}
            editable={!working}
            placeholder="Write a message"
            placeholderTextColor={theme.secondaryText}
            maxLength={2000}
            style={{ ...text, flex: 1, minHeight: 48, maxHeight: 125, borderWidth: 1, borderColor: theme.secondaryText, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8 }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={failed ? "Retry sending message" : "Send message"}
            accessibilityState={{ disabled: !canSend, busy: working }}
            disabled={!canSend}
            onPress={() => void submit()}
            style={{ backgroundColor: "#0F666A", minHeight: 48, minWidth: 68, paddingHorizontal: 14, justifyContent: "center", alignItems: "center", borderRadius: 8, opacity: canSend ? 1 : 0.55 }}
          >
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>{failed ? "Retry" : "Send"}</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
