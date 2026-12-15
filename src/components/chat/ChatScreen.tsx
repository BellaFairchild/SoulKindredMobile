import React, { useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { useQuery } from "convex/react";
import * as Crypto from "expo-crypto";
import { api } from "../../../convex/_generated/api";
import { useTheme } from "@/context/AppTheme";
import { useChat } from "@/hooks/useChat";
import { detectSafetyConcern } from "../../../convex/lib/safety";
import { tabBarScrollPadding } from "@/constants/layout";
import ChatBubble from "./ChatBubble";

export default function ChatScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const profile = useQuery(api.users.getUser);
  const { messages, isLoading, sendMessage, sessionError, ready, retrySession } = useChat();
  const [draft, setDraft] = useState("");
  const [failed, setFailed] = useState(false);
  const [working, setWorking] = useState(false);
  const last = useRef<{ content: string; id: string } | null>(null);
  const submitting = useRef(false);
  const canSend = !working && Boolean(draft.trim()) && (ready || detectSafetyConcern(draft).flagged);
  const companion = profile?.companion?.name || "Kindred";
  const text = { color: theme.primaryText, fontSize: 16 };
  const link = { color: theme.accentText, fontSize: 16, paddingVertical: 10 };
  async function submit() {
    if (!canSend || submitting.current) return;
    const content = draft.trim();
    const id = last.current?.content === content ? last.current.id : Crypto.randomUUID();
    last.current = { content, id };
    submitting.current = true;
    setWorking(true);
    setFailed(false);
    try {
      if (await sendMessage(content, id)) { setDraft(""); last.current = null; }
      else setFailed(true);
    } finally { submitting.current = false; setWorking(false); }
  }
  return <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.appBackground }}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 18, minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <Text accessibilityRole="header" style={{ ...text, fontWeight: "700", flexShrink: 1 }}>{companion} · AI companion</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Link href="/(drawer)/voice" style={link}>Voice</Link>
          <Link href="/get-help" style={link}>Get Help</Link>
        </View>
      </View>
      {sessionError ? <Pressable accessibilityRole="button" onPress={retrySession} style={{ padding: 16 }}>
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
      <View style={{ paddingHorizontal: 16, paddingBottom: tabBarScrollPadding(0), gap: 8 }}>
        {isLoading && <Text accessibilityLiveRegion="polite" style={text}>Thinking…</Text>}
        {failed && <Text accessibilityRole="alert" style={text}>Couldn’t send your message. It’s still here. Tap Retry.</Text>}
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <TextInput accessibilityLabel="Your message" multiline value={draft} onChangeText={(s) => { setDraft(s); setFailed(false); }}
            editable={!working} placeholder="Write a message" placeholderTextColor={theme.secondaryText}
            maxLength={2000} style={{ ...text, flex: 1, minHeight: 48, maxHeight: 125, borderWidth: 1, borderColor: theme.secondaryText, paddingHorizontal: 10, borderRadius: 8 }} />
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: !canSend, busy: working }} disabled={!canSend}
            onPress={() => void submit()} style={{ backgroundColor: "#0F666A", padding: 13, borderRadius: 8, opacity: canSend ? 1 : 0.55 }}>
            <Text style={{ color: "#fff", fontWeight: "700" }}>{failed ? "Retry" : "Send"}</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
