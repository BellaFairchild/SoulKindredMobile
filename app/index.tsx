import { useEffect } from "react";
import { useRouter, useSegments } from "expo-router";
import { View, ActivityIndicator } from "react-native";
import { useAuth } from "@/auth/useAuth";

export default function Index() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (loading) {
      return;
    }

    if (user) {
      // User is logged in, go to home
      router.replace("/(drawer)/(tabs)");
    } else {
      // No user, go to login
      router.replace("/(auth)/login");
    }
  }, [user, loading]);

  return (
    <View style={{ flex: 1, backgroundColor: '#030921', justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color="white" />
    </View>
  );
}

