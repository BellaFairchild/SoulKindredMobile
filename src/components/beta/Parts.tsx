import type { ReactNode } from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/context/AppTheme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tabBarScrollPadding } from "@/constants/layout";

export function Screen({ title, children, tab = false }: { title: string; children: ReactNode; tab?: boolean }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  return <SafeAreaView edges={tab ? ["top"] : ["top", "bottom"]} style={{ flex: 1, backgroundColor: theme.appBackground }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: tab ? tabBarScrollPadding(insets.bottom) + 20 : 24, width: "100%", maxWidth: 640, alignSelf: "center" }}>
      <Text accessibilityRole="header" style={{ color: theme.primaryText, fontSize: 28, fontWeight: "700" }}>{title}</Text>
      {children}
    </ScrollView>
  </SafeAreaView>;
}
export function Copy({ children, alert }: { children: ReactNode; alert?: boolean }) {
  const { theme } = useTheme();
  return <Text accessibilityRole={alert ? "alert" : undefined} style={{ color: theme.primaryText, fontSize: 16, lineHeight: 23 }}>{children}</Text>;
}
export function Action({ label, onPress, disabled, selected, subtle }: {
  label: string; onPress: () => void; disabled?: boolean; selected?: boolean; subtle?: boolean;
}) {
  const { theme } = useTheme();
  const outlined = selected === false || subtle;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress}
    style={{ minHeight: 46, borderWidth: 1, borderColor: outlined ? theme.secondaryText : "#0F666A",
      justifyContent: "center", paddingHorizontal: 13, paddingVertical: 8, borderRadius: 8, opacity: disabled ? 0.55 : 1,
      backgroundColor: outlined ? "transparent" : "#0F666A" }}>
    <Text style={{ color: outlined ? theme.primaryText : "white", fontSize: 16, fontWeight: "600" }}>{label}</Text>
  </Pressable>;
}
