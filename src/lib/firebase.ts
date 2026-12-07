import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { initializeAuth, Auth, getAuth, type Persistence } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getFunctions, Functions } from 'firebase/functions';
import { Platform } from 'react-native';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { devWarn } from './log';

type FirebaseConfig = {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    measurementId?: string;
    databaseURL?: string;
};

function readConfig(): FirebaseConfig | null {
    const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
    const authDomain = process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN;
    const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
    const storageBucket = process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET;
    const messagingSenderId = process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
    const appId = process.env.EXPO_PUBLIC_FIREBASE_APP_ID;
    const measurementId = process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID;
    const databaseURL = process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL;

    if (!apiKey || !authDomain || !projectId || !storageBucket || !messagingSenderId || !appId) {
        return null;
    }

    return {
        apiKey,
        authDomain,
        projectId,
        storageBucket,
        messagingSenderId,
        appId,
        ...(measurementId ? { measurementId } : {}),
        ...(databaseURL ? { databaseURL } : {}),
    };
}

function phonePersistence(): Persistence {
    // This helper exists in the React Native build of firebase/auth.
    // The published type list leaves it out, so the extra field is named here.
    const authModule = require('firebase/auth') as typeof import('firebase/auth') & {
        getReactNativePersistence: (storage: typeof ReactNativeAsyncStorage) => Persistence;
    };
    return authModule.getReactNativePersistence(ReactNativeAsyncStorage);
}

function startAuth(firebaseApp: FirebaseApp): Auth {
    if (Platform.OS === 'web') {
        return getAuth(firebaseApp);
    }
    try {
        return initializeAuth(firebaseApp, {
            persistence: phonePersistence(),
        });
    } catch {
        // Another copy of this module already started auth.
        return getAuth(firebaseApp);
    }
}

function startFirebase(): {
    app: FirebaseApp | null;
    auth: Auth | null;
    db: Firestore | null;
    functions: Functions | null;
} {
    if (getApps().length > 0) {
        const existing = getApp();
        return {
            app: existing,
            auth: getAuth(existing),
            db: getFirestore(existing),
            functions: getFunctions(existing, 'us-central1'),
        };
    }

    const config = readConfig();
    if (!config) {
        devWarn('Firebase settings are missing, so the old Firebase features stay off.');
        return { app: null, auth: null, db: null, functions: null };
    }

    const firebaseApp = initializeApp(config);
    return {
        app: firebaseApp,
        auth: startAuth(firebaseApp),
        db: getFirestore(firebaseApp),
        functions: getFunctions(firebaseApp, 'us-central1'),
    };
}

const started = startFirebase();

export const app = started.app;
export const firebaseApp = started.app;
export const auth = started.auth;
export const db = started.db;
export const functions = started.functions;

export const ensureFirebase = () => app;
