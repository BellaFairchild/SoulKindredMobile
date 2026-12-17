import React from 'react';
import { useLocalSearchParams, Stack, Redirect } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import {
  ProfileSettingsScreen,
  ProfileSettingsScreenProps,
} from '@/features/profile/ProfileSettingsScreen';
import { SANCTUARY_TOKENS } from '@/components/home/LuminousSurface';

function isValidSection(section: unknown): section is ProfileSettingsScreenProps['section'] {
  return (
    typeof section === 'string' &&
    ['account', 'notifications', 'privacy', 'general'].includes(section)
  );
}

export default function ProfileSettingsRoute() {
  const { section } = useLocalSearchParams();

  if (!section) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: SANCTUARY_TOKENS.bgBase,
        }}
      >
        <ActivityIndicator size="large" color={SANCTUARY_TOKENS.cyan} />
      </View>
    );
  }

  const sectionStr = Array.isArray(section) ? section[0] : section;

  if (!isValidSection(sectionStr)) {
    return <Redirect href="/profile/settings/general" />;
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ProfileSettingsScreen section={sectionStr} />
    </>
  );
}
