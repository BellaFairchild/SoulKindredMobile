import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import { SANCTUARY_FONTS, SANCTUARY_TOKENS } from '@/components/home/LuminousSurface';

type Props = {
  message: string;
  isUser?: boolean;
  avatar?: string;
  safety?: boolean;
  onGetHelp?: () => void;
};

export default function ChatBubble({
  message,
  isUser = false,
  avatar,
  safety = false,
  onGetHelp,
}: Props) {
  return (
    <View style={[styles.row, { justifyContent: isUser ? 'flex-end' : 'flex-start' }]}>
      {!isUser && (
        <View style={styles.avatarContainer}>
          <ExpoImage
            source={avatar ? { uri: avatar } : HOME_IMAGES.companionAvatar}
            style={styles.avatar}
            contentFit="cover"
          />
        </View>
      )}

      <View style={[styles.column, !isUser && { marginLeft: 10 }]}>
        {isUser ? (
          <LinearGradient
            colors={['#0B8DB5', '#2B6EF5', '#7C3AED']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.bubble, styles.userBubble]}
          >
            <Text style={styles.userText}>{message}</Text>
          </LinearGradient>
        ) : (
          <View style={[styles.bubble, styles.aiBubble, safety && styles.safetyBubble]}>
            <Text style={styles.aiText}>{message}</Text>
          </View>
        )}

        {safety && !isUser && onGetHelp ? (
          <Pressable
            onPress={onGetHelp}
            accessibilityRole="button"
            accessibilityLabel="Open Get Help. Crisis lines including call or text 988."
            style={({ pressed }) => [styles.helpBtn, pressed && styles.helpBtnPressed]}
          >
            <Text style={styles.helpBtnLabel}>Open Get Help</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  avatarContainer: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: 'rgba(103, 243, 255, 0.55)',
    overflow: 'hidden',
    backgroundColor: 'rgba(16, 35, 70, 0.85)',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  column: {
    maxWidth: '80%',
    flexShrink: 1,
  },
  bubble: {
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  userBubble: {
    borderBottomRightRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(138, 246, 255, 0.65)',
  },
  aiBubble: {
    borderBottomLeftRadius: 6,
    backgroundColor: 'rgba(14, 28, 58, 0.90)',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.36)',
  },
  safetyBubble: {
    borderColor: 'rgba(94, 234, 212, 0.75)',
    backgroundColor: 'rgba(10, 38, 46, 0.92)',
  },
  userText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '600',
    fontSize: 16,
    lineHeight: 24,
    color: '#FFFFFF',
  },
  aiText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '500',
    fontSize: 16,
    lineHeight: 24,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  helpBtn: {
    minHeight: 52,
    marginTop: 10,
    borderRadius: 14,
    backgroundColor: '#0F766E',
    borderWidth: 1,
    borderColor: '#5EEAD4',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  helpBtnPressed: {
    opacity: 0.85,
  },
  helpBtnLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
});
