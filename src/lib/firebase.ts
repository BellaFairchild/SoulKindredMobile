import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { initializeAuth, Auth, getAuth, type Persistence } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getFunctions, Functions } from 'firebase/functions';
import { Platform } from 'react-native';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
    // The key is no longer saved in the code. Set it per build with EXPO_PUBLIC_FIREBASE_API_KEY.
    // The fallback text only stops the app from crashing at start-up when it is missing;
    // old Firebase features will simply fail until the key is set.
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "missing-set-EXPO_PUBLIC_FIREBASE_API_KEY",
    authDomain: "soulkindred.firebaseapp.com",
    databaseURL: "https://soulkindred-default-rtdb.firebaseio.com",
    projectId: "soulkindred",
    storageBucket: "soulkindred.firebasestorage.app",
    messagingSenderId: "740295586971",
    appId: "1:740295586971:web:3e3234ba2bf85ecd28023e",
    measurementId: "G-0QDTDGJZ99"
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let functions: Functions;

function phonePersistence(): Persistence {
    // This helper exists in the React Native build of firebase/auth.
    // The published type list leaves it out, so the extra field is named here.
    const authModule = require('firebase/auth') as typeof import('firebase/auth') & {
        getReactNativePersistence: (storage: typeof ReactNativeAsyncStorage) => Persistence;
    };
    return authModule.getReactNativePersistence(ReactNativeAsyncStorage);
}

if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
    if (Platform.OS === 'web') {
        auth = getAuth(app);
    } else {
        auth = initializeAuth(app, {
            persistence: phonePersistence(),
        });
    }
} else {
    app = getApp();
    auth = getAuth(app);
}

db = getFirestore(app);
functions = getFunctions(app, "us-central1");

export { app, app as firebaseApp, auth, db, functions };

export const ensureFirebase = () => {
    return app;
};
