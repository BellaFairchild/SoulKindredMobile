import { Redirect } from "expo-router";

// The World Map is the active sanctuary selector. Legacy local settings are not persisted.
export default function EnvironmentSettings() {
  return <Redirect href="/(drawer)/scenes" />;
}
