import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import {
  AURORA_EMOTIONS,
  DEFAULT_MOOD_INDEX,
  shouldAnimateMoodChange,
  sliderNeighborIndex,
  stepMoodIndex,
  type AuroraEmotion,
} from "@/lib/auroraMood";
import { SANCTUARY_FONTS } from "@/components/home/LuminousSurface";
import { MoodOrb } from "./MoodOrb";

type MoodCheckInSliderProps = {
  selected: AuroraEmotion | null;
  confirmed: AuroraEmotion | null;
  disabled?: boolean;
  light?: boolean;
  onChoose: (mood: AuroraEmotion) => void;
};

const OFFSETS = [-3, -2, -1, 0, 1, 2, 3] as const;

function capsuleMetrics(offset: number) {
  if (offset === 0) return { width: 132, height: 202, orb: 92, opacity: 1, shift: 0 };
  if (Math.abs(offset) === 1) return { width: 96, height: 148, orb: 56, opacity: 1, shift: 122 };
  if (Math.abs(offset) === 2) return { width: 60, height: 104, orb: 42, opacity: 0.7, shift: 200 };
  return { width: 60, height: 104, orb: 42, opacity: 0.55, shift: 285 };
}

export function MoodCheckInSlider({
  selected,
  confirmed,
  disabled,
  light,
  onChoose,
}: MoodCheckInSliderProps) {
  const selectedIndex = selected ? AURORA_EMOTIONS.indexOf(selected) : DEFAULT_MOOD_INDEX;
  const [center, setCenter] = useState(selectedIndex >= 0 ? selectedIndex : DEFAULT_MOOD_INDEX);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [trackWidth, setTrackWidth] = useState(358);
  const dragX = useRef(0);
  const chooseRef = useRef<(index: number) => void>(() => undefined);
  const centerRef = useRef(center);
  centerRef.current = center;

  useEffect(() => {
    if (selectedIndex >= 0) setCenter(selectedIndex);
  }, [selectedIndex]);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  const chooseIndex = (index: number) => {
    if (disabled) return;
    const next = ((index % AURORA_EMOTIONS.length) + AURORA_EMOTIONS.length) % AURORA_EMOTIONS.length;
    setCenter(next);
    onChoose(AURORA_EMOTIONS[next]);
  };
  chooseRef.current = chooseIndex;

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderMove: (_, gesture) => {
          dragX.current = gesture.dx;
        },
        onPanResponderRelease: (_, gesture) => {
          const dx = gesture.dx || dragX.current;
          dragX.current = 0;
          if (Math.abs(dx) < 36) return;
          chooseRef.current(stepMoodIndex(centerRef.current, dx < 0 ? 1 : -1));
        },
      }),
    [],
  );

  const animate = shouldAnimateMoodChange(reduceMotion);
  const palette = light
    ? {
        title: "#0F2A44",
        nearLabel: "#3D4A5C",
        activeLabel: "#0F2A44",
        cue: "#3D4A5C",
        chevBg: "#FFFFFF",
        chevBorder: "#0878A8",
        chev: "#0878A8",
        dot: "#6B7689",
        sideFill: ["#FFFFFF", "#FFFFFF"] as const,
        activeFill: ["#FFFFFF", "#F1F5FF"] as const,
      }
    : {
        title: "#F6FBFF",
        nearLabel: "#D6E6F5",
        activeLabel: "#F6FBFF",
        cue: "#A6CAE2",
        chevBg: "rgba(16,35,70,0.84)",
        chevBorder: "rgba(92,235,255,0.42)",
        chev: "#9DF6FF",
        dot: "#5E7396",
        sideFill: ["#101F42", "#0B1733"] as const,
        activeFill: ["#172A55", "#0E1B3C"] as const,
      };

  return (
    <View style={styles.wrap} accessibilityRole="adjustable" accessibilityLabel="Mood check-in">
      <Text accessibilityRole="header" style={[styles.title, { color: palette.title }]}>
        How are you feeling today?
      </Text>
      <View
        style={styles.track}
        onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
        {...pan.panHandlers}
      >
        {OFFSETS.map((offset) => {
          const index = sliderNeighborIndex(center, offset);
          const mood = AURORA_EMOTIONS[index];
          const metrics = capsuleMetrics(offset);
          const active = offset === 0;
          const left = trackWidth / 2 + Math.sign(offset) * metrics.shift - metrics.width / 2;
          return (
            <Pressable
              key={`${mood}-${offset}`}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ selected: active, checked: confirmed === mood, disabled }}
              accessibilityLabel={mood}
              onPress={() => chooseIndex(index)}
              style={[
                styles.capsule,
                {
                  width: metrics.width,
                  height: metrics.height,
                  left,
                  marginTop: -metrics.height / 2,
                  opacity: metrics.opacity,
                  zIndex: active ? 2 : 1,
                },
                !animate && styles.instant,
              ]}
            >
              <LinearGradient
                colors={active ? (light ? ["#0891B2", "#2563EB", "#6D28D9"] : ["#5CEBFF", "#38BDF8", "#8B5CF6"]) : (light ? ["#2396E0", "#8B5CF6"] : ["#38BDF8", "#8B5CF6"])}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.capsuleBorder, active && styles.activeGlow]}
              >
                <LinearGradient colors={active ? palette.activeFill : palette.sideFill} style={styles.capsuleInner}>
                  {active && confirmed === mood ? (
                    <View style={styles.check} accessibilityLabel={`${mood} saved`}>
                      <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                    </View>
                  ) : null}
                  <MoodOrb mood={mood} size={metrics.orb} />
                  {Math.abs(offset) <= 1 ? (
                    <Text style={[active ? styles.activeLabel : styles.nearLabel, { color: active ? palette.activeLabel : palette.nearLabel }]}>
                      {mood}
                    </Text>
                  ) : null}
                </LinearGradient>
              </LinearGradient>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.pager}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous mood"
          disabled={disabled}
          onPress={() => chooseIndex(stepMoodIndex(center, -1))}
          style={[styles.chev, { backgroundColor: palette.chevBg, borderColor: palette.chevBorder }]}
        >
          <Ionicons name="chevron-back" size={20} color={palette.chev} />
        </Pressable>
        <View style={styles.dots}>
          {AURORA_EMOTIONS.map((mood, index) => (
            <Pressable
              key={mood}
              accessibilityRole="button"
              accessibilityLabel={`Show ${mood}`}
              disabled={disabled}
              onPress={() => chooseIndex(index)}
              hitSlop={8}
              style={styles.dotHit}
            >
              {index === center ? (
                <LinearGradient colors={light ? ["#0878A8", "#6D28D9"] : ["#5CEBFF", "#8B5CF6"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.dotOn} />
              ) : (
                <View style={[styles.dot, { backgroundColor: palette.dot }]} />
              )}
            </Pressable>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next mood"
          disabled={disabled}
          onPress={() => chooseIndex(stepMoodIndex(center, 1))}
          style={[styles.chev, { backgroundColor: palette.chevBg, borderColor: palette.chevBorder }]}
        >
          <Ionicons name="chevron-forward" size={20} color={palette.chev} />
        </Pressable>
      </View>
      <Text style={[styles.cue, { color: palette.cue }]}>Swipe, or tap a side mood to choose it</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", marginTop: 4 },
  title: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontWeight: "700",
    fontSize: 22,
    lineHeight: 28,
    textAlign: "center",
  },
  track: { width: "100%", height: 214, marginTop: 12, overflow: "hidden" },
  capsule: { position: "absolute", top: "50%" },
  instant: {},
  capsuleBorder: { flex: 1, borderRadius: 999, padding: 2 },
  activeGlow: {
    shadowColor: "#5CEBFF",
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  capsuleInner: {
    flex: 1,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  check: {
    position: "absolute",
    top: 12,
    right: 14,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2563EB",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.85)",
  },
  nearLabel: { fontFamily: SANCTUARY_FONTS.sans, fontWeight: "800", fontSize: 14, marginTop: 2 },
  activeLabel: { fontFamily: SANCTUARY_FONTS.sans, fontWeight: "800", fontSize: 20, marginTop: 6 },
  pager: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 14 },
  chev: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  dots: { flexDirection: "row", alignItems: "center" },
  dotHit: { minWidth: 28, minHeight: 44, alignItems: "center", justifyContent: "center" },
  dot: { width: 7, height: 7, borderRadius: 999 },
  dotOn: { width: 22, height: 7, borderRadius: 999 },
  cue: { marginTop: 2, fontSize: 13, fontWeight: "600", fontFamily: SANCTUARY_FONTS.sans },
});
