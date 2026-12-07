import { devError, devLog } from '../lib/log';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { ClerkProvider, useAuth as useClerkAuth, useUser } from "@clerk/clerk-expo";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexReactClient } from "convex/react";
import * as SecureStore from "expo-secure-store";

// Convex Client Setup
const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

if (!convexUrl || !publishableKey) {
    devError("Missing Convex/Clerk environment variables! Check .env");
}

const convex = new ConvexReactClient(convexUrl || "", {
    unsavedChangesWarning: false,
});

// Token Cache for Clerk (adapts SecureStore for Clerk's usage)
const tokenCache = {
    async getToken(key: string) {
        try {
            return await SecureStore.getItemAsync(key);
        } catch (error) {
            devError("SecureStore get item error");
            return null;
        }
    },
    async saveToken(key: string, value: string) {
        try {
            return await SecureStore.setItemAsync(key, value);
        } catch (error) {
            devError("SecureStore set item error");
            return;
        }
    },
};

// The sign-in screens still call these. Clerk is the live sign-in.
// These keep the same result the screens already get today:
// email login does not sign anyone in, and the other buttons report that they are unavailable.
type SignupProfile = {
    username: string;
    companionType: string | null;
    avatarId: string | null;
    aiName: string;
    ageRange: string | null;
    language: string;
    personality: Record<string, number>;
    voiceId: string;
    themeId: string;
    planId: string;
    billingCycle: string;
};

interface AuthContextType {
    user: any | null; // Clerk User
    loading: boolean;
    login: (email?: string, password?: string) => void;
    logout: () => Promise<void>;
    signup: (email: string, password: string, profile: SignupProfile) => Promise<void>;
    signInWithGoogle: () => Promise<void>;
    signInWithFacebook: () => Promise<void>;
}

function unavailable(name: string): Promise<void> {
    return Promise.reject(new Error(`${name} is not a function`));
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Wrapper Component that provides the Context
function AuthContextWrapper({ children }: { children: React.ReactNode }) {
    const { user, isLoaded } = useUser();
    const { signOut } = useClerkAuth();

    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isLoaded) {
            setLoading(false);
        }
    }, [isLoaded]);

    const logout = async () => {
        await signOut();
    };

    // Placeholder login. Extra email and password arguments are ignored, same as before.
    const login = (_email?: string, _password?: string) => {
        devLog("Trigger login flow logic here if needed");
    };

    const signup: AuthContextType['signup'] = () => unavailable('signup');
    const signInWithGoogle = () => unavailable('signInWithGoogle');
    const signInWithFacebook = () => unavailable('signInWithFacebook');

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, signup, signInWithGoogle, signInWithFacebook }}>
            {children}
        </AuthContext.Provider>
    );
}

// Main Provider
export function AuthProvider({ children }: { children: React.ReactNode }) {
    if (!publishableKey) {
        return null; // Or Error Text
    }

    return (
        <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
            <ConvexProviderWithClerk client={convex} useAuth={useClerkAuth}>
                <AuthContextWrapper>
                    {children}
                </AuthContextWrapper>
            </ConvexProviderWithClerk>
        </ClerkProvider>
    );
}

// Hook for consuming auth
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        // Graceful fallback for components inside Clerk but outside our wrapper?
        // Usually we throw, but for migration safety:
        return {
            user: null,
            loading: true,
            login: () => { },
            logout: async () => { },
            signup: () => unavailable('signup'),
            signInWithGoogle: () => unavailable('signInWithGoogle'),
            signInWithFacebook: () => unavailable('signInWithFacebook'),
        };
    }
    return context;
}



