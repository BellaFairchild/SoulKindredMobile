import { useEffect, useState } from "react";
import { AccessibilityInfo, TextInput } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import { tools } from "@/components/beta/wellness";
import { useOverlay } from "@/context/OverlayContext";
import { useTheme } from "@/context/AppTheme";

const affirmations = ["I can take this one moment at a time.", "Rest is a valid choice.", "I don’t have to have every answer today."];

export default function Tools() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const router = useRouter();
  const { showOverlay } = useOverlay();
  const { theme } = useTheme();
  const tool = tools.find((item) => item.key === tab) ?? tools[0];
  const [reduceMotion, setReduceMotion] = useState(true);
  const [word, setWord] = useState(0);
  const [running, setRunning] = useState(false);
  const [thought, setThought] = useState("");
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => { if (active) setReduceMotion(value); }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => { active = false; subscription.remove(); };
  }, []);
  const begin = () => {
    if (tool.overlay && !reduceMotion) { showOverlay(tool.overlay); return; }
    setRunning(true);
  };
  return <Screen title={tool.title}>
    <Copy>{tool.prompt}</Copy>
    {!running ? <Action label="Begin" onPress={begin} /> : <>
      {tool.key === "affirm" && <>
        <Copy>{affirmations[word]}</Copy>
        <Action subtle label="Another affirmation" onPress={() => setWord((x) => (x + 1) % affirmations.length)} />
      </>}
      {tool.key === "burn" && <TextInput multiline value={thought} accessibilityLabel="A worry you want to let go" onChangeText={setThought}
        style={{ color: theme.primaryText, borderColor: theme.secondaryText, borderWidth: 1, borderRadius: 8, minHeight: 100, padding: 12 }} />}
      <Action label={tool.key === "burn" ? "Let it go" : "End session"} onPress={() => { setThought(""); setRunning(false); }} />
    </>}
    <Action subtle label="Back to Wellness" onPress={() => router.canGoBack() ? router.back() : router.replace("/(drawer)/(tabs)/wellness")} />
  </Screen>;
}
