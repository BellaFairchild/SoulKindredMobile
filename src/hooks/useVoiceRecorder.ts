import { useCallback } from 'react';
import { Alert } from 'react-native';
import { VOICE_COMING_SOON_MESSAGE, VOICE_COMING_SOON_TITLE } from '@/constants/features';

/**
 * Voice recording is switched off for the first beta.
 * The old version sent recordings straight from the phone to OpenAI using a key stored
 * inside the app, which is not safe. When voice returns it will go through our server.
 *
 * This keeps the same shape as before so the screens that use it keep working.
 */
export function useVoiceRecorder() {
    const startRecording = useCallback(async (_onSpeechEnd?: (text: string) => void) => {
        Alert.alert(VOICE_COMING_SOON_TITLE, VOICE_COMING_SOON_MESSAGE);
    }, []);

    const stopRecording = useCallback(async (): Promise<string> => '', []);

    return {
        isRecording: false,
        isProcessing: false,
        startRecording,
        stopRecording,
    };
}
