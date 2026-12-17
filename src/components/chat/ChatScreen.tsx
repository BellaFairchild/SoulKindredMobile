import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';

import { useChat } from '@/hooks/useChat';
import { VOICE_ENABLED, VOICE_COMING_SOON_TITLE, VOICE_COMING_SOON_MESSAGE } from '@/constants/features';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { useSubscription } from '@/context/SubscriptionContext';
import { useVoiceEnergy } from '@/hooks/useVoiceEnergy';
import { TAB_BAR_HEIGHT, TAB_BAR_BOTTOM_MARGIN } from '@/constants/layout';
import { useAppStore } from '@/state/store';
import SceneSelector from '@/components/chat/SceneSelector';
import ChatBubble from './ChatBubble';
import { HOME_IMAGES, HOME_SVG_ICONS } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuaryTopHeader, SANCTUARY_HEADER_HEIGHT } from '@/components/home/SanctuaryTopHeader';

const QUICK_STARTERS = [
  'Help me unwind after today',
  'I need a grounded perspective',
  'Let’s sit quietly for a minute',
] as const;

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const isWide = screenWidth >= 900;
  const compactComposer = screenWidth < 420;
  const openHelp = () => router.push('/(drawer)/support');

  const bottomOffset = TAB_BAR_HEIGHT + TAB_BAR_BOTTOM_MARGIN;

  const { messages, isLoading, sendMessage } = useChat();
  const { startRecording, stopRecording, isRecording } = useVoiceRecorder();
  const { speak, stop: stopSpeaking, isSpeaking } = useTextToSpeech();
  const { isPremium } = useSubscription();
  const { energy, isTired, checkReset, refill } = useVoiceEnergy();
  const companionName = useAppStore((s) => s.companionName);

  const resolvedCompanion =
    companionName && companionName.trim().length > 0 && companionName !== 'Soul Kindred'
      ? companionName
      : 'Aria';

  useEffect(() => {
    checkReset();
  }, []);

  useEffect(() => {
    if (energy <= 0 || isTired) {
      refill();
    }
  }, [energy, isTired]);

  const [inputText, setInputText] = useState('');
  const [sceneSelectorVisible, setSceneSelectorVisible] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (messages.length > 0) {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    }
  }, [messages]);

  useEffect(() => {
    const lastMsg = messages[0];
    if (lastMsg && lastMsg.user._id === 2 && !isSpeaking) {
      speak(lastMsg.text);
    }
  }, [messages]);

  const handleSend = (overrideText?: string) => {
    const textToSend = (overrideText ?? inputText).trim();
    if (textToSend) {
      sendMessage(textToSend);
      if (!overrideText) setInputText('');
    }
  };

  const handleMicPress = async () => {
    if (!VOICE_ENABLED) {
      Alert.alert(VOICE_COMING_SOON_TITLE, VOICE_COMING_SOON_MESSAGE);
      return;
    }
    if (isRecording) {
      stopRecording();
    } else {
      stopSpeaking();
      startRecording((text) => {
        if (text && text.trim()) {
          sendMessage(text);
        } else {
          Alert.alert("I couldn't hear you", 'Please try speaking closer to the microphone.');
        }
      });
    }
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      Alert.alert('Image Selected', 'Sharing images with your companion is coming soon.');
      sendMessage('[Shared an image]');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />

      {/* Subtle Ambient Sanctuary Backdrop Photo */}
      <ExpoImage
        source={HOME_IMAGES.sanctuaryCabin}
        style={[StyleSheet.absoluteFill, { opacity: 0.16 }]}
        contentFit="cover"
      />
      <LinearGradient
        colors={['rgba(7, 14, 32, 0.72)', 'rgba(7, 14, 32, 0.88)', 'rgba(7, 14, 32, 0.96)']}
        style={StyleSheet.absoluteFill}
      />

      <SanctuaryTopHeader />

      <View
        style={[
          styles.bodyShell,
          isWide ? styles.bodyWide : styles.bodyMobile,
          { paddingTop: insets.top + SANCTUARY_HEADER_HEIGHT + 12 },
        ]}
      >
        {/* Crisis Help Quick Bar (Always Visible & Accessible) */}
        <Pressable
          onPress={openHelp}
          accessibilityRole="button"
          accessibilityLabel="Need help now. Call or text 988. Opens more crisis lines."
          accessibilityHint="Opens free crisis lines, including call or text 988"
          style={({ pressed }) => [styles.helpEntry, pressed && styles.pressed]}
        >
          <View style={styles.helpLeft}>
            <View style={styles.helpDot} />
            <Text style={styles.helpEntryText}>Need help now?</Text>
          </View>
          <Text style={styles.helpEntrySub}>Call or text 988 →</Text>
        </Pressable>

        {/* Messages or Calm Empty State */}
        {messages.length === 0 ? (
          <View style={styles.emptyWrap}>
            <LuminousGlass
              radius={28}
              showTopLightPass
              style={styles.emptyCard}
              contentStyle={styles.emptyCardContent}
            >
              <View style={styles.companionHalo}>
                <ExpoImage
                  source={HOME_IMAGES.companionAvatar}
                  style={styles.companionHeroAvatar}
                  contentFit="cover"
                />
              </View>
              <Text style={styles.emptyEyebrow}>TALK TOGETHER · YOUR SANCTUARY</Text>
              <Text style={styles.emptyTitle}>
                At home with {resolvedCompanion}
                <Text style={styles.cyanAccent}>.</Text>
              </Text>
              <Text style={styles.emptySubtitle}>
                “I saved you the comfiest seat. Share whatever’s on your mind—there’s no rush here.”
              </Text>

              <View style={styles.starterRow}>
                {QUICK_STARTERS.map((prompt) => (
                  <Pressable
                    key={prompt}
                    onPress={() => handleSend(prompt)}
                    style={({ pressed }) => [styles.starterChip, pressed && styles.pressed]}
                  >
                    <Text style={styles.starterChipText}>{prompt}</Text>
                  </Pressable>
                ))}
              </View>
            </LuminousGlass>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => (
              <ChatBubble
                message={item.text}
                isUser={item.user._id === 1}
                safety={item.safety}
                onGetHelp={openHelp}
              />
            )}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            inverted
            showsVerticalScrollIndicator={false}
          />
        )}

        {isLoading && messages.length > 0 && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={SANCTUARY_TOKENS.cyan} />
            <Text style={styles.loadingText}>{resolvedCompanion} is listening...</Text>
          </View>
        )}

        {/* Luminous Glass Composer Docked Above Bottom Nav */}
        <View style={{ paddingBottom: insets.bottom + bottomOffset + 22, paddingTop: 10 }}>
          {compactComposer && toolsOpen && (
            <View style={styles.toolsRow}>
              <Pressable
                onPress={() => {
                  setToolsOpen(false);
                  Alert.alert(VOICE_COMING_SOON_TITLE, VOICE_COMING_SOON_MESSAGE);
                }}
                style={styles.toolChip}
              >
                <Ionicons name="headset-outline" size={18} color={SANCTUARY_TOKENS.cyan} />
                <Text style={styles.toolChipLabel}>Voice</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setToolsOpen(false);
                  handlePickImage();
                }}
                style={styles.toolChip}
              >
                <Ionicons name="images-outline" size={18} color={SANCTUARY_TOKENS.cyan} />
                <Text style={styles.toolChipLabel}>Photo</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setToolsOpen(false);
                  setSceneSelectorVisible(true);
                }}
                style={styles.toolChip}
              >
                <Ionicons name="earth-outline" size={18} color={SANCTUARY_TOKENS.cyan} />
                <Text style={styles.toolChipLabel}>Scene</Text>
              </Pressable>
            </View>
          )}

          <LuminousGlass radius={22} strongBorder contentStyle={styles.composerRow}>
            {compactComposer ? (
              <Pressable
                hitSlop={8}
                onPress={() => setToolsOpen((o) => !o)}
                style={styles.composerIconBtn}
                accessibilityLabel={toolsOpen ? 'Hide extra chat tools' : 'More chat tools'}
              >
                <Ionicons
                  name={toolsOpen ? 'close' : 'add'}
                  size={24}
                  color={SANCTUARY_TOKENS.cyanSoft}
                />
              </Pressable>
            ) : (
              <View style={styles.composerLeftTools}>
                <Pressable
                  onPress={() => Alert.alert(VOICE_COMING_SOON_TITLE, VOICE_COMING_SOON_MESSAGE)}
                  style={styles.composerIconBtn}
                  accessibilityLabel="Voice chat"
                >
                  <ExpoImage
                    source={HOME_SVG_ICONS.mic.source}
                    style={{ width: 20, height: 20 }}
                    contentFit="contain"
                  />
                </Pressable>
                <Pressable
                  onPress={handlePickImage}
                  style={styles.composerIconBtn}
                  accessibilityLabel="Share a photo"
                >
                  <Ionicons name="images-outline" size={20} color={SANCTUARY_TOKENS.cyanSoft} />
                </Pressable>
                <Pressable
                  onPress={() => setSceneSelectorVisible(true)}
                  style={styles.composerIconBtn}
                  accessibilityLabel="Choose a scene"
                >
                  <Ionicons name="earth-outline" size={20} color={SANCTUARY_TOKENS.cyanSoft} />
                </Pressable>
              </View>
            )}

            <TextInput
              style={styles.input}
              placeholder={isRecording ? 'Listening...' : `Message ${resolvedCompanion}...`}
              placeholderTextColor="rgba(166, 202, 226, 0.55)"
              value={inputText}
              onChangeText={setInputText}
              editable={!isRecording}
              onSubmitEditing={() => handleSend()}
              returnKeyType="send"
            />

            {inputText.trim().length > 0 ? (
              <Pressable
                onPress={() => handleSend()}
                accessibilityRole="button"
                accessibilityLabel="Send message"
                style={({ pressed }) => [styles.sendBtnWrap, pressed && styles.pressed]}
              >
                <LinearGradient
                  colors={SANCTUARY_TOKENS.ctaGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.sendBtn}
                >
                  <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
                </LinearGradient>
              </Pressable>
            ) : (
              <Pressable
                onPress={handleMicPress}
                accessibilityRole="button"
                accessibilityLabel="Voice input"
                style={({ pressed }) => [styles.micCircle, pressed && styles.pressed]}
              >
                <ExpoImage
                  source={HOME_SVG_ICONS.mic.source}
                  style={{ width: 20, height: 20 }}
                  contentFit="contain"
                />
              </Pressable>
            )}
          </LuminousGlass>
        </View>
      </View>

      <SceneSelector
        visible={sceneSelectorVisible}
        onClose={() => setSceneSelectorVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
  },
  bodyShell: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
  },
  bodyWide: {
    maxWidth: 920,
    paddingHorizontal: 28,
  },
  bodyMobile: {
    paddingHorizontal: 14,
  },
  helpEntry: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.36)',
    backgroundColor: 'rgba(12, 42, 52, 0.72)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  helpLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  helpDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#5EEAD4',
  },
  helpEntryText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: '#F0FDFA',
  },
  helpEntrySub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    color: '#5EEAD4',
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
  },
  emptyCard: {
    width: '100%',
    maxWidth: 560,
  },
  emptyCardContent: {
    padding: 28,
    alignItems: 'center',
  },
  companionHalo: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    borderColor: 'rgba(103, 243, 255, 0.72)',
    overflow: 'hidden',
    marginBottom: 16,
  },
  companionHeroAvatar: {
    width: '100%',
    height: '100%',
  },
  emptyEyebrow: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1.8,
    color: SANCTUARY_TOKENS.cyan,
  },
  emptyTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8,
    color: SANCTUARY_TOKENS.textPrimary,
    textAlign: 'center',
    marginTop: 6,
  },
  cyanAccent: {
    color: SANCTUARY_TOKENS.cyan,
  },
  emptySubtitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 23,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
    marginTop: 10,
    maxWidth: 440,
  },
  starterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
  },
  starterChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.34)',
    backgroundColor: 'rgba(14, 30, 62, 0.75)',
  },
  starterChipText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingVertical: 12,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  loadingText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
  },
  toolsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  toolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 35, 70, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.3)',
  },
  toolChipLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    fontWeight: '700',
    color: SANCTUARY_TOKENS.textPrimary,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  composerLeftTools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  composerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    color: SANCTUARY_TOKENS.textPrimary,
    paddingHorizontal: 10,
    paddingVertical: 10,
    minHeight: 42,
  },
  sendBtnWrap: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(21, 43, 84, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.985 }],
  },
});
