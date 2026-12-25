import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';

import { useAppStore } from '@/state/store';
import { VOICE_ENABLED } from '@/constants/features';
import { HOME_IMAGES, ICONS_3D } from '@/components/home/SanctuaryAssets';
import {
  SoulScreen,
  GlassCard,
  DisplayTitle,
  BodyText,
  GlassButton,
  GradientButton,
  RowCard,
} from '@/components/home/SoulUI';

export default function CompanionScreen() {
  const router = useRouter();
  const {
    companionName,
    companionAge,
    companionGender,
    companionTraits,
    companionIntensity,
    companionVoiceId,
    currentSceneId,
  } = useAppStore();

  const resolvedCompanion =
    companionName && companionName.trim().length > 0 && companionName !== 'Soul Kindred'
      ? companionName
      : 'Aria';

  const traitList =
    companionTraits && companionTraits.length > 0
      ? companionTraits
      : ['Empathetic', 'Supportive'];

  const formattedTraits = traitList
    .map((t) => t.charAt(0).toUpperCase() + t.slice(1))
    .join(' · ');

  return (
    <SoulScreen title="Companion Profile" eyebrow="SOULKINDRED">
      {/* Figma #15 Companion Profile Hero Card */}
      <GlassCard>
        <View style={styles.portraitWrap}>
          <ExpoImage
            source={HOME_IMAGES.companionAvatar}
            style={styles.portrait}
            contentFit="cover"
          />
        </View>

        <View style={styles.identityBlock}>
          <DisplayTitle size={28}>{resolvedCompanion}</DisplayTitle>
          <BodyText>
            {formattedTraits} · AI companion
          </BodyText>
        </View>

        <View style={styles.btnRow}>
          <GlassButton
            label="Edit companion"
            onPress={() => router.push('/settings/identity')}
          />
          <GlassButton
            label="Memory settings"
            onPress={() => router.push('/(drawer)/memories')}
          />
        </View>

        <GradientButton
          label="Start chatting"
          onPress={() => router.push('/(drawer)/(tabs)/chat')}
        />
      </GlassCard>

      {/* Customization routes styled as Figma RowCards */}
      <View style={styles.rows}>
        <RowCard
          icon={{ image: ICONS_3D.creator, size: 30 }}
          title="Identity"
          subtitle={`${resolvedCompanion} · ${companionAge || 'Timeless'} · ${companionGender || 'Non-binary'}`}
          onPress={() => router.push('/settings/identity')}
        />
        <RowCard
          icon={{ image: ICONS_3D.kindreds, size: 30 }}
          title="Personality & Tone"
          subtitle={`${formattedTraits} · Warmth ${companionIntensity}%`}
          onPress={() => router.push('/settings/personality')}
        />
        <RowCard
          icon={{ ionicon: 'mic-outline' }}
          title="Voice"
          subtitle={
            VOICE_ENABLED
              ? companionVoiceId
                ? 'Custom voice selected'
                : 'Choose a companion voice'
              : 'Text chat is active now; spoken voice arrives later'
          }
          onPress={() => router.push('/settings/voice')}
        />
        <RowCard
          icon={{ image: ICONS_3D.worlds, size: 30 }}
          title="Environment & Worlds"
          subtitle={`Current sanctuary: ${currentSceneId || 'Twilight at the Cabin'}`}
          onPress={() => router.push('/(drawer)/scenes')}
        />
      </View>
    </SoulScreen>
  );
}

const styles = StyleSheet.create({
  portraitWrap: {
    width: 120,
    height: 120,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.35)',
  },
  portrait: {
    width: '100%',
    height: '100%',
  },
  identityBlock: {
    gap: 4,
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  rows: {
    gap: 12,
  },
});
