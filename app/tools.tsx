import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Animated,
  Easing,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Image as ExpoImage } from 'expo-image';

import { useSubscription } from '@/context/SubscriptionContext';
import { HOME_IMAGES } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

type ToolTab = 'breathe' | 'burn' | 'tap' | 'scan';

type BreathPhase = {
  key: 'inhale' | 'hold' | 'exhale';
  label: string;
  cue: string;
  seconds: number;
  targetScale: number;
};

const BREATH_PHASES: BreathPhase[] = [
  {
    key: 'inhale',
    label: 'Inhale',
    cue: 'Breathe in gently through your nose',
    seconds: 4,
    targetScale: 1.14,
  },
  {
    key: 'hold',
    label: 'Hold',
    cue: 'Rest quietly with your breath full',
    seconds: 4,
    targetScale: 1.14,
  },
  {
    key: 'exhale',
    label: 'Exhale',
    cue: 'Let your shoulders drop as you breathe out',
    seconds: 6,
    targetScale: 0.78,
  },
];

const TARGET_CYCLES = 4;

const EFT_STEPS = [
  {
    point: 'Side of Hand (Karate Chop)',
    cue: 'Tap softly along the outer edge of your palm while taking one slow breath.',
    affirmation: '“Even though I feel heavy right now, I am safe in this moment.”',
  },
  {
    point: 'Inner Eyebrow',
    cue: 'Use two fingertips to tap lightly where your eyebrow begins near the bridge of your nose.',
    affirmation: '“I notice this tension, and I give myself permission to soften.”',
  },
  {
    point: 'Side of Eye',
    cue: 'Tap gently on the bone at the outer corner of your eye, keeping your jaw unclenched.',
    affirmation: '“I do not have to carry everything all at once.”',
  },
  {
    point: 'Collarbone',
    cue: 'Rest your fingertips just below your collarbone and tap steadily for five breaths.',
    affirmation: '“My breath is steady. I am anchored here and now.”',
  },
  {
    point: 'Crown of Head',
    cue: 'Tap softly at the top of your head, then let your hands rest comfortably in your lap.',
    affirmation: '“I invite calm and clarity into the rest of my day.”',
  },
];

const BODY_SCAN_STEPS = [
  {
    zone: 'Feet & Grounding',
    cue: 'Notice the weight of your feet against the floor or bed. Wiggle your toes once, then let them go completely still.',
    focus: 'Feel supported beneath you',
  },
  {
    zone: 'Legs & Hips',
    cue: 'Soften your calves, knees, and thighs. Let any braced energy melt downward with your exhale.',
    focus: 'Release stored effort',
  },
  {
    zone: 'Belly & Chest',
    cue: 'Place one hand lightly over your heart or stomach. Feel the quiet rise and fall without trying to force it.',
    focus: 'Unclench your breath',
  },
  {
    zone: 'Shoulders, Neck & Jaw',
    cue: 'Drop your shoulders an inch away from your ears. Separate your back teeth and let your tongue rest softly.',
    focus: 'Melt everyday tension',
  },
  {
    zone: 'Forehead & Whole Body',
    cue: 'Smooth the space between your eyebrows. Sense your whole body breathing together as one calm space.',
    focus: 'Rest in quiet presence',
  },
];

const TOOL_TABS: {
  id: ToolTab;
  shortLabel: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
  gradient: [string, string];
  note: string;
  requiresPlus: boolean;
}[] = [
  {
    id: 'breathe',
    shortLabel: 'Breathe',
    title: 'Internal Peace',
    subtitle: 'Rhythmic 4-4-6 breathing to gently settle your nervous system.',
    icon: 'leaf-outline',
    accent: SANCTUARY_TOKENS.cyan,
    gradient: ['#0B8DB5', '#2B6EF5'],
    note: 'Inhale for 4s · Hold for 4s · Exhale for 6s. Longer exhales signal calm to your body.',
    requiresPlus: false,
  },
  {
    id: 'burn',
    shortLabel: 'Worry Fire',
    title: 'Worry Fire',
    subtitle: 'Write down what weighs on you and watch it transform into rising embers.',
    icon: 'flame-outline',
    accent: '#FB923C',
    gradient: ['#EA580C', '#DC2626'],
    note: 'Always free in SoulKindred. Nothing written in the fire is saved unless you choose.',
    requiresPlus: false,
  },
  {
    id: 'tap',
    shortLabel: 'Anchor Tap',
    title: 'Anchor Point',
    subtitle: 'Guided 5-point EFT tapping to soften emotional overwhelm.',
    icon: 'hand-left-outline',
    accent: '#F472B6',
    gradient: ['#DB2777', '#7C3AED'],
    note: 'Gentle rhythmic tapping paired with grounding phrases helps quiet racing thoughts.',
    requiresPlus: true,
  },
  {
    id: 'scan',
    shortLabel: 'Body Scan',
    title: 'Body Connection',
    subtitle: 'Move slowly from toes to crown to return to steady presence.',
    icon: 'body-outline',
    accent: '#A78BFA',
    gradient: ['#7C3AED', '#2563EB'],
    note: 'A 5-zone somatic check-in designed for quiet moments or winding down before sleep.',
    requiresPlus: true,
  },
];

function normalizeTab(raw?: string): ToolTab {
  if (raw === 'breathe' || raw === 'burn' || raw === 'tap' || raw === 'scan') {
    return raw;
  }
  return 'breathe';
}

export default function ToolsScreen() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const { isPremium } = useSubscription();

  const [activeTab, setActiveTab] = useState<ToolTab>(normalizeTab(tab));

  // Sync if navigated to with a different query param
  useEffect(() => {
    if (tab) {
      setActiveTab(normalizeTab(tab));
    }
  }, [tab]);

  // Breathing session state
  const [isBreathing, setIsBreathing] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(BREATH_PHASES[0].seconds);
  const [completedCycles, setCompletedCycles] = useState(0);
  const [breathFinished, setBreathFinished] = useState(false);

  const orbScale = useRef(new Animated.Value(0.84)).current;
  const ringOpacity = useRef(new Animated.Value(0.38)).current;

  // Guided step state for EFT tapping & Body Scan
  const [tapStep, setTapStep] = useState(0);
  const [tapDone, setTapDone] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [scanDone, setScanDone] = useState(false);

  const currentTool = TOOL_TABS.find((t) => t.id === activeTab) ?? TOOL_TABS[0];
  const isLocked = currentTool.requiresPlus && !isPremium;
  const currentPhase = BREATH_PHASES[phaseIndex];

  // Stop breathing timer if switching away from breathe tab
  useEffect(() => {
    if (activeTab !== 'breathe' && isBreathing) {
      setIsBreathing(false);
    }
  }, [activeTab, isBreathing]);

  // Animate orb whenever phase or running state changes
  useEffect(() => {
    if (!isBreathing) {
      Animated.parallel([
        Animated.timing(orbScale, {
          toValue: 0.86,
          duration: 500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0.35,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
      return;
    }

    const phase = BREATH_PHASES[phaseIndex];
    Animated.parallel([
      Animated.timing(orbScale, {
        toValue: phase.targetScale,
        duration: phase.seconds * 1000,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
      Animated.timing(ringOpacity, {
        toValue: phase.key === 'exhale' ? 0.32 : 0.78,
        duration: phase.seconds * 1000,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    ]).start();
  }, [isBreathing, phaseIndex, orbScale, ringOpacity]);

  // Countdown tick for 4-4-6 breathing
  useEffect(() => {
    if (!isBreathing) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        const nextPhaseIdx = (phaseIndex + 1) % BREATH_PHASES.length;
        if (nextPhaseIdx === 0) {
          const nextCycles = completedCycles + 1;
          setCompletedCycles(nextCycles);
          if (nextCycles >= TARGET_CYCLES) {
            setIsBreathing(false);
            setBreathFinished(true);
            setPhaseIndex(0);
            return BREATH_PHASES[0].seconds;
          }
        }
        setPhaseIndex(nextPhaseIdx);
        return BREATH_PHASES[nextPhaseIdx].seconds;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isBreathing, phaseIndex, completedCycles]);

  const handleToggleBreathing = () => {
    if (breathFinished) {
      setBreathFinished(false);
      setCompletedCycles(0);
      setPhaseIndex(0);
      setSecondsLeft(BREATH_PHASES[0].seconds);
      setIsBreathing(true);
      return;
    }
    setIsBreathing((prev) => !prev);
  };

  const handleResetBreathing = () => {
    setIsBreathing(false);
    setBreathFinished(false);
    setCompletedCycles(0);
    setPhaseIndex(0);
    setSecondsLeft(BREATH_PHASES[0].seconds);
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(drawer)/(tabs)');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="SOUL TOOLBOX"
        title="Grounding practices"
        accentColor={currentTool.accent}
        onBack={handleBack}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 36 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          {/* Segmented Practice Switcher */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabRow}
          >
            {TOOL_TABS.map((item) => {
              const selected = item.id === activeTab;
              const tabLocked = item.requiresPlus && !isPremium;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setActiveTab(item.id)}
                  style={({ pressed }) => [
                    styles.tabPill,
                    selected && [
                      styles.tabPillActive,
                      { borderColor: item.accent },
                    ],
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={16}
                    color={selected ? item.accent : SANCTUARY_TOKENS.textMuted}
                  />
                  <Text
                    style={[
                      styles.tabPillText,
                      selected && styles.tabPillTextActive,
                    ]}
                  >
                    {item.shortLabel}
                  </Text>
                  {tabLocked && (
                    <Ionicons name="sparkles" size={12} color={SANCTUARY_TOKENS.gold} />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Practice Content */}
          {activeTab === 'breathe' && (
            <LuminousGlass radius={28} showTopLightPass contentStyle={styles.stageCard}>
              <View style={styles.stageHeader}>
                <Text style={[styles.stageKicker, { color: SANCTUARY_TOKENS.cyan }]}>
                  4-4-6 RHYTHMIC BREATHING · ALWAYS FREE
                </Text>
                <Text style={styles.stageTitle}>
                  Internal Peace<Text style={{ color: SANCTUARY_TOKENS.cyan }}>.</Text>
                </Text>
                <Text style={styles.stageSub}>{currentTool.subtitle}</Text>
              </View>

              {/* Animated Breathing Orb */}
              <View style={styles.orbArena}>
                <Animated.View
                  style={[
                    styles.orbHaloOuter,
                    {
                      opacity: ringOpacity,
                      transform: [{ scale: orbScale }],
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.orbCoreWrap,
                    {
                      transform: [{ scale: orbScale }],
                    },
                  ]}
                >
                  <LinearGradient
                    colors={['#38D7FF', '#2B6EF5', '#7C3AED']}
                    start={{ x: 0.15, y: 0.1 }}
                    end={{ x: 0.85, y: 0.9 }}
                    style={styles.orbCore}
                  >
                    {breathFinished ? (
                      <>
                        <Ionicons name="sparkles" size={28} color="#FFFFFF" />
                        <Text style={styles.orbPhaseLabel}>Grounded</Text>
                      </>
                    ) : isBreathing ? (
                      <>
                        <Text style={styles.orbCount}>{secondsLeft}</Text>
                        <Text style={styles.orbPhaseLabel}>{currentPhase.label}</Text>
                      </>
                    ) : (
                      <>
                        <Ionicons name="leaf-outline" size={32} color="#FFFFFF" />
                        <Text style={styles.orbPhaseLabel}>Ready</Text>
                      </>
                    )}
                  </LinearGradient>
                </Animated.View>
              </View>

              {/* Live Cue */}
              <Text style={styles.breathCue}>
                {breathFinished
                  ? 'You completed 4 calm cycles. Notice how your shoulders feel now.'
                  : isBreathing
                    ? currentPhase.cue
                    : 'Find a comfortable seat. Press Begin when you are ready.'}
              </Text>

              {/* Phase Chips */}
              <View style={styles.phaseRow}>
                {BREATH_PHASES.map((p, idx) => {
                  const isCurrent = isBreathing && idx === phaseIndex;
                  return (
                    <View
                      key={p.key}
                      style={[
                        styles.phaseChip,
                        isCurrent && styles.phaseChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.phaseChipText,
                          isCurrent && styles.phaseChipTextActive,
                        ]}
                      >
                        {p.label} {p.seconds}s
                      </Text>
                    </View>
                  );
                })}
              </View>

              {/* Cycle Counter */}
              <Text style={styles.cycleMeta}>
                Cycle {Math.min(completedCycles + (isBreathing ? 1 : 0), TARGET_CYCLES)} of{' '}
                {TARGET_CYCLES}
              </Text>

              {/* Primary Controls */}
              <View style={styles.controlRow}>
                <Pressable
                  onPress={handleToggleBreathing}
                  style={({ pressed }) => [styles.primaryBtnWrap, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={SANCTUARY_TOKENS.ctaGradient}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.primaryBtnGrad}
                  >
                    <Ionicons
                      name={isBreathing ? 'pause' : 'play'}
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.primaryBtnText}>
                      {breathFinished
                        ? 'Breathe Another Round'
                        : isBreathing
                          ? 'Pause Session'
                          : completedCycles > 0
                            ? 'Resume Breathing'
                            : 'Begin Breathing'}
                    </Text>
                  </LinearGradient>
                </Pressable>

                {(isBreathing || completedCycles > 0 || breathFinished) && (
                  <Pressable
                    onPress={handleResetBreathing}
                    accessibilityRole="button"
                    accessibilityLabel="Reset breathing session"
                    style={({ pressed }) => [styles.secondaryIconBtn, pressed && styles.pressed]}
                  >
                    <Ionicons name="refresh" size={20} color={SANCTUARY_TOKENS.cyanSoft} />
                  </Pressable>
                )}
              </View>
            </LuminousGlass>
          )}

          {activeTab === 'burn' && (
            <LuminousGlass radius={28} showTopLightPass contentStyle={styles.stageCard}>
              <View style={styles.fireArtCard}>
                <ExpoImage
                  source={HOME_IMAGES.worldWorryFire}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
                <LinearGradient
                  colors={['rgba(7, 14, 32, 0.15)', 'rgba(7, 14, 32, 0.88)']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.fireArtBadge}>
                  <Ionicons name="flame" size={14} color="#FB923C" />
                  <Text style={styles.fireArtBadgeText}>ALWAYS FREE RITUAL</Text>
                </View>
                <View>
                  <Text style={styles.fireArtTitle}>
                    Worry Fire<Text style={{ color: '#FB923C' }}>.</Text>
                  </Text>
                  <Text style={styles.fireArtSub}>
                    Pour out heavy thoughts, tap burn, and watch them dissolve into soft rising embers.
                  </Text>
                </View>
              </View>

              <View style={styles.noteBox}>
                <Ionicons name="shield-checkmark-outline" size={18} color={SANCTUARY_TOKENS.cyan} />
                <Text style={styles.noteText}>{currentTool.note}</Text>
              </View>

              <Pressable
                onPress={() => router.push('/burn')}
                style={({ pressed }) => [styles.primaryBtnWrap, pressed && styles.pressed]}
              >
                <LinearGradient
                  colors={['#EA580C', '#D97706', '#7C3AED']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.primaryBtnGrad}
                >
                  <Ionicons name="flame" size={18} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Enter the Worry Fire</Text>
                </LinearGradient>
              </Pressable>
            </LuminousGlass>
          )}

          {activeTab === 'tap' && (
            <LuminousGlass radius={28} showTopLightPass contentStyle={styles.stageCard}>
              <View style={styles.stageHeader}>
                <Text style={[styles.stageKicker, { color: '#F472B6' }]}>
                  EFT TAPPING · 5 ANCHOR POINTS
                </Text>
                <Text style={styles.stageTitle}>
                  Anchor Point<Text style={{ color: '#F472B6' }}>.</Text>
                </Text>
                <Text style={styles.stageSub}>{currentTool.subtitle}</Text>
              </View>

              <View style={styles.stepCard}>
                <View style={styles.stepTopRow}>
                  <Text style={styles.stepCount}>
                    STEP {tapStep + 1} OF {EFT_STEPS.length}
                  </Text>
                  {isLocked && (
                    <View style={styles.plusTag}>
                      <Ionicons name="sparkles" size={11} color={SANCTUARY_TOKENS.gold} />
                      <Text style={styles.plusTagText}>PREVIEW</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.stepHeading}>{EFT_STEPS[tapStep].point}</Text>
                <Text style={styles.stepBody}>{EFT_STEPS[tapStep].cue}</Text>
                <View style={styles.affirmBox}>
                  <Text style={styles.affirmText}>{EFT_STEPS[tapStep].affirmation}</Text>
                </View>
              </View>

              {isLocked ? (
                <View style={styles.unlockBlock}>
                  <Text style={styles.unlockHint}>
                    Guided 5-point EFT tapping is part of Soul Plus. Rhythmic breathing and Worry Fire are always free.
                  </Text>
                  <Pressable
                    onPress={() => router.push('/paywall')}
                    style={({ pressed }) => [styles.primaryBtnWrap, pressed && styles.pressed]}
                  >
                    <LinearGradient
                      colors={SANCTUARY_TOKENS.ctaGradient}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.primaryBtnGrad}
                    >
                      <Ionicons name="sparkles" size={17} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>Explore Soul Plus</Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              ) : tapDone ? (
                <View style={styles.unlockBlock}>
                  <Text style={styles.breathCue}>
                    Beautifully done. Take one slow breath and notice the space you created.
                  </Text>
                  <Pressable
                    onPress={() => {
                      setTapStep(0);
                      setTapDone(false);
                    }}
                    style={({ pressed }) => [styles.primaryBtnWrap, pressed && styles.pressed]}
                  >
                    <LinearGradient
                      colors={SANCTUARY_TOKENS.ctaGradient}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.primaryBtnGrad}
                    >
                      <Text style={styles.primaryBtnText}>Start Tapping Again</Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.controlRow}>
                  <Pressable
                    onPress={() => setTapStep((s) => Math.max(0, s - 1))}
                    disabled={tapStep === 0}
                    style={({ pressed }) => [
                      styles.secondaryBtn,
                      tapStep === 0 && { opacity: 0.4 },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.secondaryBtnText}>Previous</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      if (tapStep + 1 >= EFT_STEPS.length) {
                        setTapDone(true);
                      } else {
                        setTapStep((s) => s + 1);
                      }
                    }}
                    style={({ pressed }) => [styles.primaryBtnWrap, pressed && styles.pressed]}
                  >
                    <LinearGradient
                      colors={['#DB2777', '#7C3AED']}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.primaryBtnGrad}
                    >
                      <Text style={styles.primaryBtnText}>
                        {tapStep + 1 >= EFT_STEPS.length ? 'Finish Practice' : 'Next Point'}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              )}
            </LuminousGlass>
          )}

          {activeTab === 'scan' && (
            <LuminousGlass radius={28} showTopLightPass contentStyle={styles.stageCard}>
              <View style={styles.stageHeader}>
                <Text style={[styles.stageKicker, { color: '#A78BFA' }]}>
                  SOMATIC GROUNDING · 5 ZONES
                </Text>
                <Text style={styles.stageTitle}>
                  Body Connection<Text style={{ color: '#A78BFA' }}>.</Text>
                </Text>
                <Text style={styles.stageSub}>{currentTool.subtitle}</Text>
              </View>

              <View style={styles.stepCard}>
                <View style={styles.stepTopRow}>
                  <Text style={styles.stepCount}>
                    ZONE {scanStep + 1} OF {BODY_SCAN_STEPS.length}
                  </Text>
                  {isLocked && (
                    <View style={styles.plusTag}>
                      <Ionicons name="sparkles" size={11} color={SANCTUARY_TOKENS.gold} />
                      <Text style={styles.plusTagText}>PREVIEW</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.stepHeading}>{BODY_SCAN_STEPS[scanStep].zone}</Text>
                <Text style={styles.stepBody}>{BODY_SCAN_STEPS[scanStep].cue}</Text>
                <View style={styles.focusPill}>
                  <Ionicons name="sparkles-outline" size={14} color="#C4B5FD" />
                  <Text style={styles.focusPillText}>{BODY_SCAN_STEPS[scanStep].focus}</Text>
                </View>
              </View>

              {isLocked ? (
                <View style={styles.unlockBlock}>
                  <Text style={styles.unlockHint}>
                    Full 5-zone somatic body scans are included with Soul Plus. Breathing and Worry Fire remain free anytime.
                  </Text>
                  <Pressable
                    onPress={() => router.push('/paywall')}
                    style={({ pressed }) => [styles.primaryBtnWrap, pressed && styles.pressed]}
                  >
                    <LinearGradient
                      colors={SANCTUARY_TOKENS.ctaGradient}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.primaryBtnGrad}
                    >
                      <Ionicons name="sparkles" size={17} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>Explore Soul Plus</Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              ) : scanDone ? (
                <View style={styles.unlockBlock}>
                  <Text style={styles.breathCue}>
                    Your scan is complete. Carry this gentle awareness with you.
                  </Text>
                  <Pressable
                    onPress={() => {
                      setScanStep(0);
                      setScanDone(false);
                    }}
                    style={({ pressed }) => [styles.primaryBtnWrap, pressed && styles.pressed]}
                  >
                    <LinearGradient
                      colors={SANCTUARY_TOKENS.ctaGradient}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.primaryBtnGrad}
                    >
                      <Text style={styles.primaryBtnText}>Begin Scan Again</Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.controlRow}>
                  <Pressable
                    onPress={() => setScanStep((s) => Math.max(0, s - 1))}
                    disabled={scanStep === 0}
                    style={({ pressed }) => [
                      styles.secondaryBtn,
                      scanStep === 0 && { opacity: 0.4 },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.secondaryBtnText}>Previous</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      if (scanStep + 1 >= BODY_SCAN_STEPS.length) {
                        setScanDone(true);
                      } else {
                        setScanStep((s) => s + 1);
                      }
                    }}
                    style={({ pressed }) => [styles.primaryBtnWrap, pressed && styles.pressed]}
                  >
                    <LinearGradient
                      colors={['#7C3AED', '#2563EB']}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.primaryBtnGrad}
                    >
                      <Text style={styles.primaryBtnText}>
                        {scanStep + 1 >= BODY_SCAN_STEPS.length ? 'Complete Scan' : 'Next Zone'}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              )}
            </LuminousGlass>
          )}

          {/* Always-Free Crisis Support Link */}
          <Pressable
            onPress={() => router.push('/(drawer)/support')}
            accessibilityRole="button"
            accessibilityLabel="Open Get Help and crisis resources"
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <LuminousGlass radius={20} contentStyle={styles.supportRow}>
              <View style={styles.supportIcon}>
                <Ionicons name="heart-outline" size={18} color={SANCTUARY_TOKENS.cyan} />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.supportTitle}>Need a real person right now?</Text>
                <Text style={styles.supportSub}>
                  Open Get Help for 988 Suicide & Crisis Lifeline and free 24/7 support.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={SANCTUARY_TOKENS.cyanSoft} />
            </LuminousGlass>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 14,
  },
  container: {
    alignSelf: 'center',
    width: '100%',
    gap: 18,
  },
  maxWide: {
    maxWidth: 780,
    paddingHorizontal: 28,
  },
  maxMobile: {
    paddingHorizontal: 16,
  },
  tabRow: {
    gap: 10,
    paddingVertical: 2,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(11, 24, 52, 0.78)',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.24)',
  },
  tabPillActive: {
    backgroundColor: 'rgba(20, 44, 88, 0.92)',
  },
  tabPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
  },
  tabPillTextActive: {
    color: SANCTUARY_TOKENS.textPrimary,
  },
  stageCard: {
    padding: 24,
    gap: 20,
  },
  stageHeader: {
    alignItems: 'center',
    gap: 6,
  },
  stageKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.7,
    textAlign: 'center',
  },
  stageTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 30,
    color: SANCTUARY_TOKENS.textPrimary,
    textAlign: 'center',
  },
  stageSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
    maxWidth: 480,
  },
  orbArena: {
    height: 228,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbHaloOuter: {
    position: 'absolute',
    width: 206,
    height: 206,
    borderRadius: 103,
    backgroundColor: 'rgba(56, 215, 255, 0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(103, 243, 255, 0.5)',
  },
  orbCoreWrap: {
    width: 152,
    height: 152,
    borderRadius: 76,
    ...Platform.select({
      web: {
        boxShadow: '0px 0px 44px 0px rgba(56, 215, 255, 0.5)',
      } as any,
      ios: {
        shadowColor: '#38D7FF',
        shadowOpacity: 0.55,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 0 },
      },
    }),
  },
  orbCore: {
    flex: 1,
    borderRadius: 76,
    borderWidth: 2,
    borderColor: 'rgba(186, 246, 255, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  orbCount: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 44,
    color: '#FFFFFF',
    lineHeight: 48,
  },
  orbPhaseLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: '#F2FAFF',
  },
  breathCue: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 18,
    lineHeight: 26,
    color: SANCTUARY_TOKENS.textQuote,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  phaseRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  phaseChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.22)',
  },
  phaseChipActive: {
    backgroundColor: 'rgba(92, 235, 255, 0.2)',
    borderColor: SANCTUARY_TOKENS.cyanBright,
  },
  phaseChipText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
  },
  phaseChipTextActive: {
    color: '#FFFFFF',
  },
  cycleMeta: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.8,
    color: SANCTUARY_TOKENS.cyanSoft,
    textAlign: 'center',
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  primaryBtnWrap: {
    flex: 1,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
  },
  primaryBtnGrad: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  primaryBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: '#FFFFFF',
  },
  secondaryIconBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(13, 27, 56, 0.82)',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtn: {
    height: 54,
    paddingHorizontal: 20,
    borderRadius: 28,
    backgroundColor: 'rgba(13, 27, 56, 0.82)',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  fireArtCard: {
    height: 220,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(251, 146, 60, 0.45)',
    padding: 18,
    justifyContent: 'space-between',
  },
  fireArtBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(251, 146, 60, 0.55)',
  },
  fireArtBadgeText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1.2,
    color: '#FDBA74',
  },
  fireArtTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 28,
    color: '#FFFFFF',
  },
  fireArtSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: 'rgba(241, 245, 249, 0.88)',
    marginTop: 4,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(8, 17, 38, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.22)',
  },
  noteText: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
  },
  stepCard: {
    padding: 20,
    borderRadius: 20,
    backgroundColor: 'rgba(8, 17, 38, 0.74)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
    gap: 10,
  },
  stepTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepCount: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.5,
    color: SANCTUARY_TOKENS.cyan,
  },
  plusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(242, 208, 130, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(242, 208, 130, 0.5)',
  },
  plusTagText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1,
    color: SANCTUARY_TOKENS.gold,
  },
  stepHeading: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  stepBody: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 22,
    color: SANCTUARY_TOKENS.textMuted,
  },
  affirmBox: {
    marginTop: 4,
    padding: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(244, 114, 182, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(244, 114, 182, 0.32)',
  },
  affirmText: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 16,
    lineHeight: 24,
    color: '#FCE7F3',
  },
  focusPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.4)',
  },
  focusPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 12,
    color: '#DDD6FE',
  },
  unlockBlock: {
    gap: 14,
  },
  unlockHint: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
  },
  supportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  supportIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  supportSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    lineHeight: 17,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.985 }],
  },
});
