import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { devWarn } from "@/lib/log";
import { CabinBackdrop } from "./CabinBackdrop";
import { CompanionCanvas } from "./CompanionCanvas";
import { DevFrameMeter } from "./DevFrameMeter";
import { companionModel } from "./companionModel";
import { FORCE_CABIN_STAGE_FALLBACK } from "./stageDev";
import {
  GL_START_TIMEOUT_MS,
  resolveStageMode,
  shouldForceFallback,
} from "./stagePolicy";
import { useAppIsActive } from "./useAppIsActive";
import { useOsReducedMotion } from "./useOsReducedMotion";

/**
 * Home-screen cabin.
 * The painted picture is always there. A transparent 3D view is added only
 * when a companion model is bundled and the phone can draw it.
 */
export function CompanionStage() {
  const reducedMotion = useOsReducedMotion();
  const focused = useIsFocused();
  const appActive = useAppIsActive();
  const insets = useSafeAreaInsets();
  const [devToggle, setDevToggle] = useState(false);
  const [glFailed, setGlFailed] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [deviceSlow, setDeviceSlow] = useState(false);
  const frameCount = useRef(0);
  const warned = useRef(false);

  const forceFallback = shouldForceFallback(__DEV__, FORCE_CABIN_STAGE_FALLBACK, devToggle);
  const mode = resolveStageMode({
    forceFallback,
    reducedMotion,
    glFailed,
    modelFailed,
    deviceSlow,
    hasModel: companionModel != null,
  });
  const screenActive = focused && appActive;

  useEffect(() => {
    if (mode !== "avatar" || !screenActive) return;
    const started = frameCount.current;
    const timer = setTimeout(() => {
      // A live view draws many frames. A stuck graphics context draws almost none.
      if (frameCount.current - started < 8) setGlFailed(true);
    }, GL_START_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [mode, screenActive]);

  useEffect(() => {
    if (!glFailed && !modelFailed && !deviceSlow) return;
    if (warned.current) return;
    warned.current = true;
    devWarn("Home cabin is using the painted picture.");
  }, [deviceSlow, glFailed, modelFailed]);

  return (
    <View
      style={styles.stage}
      pointerEvents="box-none"
      accessible
      accessibilityRole="image"
      accessibilityLabel="Your companion is waiting in the cabin"
    >
      <CabinBackdrop breathing={mode === "cabin"} reducedMotion={reducedMotion} />
      {mode === "avatar" && companionModel != null ? (
        <CompanionCanvas
          source={companionModel}
          active={screenActive}
          playIdle={!reducedMotion}
          sway={!reducedMotion}
          frameCount={frameCount}
          onSlow={() => setDeviceSlow(true)}
          onContextLost={() => setGlFailed(true)}
          onFailed={() => setModelFailed(true)}
        />
      ) : null}
      {__DEV__ ? (
        <DevFrameMeter
          top={insets.top + 76}
          frameCount={frameCount}
          fallbackOn={forceFallback}
          onToggleFallback={() => setDevToggle((value) => !value)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#24160f",
  },
});
