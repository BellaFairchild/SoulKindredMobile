import React from "react";
import { View, Text, StyleSheet, Image, Pressable } from "react-native";
import { useTheme } from '@/context/AppTheme';

type Props = {
  message: string;
  isUser?: boolean;
  avatar?: string;
  safety?: boolean;
  onGetHelp?: () => void;
};

export default function ChatBubble({ message, isUser = false, avatar, safety = false, onGetHelp }: Props) {
  const { theme } = useTheme() as any;
  const isLight = theme.mode === "light";

  const alignment = isUser ? "flex-end" : "flex-start";

  // Specific colors and styles from mockup
  const userBg = theme.mode === 'light' ? "#5EDDFF" : theme.primary;
  const aiBg = "#7C3AED"; // Mockup purple, a little deeper so white text is easy to read

  const textColor = isUser ? "#0F172A" : "#FFFFFF";

  return (
    <View style={[styles.row, { justifyContent: alignment, paddingLeft: !isUser && avatar ? 0 : 12 }]}>
      {!isUser && avatar && (
        <View style={styles.avatarContainer}>
          <Image source={{ uri: avatar }} style={styles.avatar} />
        </View>
      )}

      <View style={[styles.column, { marginLeft: !isUser && avatar ? 10 : 0 }]}>
        <View style={[
          styles.bubble,
          {
            backgroundColor: isUser ? userBg : aiBg,
            maxWidth: "100%",
          }
        ]}>
          <Text style={[
            styles.text,
            {
              color: textColor,
              fontFamily: isUser ? theme.typography.main : undefined,
              fontSize: 18,
              lineHeight: 26
            }
          ]}>
            {message}
          </Text>
        </View>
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
    width: "100%",
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  column: {
    maxWidth: "80%",
    flexShrink: 1,
  },
  bubble: {
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 14,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  text: {
    fontWeight: '500',
  },
  helpBtn: {
    minHeight: 56,
    marginTop: 8,
    borderRadius: 16,
    backgroundColor: "#0F766E",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  helpBtnPressed: {
    opacity: 0.85,
  },
  helpBtnLabel: {
    color: "#FFFFFF",
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "800",
    textAlign: "center",
  },
});
