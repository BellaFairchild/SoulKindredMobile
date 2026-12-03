import { ELEVEN_LABS_VOICES } from "@/constants/voices";

/**
 * Voice is switched off for the first beta.
 * The old version called ElevenLabs from the phone with a key stored inside the app,
 * and also called an old Firebase function. Both are removed. When voice returns it
 * will go through our Convex server so no voice key lives in the app.
 */
export const VoiceService = {
    getVoices: () => ELEVEN_LABS_VOICES,

    generateSpeech: async (_text: string, _voiceId: string): Promise<string | null> => {
        return null;
    },
};
