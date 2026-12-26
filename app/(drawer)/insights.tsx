import { ActivityIndicator, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import { mapMoodToCanonical } from "@/lib/auroraMood";

export default function Insights() {
  const router = useRouter();
  const moods = useQuery(api.reflections.recentMoods);
  const firstDay = new Date();
  firstDay.setHours(0, 0, 0, 0);
  firstDay.setDate(firstDay.getDate() - 6);
  const thisWeek = moods?.filter((row) => row.timestamp >= firstDay.getTime());
  return <Screen title="Insights">
    {thisWeek === undefined ? <ActivityIndicator accessibilityLabel="Loading moods" /> :
      thisWeek.length === 0 ? <Copy>Log a mood to see your week here.</Copy> :
      <>
        <Copy>Your check-ins over the past seven days</Copy>
        {thisWeek.map((row) => <View key={row._id} style={{ paddingVertical: 8 }}>
          <Copy>{new Date(row.timestamp).toLocaleDateString()} · {mapMoodToCanonical(row.emotion) ?? row.emotion} · {row.intensity} of 5</Copy>
        </View>)}
      </>}
    <Action label="Log a mood" onPress={() => router.push("/(drawer)/mood")} />
    <Action subtle label="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(drawer)/(tabs)/wellness")} />
  </Screen>;
}
