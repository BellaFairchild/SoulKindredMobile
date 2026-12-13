import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** True when the phone's own "reduce motion" setting is on. */
export function useOsReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;
    if (typeof AccessibilityInfo.isReduceMotionEnabled === "function") {
      AccessibilityInfo.isReduceMotionEnabled()
        .then((value) => {
          if (active) setReduced(Boolean(value));
        })
        .catch(() => {
          if (active) setReduced(false);
        });
    }

    const subscription = AccessibilityInfo.addEventListener?.("reduceMotionChanged", (value) => {
      setReduced(Boolean(value));
    });

    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);

  return reduced;
}
