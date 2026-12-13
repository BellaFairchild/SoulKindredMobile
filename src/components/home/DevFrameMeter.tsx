import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  top: number;
  /** Increments once per 3D frame. Stays still when only the painted cabin is showing. */
  frameCount: { current: number };
  fallbackOn: boolean;
  onToggleFallback: () => void;
};

/**
 * Small frame counter for development builds only.
 * "gl" counts frames the 3D view actually drew.
 * "ui" counts screen refreshes while the painted cabin is showing on its own.
 * Callers must not render this in a release build.
 */
export function DevFrameMeter({ top, frameCount, fallbackOn, onToggleFallback }: Props) {
  const [label, setLabel] = useState("—");

  useEffect(() => {
    let raf = 0;
    let uiFrames = 0;
    let glStart = frameCount.current;
    let last = Date.now();

    const tick = () => {
      uiFrames += 1;
      const now = Date.now();
      const elapsed = now - last;
      if (elapsed >= 500) {
        const glFrames = frameCount.current - glStart;
        if (glFrames > 0) {
          setLabel(`gl ${Math.round((glFrames * 1000) / elapsed)}`);
        } else {
          setLabel(`ui ${Math.round((uiFrames * 1000) / elapsed)}`);
        }
        uiFrames = 0;
        glStart = frameCount.current;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frameCount]);

  return (
    <View style={[styles.wrap, { top }]} pointerEvents="box-none">
      <View style={styles.pill}>
        <Text style={styles.text}>{label} fps</Text>
        <Pressable
          onPress={onToggleFallback}
          accessibilityRole="button"
          accessibilityLabel={fallbackOn ? "Stop forcing the painted cabin" : "Show only the painted cabin"}
          style={styles.button}
        >
          <Text style={styles.text}>{fallbackOn ? "Cabin only" : "Force cabin"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    backgroundColor: "rgba(20, 12, 8, 0.78)",
  },
  button: {
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  text: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
});
