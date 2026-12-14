import { useRouter } from "expo-router";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import { tools } from "@/components/beta/wellness";

export default function Wellness() {
  const router = useRouter();
  return <Screen title="Wellness" tab>
    <Copy>A little space to pause. Choose what feels right today.</Copy>
    <Action subtle label="Check in with my mood" onPress={() => router.push("/(drawer)/mood")} />
    {tools.map((tool) => <Action key={tool.key} subtle label={tool.title + " · " + tool.duration}
      onPress={() => router.push({ pathname: "/tools", params: { tab: tool.key } })} />)}
  </Screen>;
}
