import { devWarn } from '../lib/log';
import { app } from "@/firebase/client";
import { getFunctions, httpsCallable } from "firebase/functions";

type AIReplyResponse = { reply?: string };

const fallbackReply = (message: string) => `I heard you say: "${message}". How else can I help?`;

export const getAIReply = async (message: string, traits: string[] = []) => {
  const trimmed = message.trim();
  if (!trimmed) return "I didn't catch that. Can you say it again?";

  try {
    const functions = app ? getFunctions(app, "us-central1") : undefined;

    if (!functions) {
      devWarn("Firebase Functions not configured; returning fallback reply.");
      return fallbackReply(trimmed);
    }

    const callable = httpsCallable<{ message: string; traits?: string[] }, AIReplyResponse>(
      functions,
      "getAIResponse"
    );
    const res = await callable({ message: trimmed, traits });
    return res.data?.reply?.trim() || fallbackReply(trimmed);
  } catch (error: any) {
    devWarn("getAIReply error");
    return fallbackReply(trimmed);
  }
};
