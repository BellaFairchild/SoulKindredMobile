import { useCallback } from 'react';

/**
 * Spoken replies are switched off for the first beta.
 * The old version called ElevenLabs straight from the phone with a key stored inside the
 * app, which is not safe. When voice returns it will go through our server.
 *
 * This keeps the same shape as before so the screens that use it keep working.
 * speak() quietly does nothing, because it is called after every reply.
 */
export function useTextToSpeech() {
    const speak = useCallback(async (_text: string, _voiceIdOverride?: string) => {
        // Voice is off for now.
    }, []);

    const stop = useCallback(async () => {
        // Nothing is playing.
    }, []);

    return {
        speak,
        stop,
        isSpeaking: false,
    };
}
