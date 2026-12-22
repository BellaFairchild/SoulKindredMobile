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
  // Match Figma drawer width (~90% of mobile viewport, leaving a clear right strip to tap outside).
  const { width: screenWidth } = useWindowDimensions();
  const drawerWidth = Math.min(360, Math.round(screenWidth * 0.89));

  const { isAuthenticated, isLoading } = useConvexAuth();
  const profile = useQuery(api.users.getUser, isAuthenticated ? {} : "skip");
  if (isLoading || (isAuthenticated && profile === undefined)) return <ActivityIndicator accessibilityLabel="Loading your profile" />;
  if (!profile?.adultConfirmed || !profile.onboardingComplete || profile.deletionPending) return <Redirect href="/" />;

  return (
    <Drawer
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        overlayColor: isLight ? 'rgba(0,0,0,0.35)' : 'rgba(2,6,18,0.72)',
        drawerStyle: {
          width: drawerWidth,
          backgroundColor: '#081126',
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
