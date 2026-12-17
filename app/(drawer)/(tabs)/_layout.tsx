import React from 'react';
import { Tabs } from 'expo-router';
import NotchedTabBar from '@/components/tools/NotchedTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}
      tabBar={(props) => <NotchedTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="journal" options={{ title: 'Journal' }} />
      <Tabs.Screen name="chat" options={{ title: 'Chat' }} />
      <Tabs.Screen name="wellness" options={{ title: 'Wellness' }} />
    </Tabs>
  );
}
