import { devError } from '../../src/lib/log';
import React from "react";
import { View, StyleSheet, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useMutation } from "convex/react";
import { useAuth } from "@/auth/useAuth";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import { api } from "../../convex/_generated/api";

const SAVE_ERROR = "Could not create companion. Please try again.";

type WizardData = {
  language: string;
  gender: string;
  ageRange: string;
  personality: string[];
  personalityIntensity: number;
  voiceId: string;
  avatarId: string;
  glbUrl: string;
  sceneId: string;
  plan: "free" | "premium";
};

export default function CompanionSetup() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const storeUser = useMutation(api.users.storeUser);
  const completeOnboarding = useMutation(api.users.completeOnboarding);

  const handleWizardComplete = async (data: WizardData) => {
    try {
      // Clerk sign-in is wired in a later change. Until then, do not pretend the save worked.
      if (loading || !user) {
        throw new Error("Please sign in first.");
      }

      const traits = Array.isArray(data.personality) ? data.personality : [];

      // The profile row has to exist before onboarding can update it.
      await storeUser();
      await completeOnboarding({
        ageRange: data.ageRange,
        language: data.language,
        companion: {
          name: "Kindred",
          voiceId: data.voiceId,
          personaPreset: traits.join(", "),
          traitSliders: {
            personality: traits,
            personalityIntensity: data.personalityIntensity,
            avatarId: data.avatarId,
            glbUrl: data.glbUrl,
            gender: data.gender,
            sceneId: data.sceneId,
            plan: data.plan,
          },
        },
      });

      router.replace("/(drawer)/(tabs)/");
    } catch (e: unknown) {
      devError("Setup error");
      Alert.alert("Error", SAVE_ERROR);
      throw e;
    }
  };

  return (
    <View style={styles.container}>
      <OnboardingWizard onComplete={handleWizardComplete} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
});
