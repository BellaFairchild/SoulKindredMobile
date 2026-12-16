import React from "react";
import { View } from "react-native";
import { useNavigation, useRouter } from "expo-router";
import type { DrawerNavigationProp } from "@react-navigation/drawer";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import { DaysTogetherCard } from "@/components/beta/DaysTogetherCard";
import { LivingSanctuaryCanvas } from "@/sanctuary/LivingSanctuaryCanvas";

export default function Home() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const router = useRouter();
  const profile = useQuery(api.users.getUser);
  const activeCompanion = useQuery(api.companions.getActive);
  const journeysHub = useQuery(api.journeys.getHubSummary, {});
  const companion = activeCompanion?.name || profile?.companion?.name || "Kindred";
  const equippedItemIds = React.useMemo(
    () => (journeysHub?.boutique ?? []).filter((item) => item.equipped).map((item) => item.id),
    [journeysHub?.boutique]
  );

  return <Screen title={profile?.name ? "Hello, " + profile.name : "Welcome to your cabin"} tab>
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
      <Action subtle label="Menu" onPress={() => navigation.openDrawer()} />
      <Action subtle label="Get Help" onPress={() => router.push("/get-help")} />
    </View>
    <LivingSanctuaryCanvas
      companionName={companion}
      appearancePresetId={activeCompanion?.appearancePresetId ?? profile?.companion?.appearancePresetId}
      personaPreset={activeCompanion?.personaPreset ?? profile?.companion?.personaPreset}
      equippedItemIds={equippedItemIds}
    />
    <DaysTogetherCard userId={profile?.clerkId} />
    <Copy>Take a breath. You can talk, write, or just check in.</Copy>
    <Action label={"Talk to " + companion} onPress={() => router.navigate("/(drawer)/(tabs)/chat")} />
    <Action subtle label="Explore Calm Journeys" onPress={() => router.push("/(drawer)/journeys")} />
    <Action subtle label="How are you today?" onPress={() => router.push("/(drawer)/mood")} />
    <Action subtle label="Write in my journal" onPress={() => router.navigate("/(drawer)/(tabs)/journal")} />
    <Action subtle label="Edit my Kindred" onPress={() => router.push("/(drawer)/companion")} />
  </Screen>;
}
