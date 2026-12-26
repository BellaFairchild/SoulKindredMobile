import { devError } from '../lib/log';
import React, { createContext, useContext } from 'react';
import { ClerkProvider, useAuth as useClerkAuth, useUser } from "@clerk/clerk-expo";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexReactClient } from "convex/react";
import { Platform, Text, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { stopSanctuaryAmbient } from "@/audio/sanctuaryAmbientPlayer";

// Convex Client Setup
const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

if (!convexUrl || !publishableKey) {
    devError("Missing Convex/Clerk environment variables! Check .env");
}

const convex = convexUrl ? new ConvexReactClient(convexUrl, { unsavedChangesWarning: false }) : null;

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

type AuthContextType = {
    user: ReturnType<typeof useUser>["user"];
    loading: boolean;
    logout: () => Promise<void>;
};
const AuthContext = createContext<AuthContextType | undefined>(undefined);

function AuthContextWrapper({ children }: { children: React.ReactNode }) {
    const { user, isLoaded } = useUser();
    const { signOut } = useClerkAuth();
    return <AuthContext.Provider value={{
        user,
        loading: !isLoaded,
        logout: async () => {
            await Promise.race([
                stopSanctuaryAmbient("sign_out"),
                new Promise((resolve) => setTimeout(resolve, 1500)),
            ]);
            await signOut();
        },
    }}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    if (!publishableKey || !convex) {
        return <View style={{ flex: 1, justifyContent: "center", padding: 24 }}>
            <Text accessibilityRole="alert">Soul Kindred is not configured for this build.</Text>
        </View>;
    }
    return (
        <ClerkProvider publishableKey={publishableKey} tokenCache={Platform.OS === "web" ? undefined : tokenCache}>
            <ConvexProviderWithClerk client={convex} useAuth={useClerkAuth}>
                <AuthContextWrapper>{children}</AuthContextWrapper>
            </ConvexProviderWithClerk>
        </ClerkProvider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("AuthProvider is required");
    return context;
}
