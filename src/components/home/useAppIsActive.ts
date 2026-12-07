import { useEffect, useState } from "react";
import { AppState } from "react-native";

/** False while the app is in the background or the app switcher. */
export function useAppIsActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === "active");

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      setActive(next === "active");
    });
    return () => subscription.remove();
  }, []);

  return active;
}
