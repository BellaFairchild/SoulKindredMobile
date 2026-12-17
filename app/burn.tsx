import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Modal,
  Animated,
  Easing,
  Platform,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { useSubscription } from '@/context/SubscriptionContext';
import { useBurnLimit } from '@/hooks/useBurnLimit';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { useAppStore } from '@/state/store';
import { HOME_IMAGES, HOME_EMOJIS } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  AuroraHairline,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

const FREE_AUDIO_LIMIT = 1;

export default function BurnScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const { isPremium } = useSubscription();
  const { burnsToday, incrementBurn, checkReset } = useBurnLimit();
  const { startRecording, stopRecording, isRecording } = useVoiceRecorder();
  const sparks = useAppStore((s) => s.sparks);

  const [mode, setMode] = useState<'text' | 'audio'>('text');
  const [text, setText] = useState('');
  const [burnPhase, setBurnPhase] = useState<'idle' | 'burning' | 'released'>('idle');
  const [releasedKind, setReleasedKind] = useState<'text' | 'audio'>('text');

  const emberPulse = useRef(new Animated.Value(0)).current;

  const canBurnAudio = isPremium || burnsToday < FREE_AUDIO_LIMIT;

  useEffect(() => {
    checkReset();
  }, []);

  useEffect(() => {
    if (burnPhase === 'burning' || isRecording) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(emberPulse, {
            toValue: 1,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(emberPulse, {
            toValue: 0,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      emberPulse.setValue(0);
    }
  }, [burnPhase, isRecording, emberPulse]);

  const handleBurnText = () => {
    if (!text.trim()) {
      Alert.alert('Nothing to release yet', 'Write whatever feels heavy first, then let the fire take it.');
      return;
    }
    setReleasedKind('text');
    setBurnPhase('burning');
    setTimeout(() => {
      setText('');
      setBurnPhase('released');
    }, 1800);
  };

  const handleRecordToggle = async () => {
    if (isRecording) {
      await stopRecording();
      setReleasedKind('audio');
      setBurnPhase('burning');
      if (!isPremium) {
        incrementBurn();
      }
      setTimeout(() => {
        setBurnPhase('released');
      }, 1800);
    } else {
      if (!canBurnAudio) {
        Alert.alert(
          'Daily audio release used',
          'You’ve used your free audio burn for today. Written Worry Fire releases are always unlimited, or explore Soul Plus for unlimited spoken releases.',
          [
            { text: 'Use Written Release', onPress: () => setMode('text') },
            { text: 'View Soul Plus', onPress: () => router.push('/paywall') },
          ]
        );
        return;
      }
      await startRecording();
    }
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(drawer)/(tabs)');
    }
  };

  const pulseScale = emberPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1.12],
  });

  const pulseOpacity = emberPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 1],
  });

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />

      {/* Full-bleed Worry Fire Atmospheric Backdrop */}
      <ExpoImage
        source={HOME_IMAGES.worldWorryFire}
        style={[StyleSheet.absoluteFill, { opacity: 0.42 }]}
        contentFit="cover"
      />
      <LinearGradient
        colors={['rgba(7, 14, 32, 0.72)', 'rgba(10, 14, 30, 0.56)', 'rgba(7, 14, 32, 0.94)']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Top Bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <View style={[styles.topBarInner, isWide ? styles.maxWide : styles.maxMobile]}>
          <Pressable
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <LuminousGlass radius={12} style={styles.backBtn} contentStyle={styles.centerFill}>
              <Ionicons name="chevron-back" size={22} color={SANCTUARY_TOKENS.textPrimary} />
            </LuminousGlass>
          </Pressable>

          <View style={styles.topCenter}>
            <Text style={styles.topKicker}>FIRESIDE · LETTING GO</Text>
            <Text style={styles.topTitle}>
              Worry Fire<Text style={styles.emberDot}>.</Text>
            </Text>
          </View>

          <LuminousGlass radius={14} style={styles.sparksMini} contentStyle={styles.sparksMiniContent}>
            <ExpoImage source={HOME_EMOJIS.spark} style={{ width: 18, height: 18 }} contentFit="contain" />
            <Text style={styles.sparksText}>{sparks}</Text>
          </LuminousGlass>
        </View>
        <AuroraHairline style={styles.topRule} />
      </View>

      {/* Main Ritual Workspace */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.centerWrap, isWide ? styles.maxWide : styles.maxMobile]}>
          <View style={styles.ritualColumn}>
            {/* Hero Guidance */}
            <View style={styles.heroBlock}>
              <Text style={[styles.heroHeading, !isWide && styles.heroHeadingMobile]}>
                Set down what feels heavy<Text style={styles.emberDot}>.</Text>
              </Text>
              <Text style={styles.heroSub}>
                Nothing you put into the Worry Fire is stored or recorded. Write it or speak it, then watch it dissolve into calm night air.
              </Text>
            </View>

            {/* Mode Switcher */}
            <LuminousGlass radius={16} style={styles.switcherShell} contentStyle={styles.switcherRow}>
              <Pressable
                onPress={() => setMode('text')}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === 'text' }}
                style={[styles.switchTab, mode === 'text' && styles.switchTabActive]}
              >
                <Ionicons
                  name="create-outline"
                  size={18}
                  color={mode === 'text' ? '#FFFFFF' : SANCTUARY_TOKENS.textMuted}
                />
                <Text style={[styles.switchLabel, mode === 'text' && styles.switchLabelActive]}>
                  Write
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setMode('audio')}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === 'audio' }}
                style={[styles.switchTab, mode === 'audio' && styles.switchTabActive]}
              >
                <Ionicons
                  name="mic-outline"
                  size={18}
                  color={mode === 'audio' ? '#FFFFFF' : SANCTUARY_TOKENS.textMuted}
                />
                <Text style={[styles.switchLabel, mode === 'audio' && styles.switchLabelActive]}>
                  Speak
                </Text>
              </Pressable>
            </LuminousGlass>

            {/* Ritual Surface */}
            {mode === 'text' ? (
              <LuminousGlass
                radius={26}
                showTopLightPass
                strongBorder
                style={styles.ritualCard}
                contentStyle={styles.ritualCardContent}
              >
                <View style={styles.cardTopMeta}>
                  <View style={styles.emberPill}>
                    <Ionicons name="flame" size={14} color="#FDBA74" />
                    <Text style={styles.emberPillText}>PRIVATE · NEVER SAVED</Text>
                  </View>
                  <Text style={styles.freeTag}>Always free</Text>
                </View>

                <View style={styles.textAreaWrap}>
                  <TextInput
                    style={styles.textArea}
                    placeholder="What burden are you ready to let go of tonight?"
                    placeholderTextColor="rgba(166, 202, 226, 0.52)"
                    multiline
                    value={text}
                    onChangeText={setText}
                    textAlignVertical="top"
                  />
                </View>

                <Pressable
                  onPress={handleBurnText}
                  accessibilityRole="button"
                  accessibilityLabel="Throw worry into fire"
                  style={({ pressed }) => [styles.burnBtnWrap, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={['#F97316', '#EA580C', '#B91C1C']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.burnBtn}
                  >
                    <Ionicons name="flame" size={20} color="#FFFFFF" />
                    <Text style={styles.burnBtnText}>Release to the Fire</Text>
                  </LinearGradient>
                </Pressable>
              </LuminousGlass>
            ) : (
              <LuminousGlass
                radius={26}
                showTopLightPass
                strongBorder
                style={styles.ritualCard}
                contentStyle={styles.audioCardContent}
              >
                <View style={styles.emberPill}>
                  <Ionicons name="mic" size={14} color="#FDBA74" />
                  <Text style={styles.emberPillText}>
                    {isPremium
                      ? 'UNLIMITED AUDIO RELEASES'
                      : canBurnAudio
                        ? '1 FREE AUDIO RELEASE TODAY'
                        : 'DAILY AUDIO LIMIT REACHED'}
                  </Text>
                </View>

                <Pressable
                  onPress={handleRecordToggle}
                  accessibilityRole="button"
                  accessibilityLabel={isRecording ? 'Stop recording and burn' : 'Start speaking your worry'}
                  style={({ pressed }) => [styles.orbPressable, pressed && styles.pressed]}
                >
                  <Animated.View
                    style={[
                      styles.orbOuterRing,
                      {
                        transform: [{ scale: isRecording ? pulseScale : 1 }],
                        opacity: isRecording ? pulseOpacity : 0.75,
                      },
                    ]}
                  />
                  <LinearGradient
                    colors={
                      isRecording
                        ? ['#DC2626', '#991B1B']
                        : canBurnAudio
                          ? ['#F97316', '#EA580C', '#7C3AED']
                          : ['#334155', '#1E293B']
                    }
                    start={{ x: 0.15, y: 0.1 }}
                    end={{ x: 0.85, y: 0.9 }}
                    style={styles.recordOrb}
                  >
                    <Ionicons
                      name={isRecording ? 'stop' : canBurnAudio ? 'mic' : 'lock-closed'}
                      size={40}
                      color="#FFFFFF"
                    />
                  </LinearGradient>
                </Pressable>

                <Text style={styles.audioPromptTitle}>
                  {isRecording
                    ? 'Listening... tap to release'
                    : canBurnAudio
                      ? 'Tap to speak it out loud'
                      : 'You’ve used today’s audio burn'}
                </Text>
                <Text style={styles.audioPromptSub}>
                  {isRecording
                    ? 'When you’re finished, tap again to turn it to smoke.'
                    : canBurnAudio
                      ? 'Your voice is never saved or shared—just released.'
                      : 'Switch to Write for unlimited free releases, or explore Soul Plus.'}
                </Text>

                {!isPremium && !canBurnAudio && (
                  <Pressable
                    onPress={() => router.push('/paywall')}
                    style={({ pressed }) => [styles.upgradePill, pressed && styles.pressed]}
                  >
                    <Text style={styles.upgradePillText}>Explore Soul Plus →</Text>
                  </Pressable>
                )}
              </LuminousGlass>
            )}

            {/* Always-Free Crisis Support Link */}
            <Pressable
              onPress={() => router.push('/(drawer)/support')}
              accessibilityRole="button"
              accessibilityLabel="Need a real person? Open Get Help crisis lines."
              style={({ pressed }) => [styles.helpRow, pressed && styles.pressed]}
            >
              <Ionicons name="heart-outline" size={16} color="#5EEAD4" />
              <Text style={styles.helpText}>
                Carrying something too heavy to hold alone?{' '}
                <Text style={styles.helpLink}>Open Get Help (988)</Text>
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Burning / Released Calm Ritual Modal */}
      <Modal
        visible={burnPhase !== 'idle'}
        transparent
        animationType="fade"
        onRequestClose={() => setBurnPhase('idle')}
      >
        <View style={styles.modalBackdrop}>
          <LuminousGlass
            radius={28}
            showTopLightPass
            style={styles.modalCard}
            contentStyle={styles.modalContent}
          >
            {burnPhase === 'burning' ? (
              <>
                <Animated.View
                  style={[
                    styles.burnFlameCircle,
                    { transform: [{ scale: pulseScale }], opacity: pulseOpacity },
                  ]}
                >
                  <Ionicons name="flame" size={44} color="#FDBA74" />
                </Animated.View>
                <Text style={styles.modalTitle}>Turning to smoke...</Text>
                <Text style={styles.modalSub}>
                  Take one slow, steady exhale as it rises into the night air.
                </Text>
              </>
            ) : (
              <>
                <View style={styles.releasedCircle}>
                  <ExpoImage source={HOME_EMOJIS.spark} style={{ width: 34, height: 34 }} contentFit="contain" />
                </View>
                <Text style={styles.modalTitle}>Released.</Text>
                <Text style={styles.modalSub}>
                  {releasedKind === 'audio'
                    ? 'Your spoken burden has been carried away by the embers.'
                    : 'Your written worry has turned to smoke and is gone.'}
                </Text>

                <View style={styles.modalActions}>
                  <Pressable
                    onPress={() => setBurnPhase('idle')}
                    style={({ pressed }) => [styles.modalSecondaryBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.modalSecondaryText}>Release Another</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setBurnPhase('idle');
                      goBack();
                    }}
                    style={({ pressed }) => [styles.modalPrimaryWrap, pressed && styles.pressed]}
                  >
                    <LinearGradient
                      colors={SANCTUARY_TOKENS.ctaGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.modalPrimaryBtn}
                    >
                      <Text style={styles.modalPrimaryText}>Return</Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              </>
            )}
          </LuminousGlass>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
  },
  maxWide: {
    maxWidth: 1232,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 28,
  },
  maxMobile: {
    width: '100%',
    paddingHorizontal: 16,
  },
  topBar: {
    backgroundColor: 'rgba(8, 17, 38, 0.78)',
    zIndex: 20,
  },
  topBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
  },
  topRule: {
    opacity: 0.75,
  },
  backBtn: {
    width: 44,
    height: 44,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenter: {
    alignItems: 'center',
  },
  topKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.8,
    color: '#FDBA74',
  },
  topTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 1,
  },
  emberDot: {
    color: '#F97316',
  },
  sparksMini: {
    height: 40,
  },
  sparksMiniContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  sparksText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.gold,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingTop: 28,
  },
  centerWrap: {
    alignItems: 'center',
  },
  ritualColumn: {
    width: '100%',
    maxWidth: 620,
    alignItems: 'center',
  },
  heroBlock: {
    alignItems: 'center',
    marginBottom: 22,
  },
  heroHeading: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 42,
    lineHeight: 48,
    letterSpacing: -1,
    color: SANCTUARY_TOKENS.textPrimary,
    textAlign: 'center',
  },
  heroHeadingMobile: {
    fontSize: 30,
    lineHeight: 36,
  },
  heroSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 22,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 500,
  },
  switcherShell: {
    width: 240,
    marginBottom: 20,
  },
  switcherRow: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  switchTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  switchTabActive: {
    backgroundColor: 'rgba(249, 115, 22, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(253, 186, 116, 0.55)',
  },
  switchLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textMuted,
  },
  switchLabelActive: {
    color: '#FFFFFF',
  },
  ritualCard: {
    width: '100%',
  },
  ritualCardContent: {
    padding: 22,
  },
  cardTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  emberPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(249, 115, 22, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(253, 186, 116, 0.42)',
  },
  emberPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.2,
    color: '#FDBA74',
  },
  freeTag: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 12,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  textAreaWrap: {
    minHeight: 190,
    borderRadius: 16,
    backgroundColor: 'rgba(6, 13, 30, 0.74)',
    borderWidth: 1,
    borderColor: 'rgba(253, 186, 116, 0.24)',
    padding: 16,
  },
  textArea: {
    flex: 1,
    minHeight: 158,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 16,
    lineHeight: 24,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  burnBtnWrap: {
    marginTop: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(254, 215, 170, 0.65)',
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0px 0px 24px 0px rgba(249, 115, 22, 0.45)',
      } as any,
    }),
  },
  burnBtn: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  burnBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: '#FFFFFF',
  },
  audioCardContent: {
    padding: 28,
    alignItems: 'center',
  },
  orbPressable: {
    marginVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbOuterRing: {
    position: 'absolute',
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: 'rgba(249, 115, 22, 0.24)',
    borderWidth: 1.5,
    borderColor: 'rgba(253, 186, 116, 0.5)',
  },
  recordOrb: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.85)',
  },
  audioPromptTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    color: SANCTUARY_TOKENS.textPrimary,
    textAlign: 'center',
  },
  audioPromptSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 20,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 340,
  },
  upgradePill: {
    marginTop: 18,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: SANCTUARY_TOKENS.cyan,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
  },
  upgradePillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.cyan,
  },
  helpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 22,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  helpText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
  },
  helpLink: {
    color: '#5EEAD4',
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 8, 22, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
  },
  modalContent: {
    padding: 28,
    alignItems: 'center',
  },
  burnFlameCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'rgba(249, 115, 22, 0.22)',
    borderWidth: 1.5,
    borderColor: 'rgba(253, 186, 116, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  releasedCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(242, 208, 130, 0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(242, 208, 130, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 28,
    color: SANCTUARY_TOKENS.textPrimary,
    textAlign: 'center',
  },
  modalSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 22,
  },
  modalSecondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.35)',
    backgroundColor: 'rgba(16, 35, 70, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSecondaryText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  modalPrimaryWrap: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
  },
  modalPrimaryBtn: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
