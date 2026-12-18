import { useAuth } from "@clerk/clerk-expo";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { getDeviceTimeZone } from "@/lib/checkinQueue";

// No account data is displayed until the active Clerk user matches the Convex profile.
export function useAuroraAccountData() {
    const { userId } = useAuth();
    const { isAuthenticated } = useConvexAuth();
    const timeZone = getDeviceTimeZone();
    const profile = useQuery(api.users.getUser, isAuthenticated && userId ? {} : "skip");
    const ready = Boolean(isAuthenticated && userId && profile?.clerkId === userId &&
        profile?.adultConfirmed && profile.onboardingComplete && !profile.deletionPending);
    const progress = useQuery(api.progress.getSummary, ready ? { timeZone } : "skip");
    const hub = useQuery(api.journeys.getHubSummary, ready ? { timeZone } : "skip");
    return {
        userId, ready, timeZone, profile: ready ? profile : undefined,
        progress: ready && progress?.userId === userId ? progress : undefined,
        hub: ready && hub?.userId === userId ? hub : undefined,
    };
}
