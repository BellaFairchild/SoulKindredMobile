import { useEffect } from "react";
import { Image, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { cabinImage } from "./cabinImage";

type Props = {
  /** Soft brightness pulse. Used for the painted cabin, including reduced motion. */
  breathing: boolean;
  reducedMotion: boolean;
};

/**
 * The painted cabin, full screen.
 * A slow opacity pulse stands in for a "breath" when the 3D avatar is not running.
 * The pulse is allowed even when the phone asks for reduced motion, because that
 * slow breath is the movement we keep. Camera sway is handled elsewhere and stays off.
 */
export function CabinBackdrop({ breathing, reducedMotion }: Props) {
  const phase = useSharedValue(0);
  const depth = useSharedValue(reducedMotion ? 0.04 : 0.08);

  useEffect(() => {
    depth.value = reducedMotion ? 0.04 : 0.08;
  }, [depth, reducedMotion]);

  useEffect(() => {
    if (!breathing) {
      cancelAnimation(phase);
      phase.value = 0;
      return;
    }

    phase.value = withRepeat(
      withTiming(1, {
        duration: reducedMotion ? 5200 : 3400,
        easing: Easing.inOut(Easing.sin),
        reduceMotion: ReduceMotion.Never,
      }),
      -1,
      true,
    );

    return () => {
      cancelAnimation(phase);
    };
  }, [breathing, depth, phase, reducedMotion]);

  const imageStyle = useAnimatedStyle(() => ({
    opacity: 1 - depth.value + phase.value * depth.value,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: phase.value * (depth.value + 0.06),
  }));

  return (
    <View style={styles.fill} pointerEvents="none">
      <Animated.View style={[styles.fill, imageStyle]}>
        <Image
          source={cabinImage}
          style={styles.fill}
          resizeMode="cover"
          fadeDuration={0}
          accessibilityIgnoresInvertColors
        />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.glow, glowStyle]} />
      <LinearGradient
        pointerEvents="none"
        colors={["rgba(20, 10, 6, 0.42)", "rgba(20, 10, 6, 0)"]}
        style={styles.topFade}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#24160f",
  },
  glow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255, 186, 120, 0.55)",
  },
  topFade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 400,
  },
});
