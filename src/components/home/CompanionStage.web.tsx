import { StyleSheet, View } from "react-native";
import { CabinBackdrop } from "./CabinBackdrop";
import { useOsReducedMotion } from "./useOsReducedMotion";

/**
 * Browsers do not open the phone's 3D view.
 * They get the same painted cabin, with the slow breath.
 */
export function CompanionStage() {
  const reducedMotion = useOsReducedMotion();

  return (
    <View
      style={styles.stage}
      pointerEvents="none"
      accessible
      accessibilityRole="image"
      accessibilityLabel="Your companion is waiting in the cabin"
    >
      <CabinBackdrop breathing reducedMotion={reducedMotion} />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#24160f",
  },
});
