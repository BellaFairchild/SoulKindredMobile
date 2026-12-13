import { Image, StyleSheet, View } from "react-native";

/**
 * Browsers skip the phone's 3D cabin and show the painted picture instead.
 */
export function CabinScene() {
  return (
    <View
      style={styles.root}
      accessibilityRole="image"
      accessibilityLabel="Your companion is waiting in the cabin"
    >
      <Image
        source={require("../../../assets/images/cabin_final.png")}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#24160f",
  },
});
