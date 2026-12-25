import React from 'react';
import { View, StyleSheet, Linking, Alert } from 'react-native';
import { useRouter } from 'expo-router';

import {
  SoulScreen,
  GlassCard,
  DisplayTitle,
  BodyText,
  GlassButton,
} from '@/components/home/SoulUI';

async function openLink(url: string, fallback: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Please use this number', fallback);
  }
}

/**
 * Always-free, offline-safe crisis support screen.
 * Intentionally avoids auth/drawer/Convex hooks so it works before login and during outages.
 */
export default function GetHelpScreen() {
  const router = useRouter();

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <SoulScreen
      title="Get Help"
      eyebrow="SOULKINDRED"
      hideAppHeader
      onBack={goBack}
    >
      {/* Card 1: Figma "You deserve real support." */}
      <GlassCard>
        <DisplayTitle size={28}>You deserve real support.</DisplayTitle>
        <BodyText muted={false}>
          SoulKindred isn’t professional care or a crisis service. Nobody monitors this app for
          emergencies. If you feel unsafe, please reach out to someone you trust or a local support
          service.
        </BodyText>
        <BodyText muted={false}>
          If you’re in immediate danger, call your local emergency number. In Canada and the United
          States, call 9-1-1.
        </BodyText>
        <GlassButton
          icon="warning-outline"
          label="Call 9-1-1"
          tone="danger"
          accessibilityLabel="Call 911 for immediate danger"
          onPress={() => openLink('tel:911', 'Call 911.')}
        />
      </GlassCard>

      {/* Card 2: Figma "Free crisis support in Canada & the US" */}
      <GlassCard selected>
        <DisplayTitle size={22}>Free crisis support in Canada &amp; the US</DisplayTitle>
        <BodyText muted={false}>
          Call or text 9-8-8 at any time. Free, confidential support from trained responders, 24
          hours a day.
        </BodyText>
        <View style={styles.btnRow}>
          <GlassButton
            icon="call-outline"
            label="Call 9-8-8"
            accessibilityLabel="Call 988, the Suicide Crisis Helpline, in Canada and the United States"
            onPress={() => openLink('tel:988', 'Call 988.')}
          />
          <GlassButton
            icon="chatbubble-ellipses-outline"
            label="Text 9-8-8"
            accessibilityLabel="Text 988, the Suicide Crisis Helpline, in Canada and the United States"
            onPress={() => openLink('sms:988', 'Text 988.')}
          />
        </View>
      </GlassCard>

      {/* Card 3: International lines */}
      <GlassCard>
        <DisplayTitle size={22}>Outside Canada &amp; the US</DisplayTitle>
        <BodyText>
          Find a free, confidential local helpline for your country at findahelpline.com.
        </BodyText>
        <GlassButton
          icon="globe-outline"
          label="Find a local line"
          accessibilityLabel="Find a local helpline at findahelpline.com"
          onPress={() =>
            openLink('https://findahelpline.com', 'Open findahelpline.com in your browser.')
          }
        />
      </GlassCard>
    </SoulScreen>
  );
}

const styles = StyleSheet.create({
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 2,
  },
});
