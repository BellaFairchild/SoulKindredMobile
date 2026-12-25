import { useAuth } from "@clerk/clerk-expo";
import { Redirect } from "expo-router";
import { useConvexAuth, useQuery } from "convex/react";
import { ActivityIndicator } from "react-native";
import { api } from "../../convex/_generated/api";
import React from 'react';
import { useWindowDimensions } from 'react-native';
import { Drawer } from 'expo-router/drawer';
import { SoulDrawerContent } from '@/components/nav/SoulDrawerContent';
import { useTheme } from '@/context/AppTheme';

export default function DrawerLayout() {
  const { theme } = useTheme() as any;
  const isLight = theme.mode === 'light';
  // Leave a strip of the screen showing on small phones so it's easy to tap outside and close.
  const { width: screenWidth } = useWindowDimensions();
  const drawerWidth = Math.min(310, Math.round(screenWidth * 0.85));

  const { userId, isLoaded } = useAuth();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const profile = useQuery(api.users.getUser, isAuthenticated && userId ? {} : "skip");
  if (!isLoaded || isLoading || (isAuthenticated && userId && (profile === undefined || (profile && profile.clerkId !== userId)))) return <ActivityIndicator accessibilityLabel="Loading your profile" />;
  if (!isAuthenticated || !userId || !profile?.adultConfirmed || !profile.onboardingComplete || profile.deletionPending) return <Redirect href="/" />;

  return (
    <Drawer
      key={userId}
      screenOptions={{
        headerShown: false,
        drawerType: 'slide',
        overlayColor: isLight ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.6)',
        drawerStyle: {
          width: drawerWidth,
          backgroundColor: theme.appBackground
        },
      }}
      drawerContent={(props) => <SoulDrawerContent {...props} />}
    >
      <Drawer.Screen name="(tabs)" options={{ drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="profile" options={{ title: 'Profile' }} />
      <Drawer.Screen name="companion" options={{ title: 'Companion' }} />

      <Drawer.Screen name="vault" options={{ title: 'Vault' }} />
      <Drawer.Screen name="scenes" options={{ title: 'Scenes' }} />
      <Drawer.Screen name="support" options={{ title: 'Get Help' }} />
      <Drawer.Screen name="settings" options={{ title: 'Settings' }} />
      <Drawer.Screen name="mood" options={{ title: "Mood check-in", drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="insights" options={{ title: "Insights", drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="memories" options={{ title: "Memory Journal", drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="voice" options={{ title: "Voice Studio", drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="plan" options={{ title: "Plan & Usage", drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="journeys" options={{ title: "Calm Journeys", drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="management" options={{ title: 'App Management' }} />
    </Drawer>
  );
}
