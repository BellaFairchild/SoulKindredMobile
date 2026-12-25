import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuroraAccountData } from '@/hooks/useAuroraAccountData';
import { LuminousGlass, SanctuaryAuroraBackdrop, SANCTUARY_FONTS, SANCTUARY_TOKENS } from '@/components/home/LuminousSurface';
import { SanctuaryTopHeader, SANCTUARY_HEADER_HEIGHT } from '@/components/home/SanctuaryTopHeader';

export default function VaultScreen() {
  const { hub } = useAuroraAccountData();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const keepsakes = hub?.keepsakes.filter((item) => item.earned);
  const decor = hub?.boutique.filter((item) => item.owned);

  return <View style={styles.root}>
    <StatusBar style="light" />
    <SanctuaryAuroraBackdrop />
    <SanctuaryTopHeader />
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + SANCTUARY_HEADER_HEIGHT + 18, paddingBottom: insets.bottom + 36 }}>
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>Soul Vault</Text>
        <Text style={styles.body}>Your private reflections and the keepsakes you've earned.</Text>
        <LuminousGlass radius={24} contentStyle={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>Private journal</Text>
          <Text style={styles.body}>Read, edit or delete your saved entries in Journal. Your reflections are always free.</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/(drawer)/(tabs)/journal')}>
            <Text style={styles.link}>Open Journal →</Text>
          </Pressable>
        </LuminousGlass>
        <LuminousGlass radius={24} contentStyle={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>Earned keepsakes</Text>
          {keepsakes === undefined ? <Text style={styles.body}>Loading your collection…</Text>
            : keepsakes.length === 0 ? <Text style={styles.body}>No keepsakes earned yet. Take your time.</Text>
            : keepsakes.map(item => <Text key={item.id} style={styles.body}>{item.title}</Text>)}
        </LuminousGlass>
        <LuminousGlass radius={24} contentStyle={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>Owned sanctuary items</Text>
          {decor === undefined ? <Text style={styles.body}>Loading your collection…</Text>
            : decor.length === 0 ? <Text style={styles.body}>No sanctuary items owned yet.</Text>
            : decor.map(item => <Text key={item.id} style={styles.body}>{item.title}{item.equipped ? ' · Equipped' : ''}</Text>)}
          <Pressable accessibilityRole="button" onPress={() => router.push('/(drawer)/journeys')}>
            <Text style={styles.link}>Open Calm Journeys →</Text>
          </Pressable>
        </LuminousGlass>
        <Text style={styles.body}>Saving media to the Vault is not available in this beta.</Text>
      </View>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  content: { width: '100%', alignSelf: 'center', maxWidth: 780, paddingHorizontal: 16, gap: 16 },
  title: { fontFamily: SANCTUARY_FONTS.serif, fontSize: 32, color: SANCTUARY_TOKENS.textPrimary },
  heading: { fontFamily: SANCTUARY_FONTS.serif, fontSize: 22, color: SANCTUARY_TOKENS.textPrimary },
  body: { fontSize: 16, lineHeight: 24, color: SANCTUARY_TOKENS.textPrimary },
  card: { padding: 20, gap: 12 },
  link: { color: SANCTUARY_TOKENS.cyan, fontWeight: '700', fontSize: 16, paddingVertical: 12 },
});
