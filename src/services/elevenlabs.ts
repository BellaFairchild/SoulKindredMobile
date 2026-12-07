/**
 * ElevenLabs is no longer called from the phone app.
 * Voice is switched off for the first beta, and when it returns it will run on the
 * server so no voice key lives inside the app.
 *
 * Kept as a harmless placeholder so screens that import it still work.
 */
export const elevenLabsService = {
    getVoices: async (): Promise<any[]> => [],
    getVoice: async (_voiceId: string): Promise<any | null> => null,
};
