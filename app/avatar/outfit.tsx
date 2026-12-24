import { Redirect } from "expo-router";

// The beta uses the saved, curated Kindred presets, not the prototype wardrobe.
export default function OutfitScreen() {
  return <Redirect href="/settings/identity" />;
}
