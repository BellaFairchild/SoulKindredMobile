import { Redirect, useRouter } from "expo-router";
import { useConvexAuth, useQuery } from "convex/react";
import { ActivityIndicator } from "react-native";
import { api } from "../../convex/_generated/api";
import { KindredCreator } from "@/components/beta/KindredCreator";
import { useAuth } from "@clerk/clerk-expo";
import { accountOwnedRecord } from "@/lib/accountScope";

export default function CompanionSetup() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { userId, isLoaded } = useAuth();
  const observedProfile = useQuery(api.users.getUser, isLoaded && userId && isAuthenticated ? {} : "skip");
  const profile = accountOwnedRecord(observedProfile, isLoaded && isAuthenticated ? userId : undefined, row => row.clerkId);

  if (!isLoaded || isLoading || (isAuthenticated && userId && profile === undefined)) {
    return <ActivityIndicator accessibilityLabel="Loading your profile" />;
  }
  if (!isAuthenticated || !userId || !profile?.adultConfirmed || profile.deletionPending || profile.onboardingComplete) {
    return <Redirect href="/" />;
  }

  return (
    <KindredCreator
      key={userId}
      userId={userId}
      initialUserName={profile.name ?? ""}
      onFinished={() => router.replace("/")}
    />
  );
}
