import { devLog } from '../src/lib/log';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Slot, useNavigationContainerRef } from 'expo-router';
import { View, Text, Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import * as Sentry from '@sentry/react-native';

// Sentry Configuration
const navigationIntegration = Sentry.reactNavigationIntegration({
    enableTimeToInitialDisplay: !isRunningInExpoGo(),
});

// Privacy rules for crash reports:
// - No session replay (it records what is on the screen).
// - No default personal data (sendDefaultPii stays false).
// - Strip anything that could hold what the user typed or who they are.
// - Only a small slice of normal activity is sampled.
const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

const scrubEvent = (event: any) => {
    // Never keep who the user is or what was sent.
    delete event.user;
    if (event.request) {
        delete event.request.data;
        delete event.request.cookies;
        delete event.request.headers;
        delete event.request.query_string;
    }
    // Error text can echo what the user typed, so keep only the type of error.
    if (event.exception?.values) {
        for (const ex of event.exception.values) {
            if (ex.value) ex.value = '[removed]';
        }
    }
    if (event.message) event.message = '[removed]';
    if (event.extra) delete event.extra;
    if (event.contexts?.device) {
        delete event.contexts.device.name;
    }
    return event;
};

Sentry.init({
    // No address set means Sentry stays off. It is set per build with EXPO_PUBLIC_SENTRY_DSN.
    dsn: SENTRY_DSN,
    enabled: !!SENTRY_DSN && !__DEV__,
    debug: false,
    sendDefaultPii: false,
    tracesSampleRate: 0.05,
    attachScreenshot: false,
    attachViewHierarchy: false,
    // Replay stays off: no replay integration and zero sample rates.
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    integrations: [
        navigationIntegration,
    ],
    beforeSend: scrubEvent,
    beforeSendTransaction: (event: any) => {
        delete event.user;
        return event;
    },
    // Breadcrumbs (console lines, taps, web requests) can hold personal text, so drop them.
    beforeBreadcrumb: () => null,
    enableNativeFramesTracking: !isRunningInExpoGo(),
});

// Prevent auto-hiding
SplashScreen.preventAutoHideAsync().catch(() => { });

import { ThemeProvider } from '@/context/AppTheme';
import { useFonts } from 'expo-font';
import { GoblinOne_400Regular } from '@expo-google-fonts/goblin-one';
import { Acme_400Regular } from '@expo-google-fonts/acme';
import { CarterOne_400Regular } from '@expo-google-fonts/carter-one';
import { Lora_400Regular } from '@expo-google-fonts/lora';
import { Angkor_400Regular } from '@expo-google-fonts/angkor';
import { Nunito_700Bold } from '@expo-google-fonts/nunito';

import { AuthProvider } from '@/context/AuthContext';
import { SanctuaryAmbientLifecycle } from '@/components/audio/SanctuaryAmbientLifecycle';
import { OverlayProvider } from '@/context/OverlayContext';
import OverlayHost from '@/components/overlays/OverlayHost';
import { SubscriptionProvider } from '@/context/SubscriptionContext';

function RootLayout() {
    devLog("RootLayout: FULL RESTORE - MOUNTING");

    // Capture Navigation for Sentry
    const ref = useNavigationContainerRef();
    useEffect(() => {
        if (ref) {
            navigationIntegration.registerNavigationContainer(ref);
        }
    }, [ref]);

    const [fontsLoaded, fontError] = useFonts({
        GoblinOne: GoblinOne_400Regular,
        Acme: Acme_400Regular,
        CarterOne: CarterOne_400Regular,
        Georgia: Lora_400Regular,
        Angkor: Angkor_400Regular,
        Nunito_700Bold,
    });

    useEffect(() => {
        if (Platform.OS !== 'web' || typeof document === 'undefined') return;
        const id = 'soulkindred-figma-fonts';
        if (document.getElementById(id)) return;
        const link = document.createElement('link');
        link.id = id;
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,SOFT,WONK,wght@9..144,0,1,400..600&family=Manrope:wght@400;500;600;700;800&display=swap';
        document.head.appendChild(link);
    }, []);

    useEffect(() => {
        if (fontsLoaded || fontError) {
            devLog("RootLayout: Fonts loaded/error, hiding Splash");
            SplashScreen.hideAsync();
        }
    }, [fontsLoaded, fontError]);

    if (!fontsLoaded && !fontError) {
        return (
            <View style={{ flex: 1, backgroundColor: '#030921', justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ color: 'white' }}>Loading Fonts...</Text>
            </View>
        );
    }

    return (
        <SafeAreaProvider>
            <ThemeProvider>
                <OverlayProvider>
                    <AuthProvider>
                        <SanctuaryAmbientLifecycle />
                        <SubscriptionProvider>
                            <View style={{ flex: 1, backgroundColor: '#030921' }}>
                                <Slot />
                            </View>
                        </SubscriptionProvider>
                    </AuthProvider>
                    <OverlayHost />
                </OverlayProvider>
            </ThemeProvider>
        </SafeAreaProvider>
    );
}

export default Sentry.wrap(RootLayout);
