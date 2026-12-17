import { Redirect, useRouter } from "expo-router";
import { useConvexAuth, useQuery } from "convex/react";
import { ActivityIndicator } from "react-native";
import { api } from "../../convex/_generated/api";
import { KindredCreator } from "@/components/beta/KindredCreator";

export default function CompanionSetup() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const profile = useQuery(api.users.getUser, isAuthenticated ? {} : "skip");

  if (isLoading || (isAuthenticated && profile === undefined)) {
    return <ActivityIndicator accessibilityLabel="Loading your profile" />;
  }
  if (!profile?.adultConfirmed || profile.deletionPending || profile.onboardingComplete) {
    return <Redirect href="/" />;
  }

  return (
    <KindredCreator
      userId={profile.clerkId}
      initialUserName={profile.name ?? ""}
      onFinished={() => router.replace("/")}
    />
  );
}
