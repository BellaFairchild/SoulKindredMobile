import React from "react";
import { ImageBackground, Text, View } from "react-native";
import { useNavigation, useRouter } from "expo-router";
import type { DrawerNavigationProp } from "@react-navigation/drawer";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Action, Copy, Screen } from "@/components/beta/Parts";

import { DaysTogether, DaysTogetherBoundary } from "@/components/beta/DaysTogether";

export default function Home() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const router = useRouter();
  const profile = useQuery(api.users.getUser);
  const companion = profile?.companion?.name || "Kindred";
  return <Screen title={profile?.name ? "Hello, " + profile.name : "Welcome to your cabin"} tab>
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
      <Action subtle label="Menu" onPress={() => navigation.openDrawer()} />
      <Action subtle label="Get Help" onPress={() => router.push("/get-help")} />
    </View>
    <ImageBackground source={require("../../../assets/images/cabin_final.png")}
      resizeMode="cover" style={{ minHeight: 240, justifyContent: "flex-end" }} imageStyle={{ borderRadius: 14 }}>
      <View style={{ padding: 16, backgroundColor: "#10172AE6", borderBottomLeftRadius: 14, borderBottomRightRadius: 14 }}>
        <Text style={{ color: "#fff", fontSize: 20, fontWeight: "700" }}>{companion} is here</Text>
        <Text style={{ color: "#EAF3FF", marginTop: 3 }}>Your AI companion</Text>
      </View>
    </ImageBackground>
    <Copy>Take a breath. You can talk, write, or just check in.</Copy>
    <Action label={"Talk to " + companion} onPress={() => router.navigate("/(drawer)/(tabs)/chat")} />
    {profile?.adultConfirmed && profile?.onboardingComplete && !profile.deletionPending &&
      <DaysTogetherBoundary key={profile.clerkId}><DaysTogether /></DaysTogetherBoundary>}
    <Action subtle label="How are you today?" onPress={() => router.push("/(drawer)/mood")} />
    <Action subtle label="Write in my journal" onPress={() => router.navigate("/(drawer)/(tabs)/journal")} />
  </Screen>;
}
