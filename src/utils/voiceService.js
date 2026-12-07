// src/utils/voiceService.js
// Stubbed voice playback. Swap with expo-speech or another TTS engine later.

export async function speakReply(text) {
  if (!text) return;
  // In production, connect to your TTS solution.
  devLog("speakReply (stub)");
}

export async function stopVoice() {
  devLog("stopVoice (stub)");
}
import { devLog } from '../lib/log';
import { httpsCallable } from "firebase/functions";
import { Audio } from "expo-av";
import { functions } from "../lib/firebase";

const generateVoiceFn = functions ? httpsCallable(functions, "generateVoice") : null;

export async function speakReply(text, voiceId = "default") {
  if (!generateVoiceFn) return;
  const res = await generateVoiceFn({ text, voiceId });
  const { audioBase64 } = res.data;

  const sound = new Audio.Sound();
  const buffer = Buffer.from(audioBase64, "base64");

  await sound.loadAsync({ uri: `data:audio/mpeg;base64,${audioBase64}` });
  await sound.playAsync();
}
