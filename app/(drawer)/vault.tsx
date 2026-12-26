import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMutation } from 'convex/react';
import * as Crypto from 'expo-crypto';
import { api } from '../../convex/_generated/api';
import { useAuroraAccountData } from '@/hooks/useAuroraAccountData';
import { LuminousGlass, SanctuaryAuroraBackdrop, SANCTUARY_FONTS, SANCTUARY_TOKENS } from '@/components/home/LuminousSurface';
import { SanctuaryTopHeader, SANCTUARY_HEADER_HEIGHT } from '@/components/home/SanctuaryTopHeader';

export default function VaultScreen() {
  const { hub, userId, timeZone, ready } = useAuroraAccountData();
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
        {ready && userId && hub && <VaultJourneyCollection key={userId} hub={hub} timeZone={timeZone} />}
        <Text style={styles.body}>Saving media to the Vault is not available in this beta.</Text>
      </View>
    </ScrollView>
  </View>;
}

/** Collection actions live outside the calming sanctuary viewport. */
function VaultJourneyCollection({ hub, timeZone }: {
  hub: NonNullable<ReturnType<typeof useAuroraAccountData>['hub']>;
  timeZone: string;
}) {
  const redeem = useMutation(api.journeys.redeemBoutiqueItem);
  const equip = useMutation(api.journeys.toggleEquipItem);
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);

  async function manageItem(item: typeof hub.boutique[number]) {
    if (lock.current || hub.suppressBoutiquePrompts || (!item.owned && hub.wallet.balance < item.sparksCost)) return;
    lock.current = true;
    setBusy(true);
    setFailed(false);
    setMessage('');
    try {
      if (item.owned) {
        const result = await equip({ itemId: item.id });
        setMessage(result.equipped ? 'Item equipped in your sanctuary.' : 'Item put away.');
      } else {
        await redeem({ itemId: item.id, eventId: 'boutique_' + Crypto.randomUUID(), timeZone });
        setMessage(`Unlocked ${item.title} with earned Sparks.`);
      }
    } catch {
      setFailed(true);
      setMessage('Could not update that item. Please try again.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return <>
    <LuminousGlass radius={24} contentStyle={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Journey Passport</Text>
      <Text style={styles.body}>{hub.passport.visitedCount} / {hub.passport.totalDestinations} visited</Text>
      {hub.passport.destinations.map(stamp => (
        <Text key={stamp.id} style={styles.body}>
          {stamp.visited ? '✓' : '○'} {stamp.title}{stamp.visitCount > 0 ? ` (${stamp.visitCount} visits)` : ' (Not yet visited)'}
        </Text>
      ))}
    </LuminousGlass>
    {!hub.suppressBoutiquePrompts && (
      <LuminousGlass radius={24} contentStyle={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>Kindred Boutique</Text>
        <Text style={styles.body}>{hub.wallet.balance} Sparks available · earned only</Text>
        <Text style={styles.body}>Today: {hub.wallet.routineEarnedToday} / {hub.wallet.dailyRoutineCap} routine Sparks.</Text>
        {hub.boutique.map(item => {
          const disabled = busy || (!item.owned && hub.wallet.balance < item.sparksCost);
          const label = item.owned ? (item.equipped ? 'Put away' : 'Equip') : `${item.sparksCost} Sparks`;
          return <View key={item.id} style={styles.collectionRow}>
            <Text style={styles.itemTitle}>{item.title}{item.equipped ? ' · Equipped' : ''}</Text>
            <Text style={styles.body}>{item.description}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${item.title}`}
              accessibilityState={{ disabled }} disabled={disabled} onPress={() => void manageItem(item)}
              style={[styles.collectionAction, disabled && styles.disabled]}>
              <Text style={styles.link}>{label}</Text>
            </Pressable>
          </View>;
        })}
        {!!message && <Text accessibilityRole={failed ? 'alert' : undefined} accessibilityLiveRegion="polite" style={styles.body}>{message}</Text>}
      </LuminousGlass>
    )}
  </>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  content: { width: '100%', alignSelf: 'center', maxWidth: 780, paddingHorizontal: 16, gap: 16 },
  title: { fontFamily: SANCTUARY_FONTS.serif, fontSize: 32, color: SANCTUARY_TOKENS.textPrimary },
  heading: { fontFamily: SANCTUARY_FONTS.serif, fontSize: 22, color: SANCTUARY_TOKENS.textPrimary },
  body: { fontSize: 16, lineHeight: 24, color: SANCTUARY_TOKENS.textPrimary },
  card: { padding: 20, gap: 12 },
  link: { color: SANCTUARY_TOKENS.cyan, fontWeight: '700', fontSize: 16, paddingVertical: 12 },
  collectionRow: { borderTopWidth: 1, borderTopColor: 'rgba(148, 163, 184, 0.25)', paddingTop: 12, gap: 6 },
  itemTitle: { color: SANCTUARY_TOKENS.textPrimary, fontSize: 16, fontWeight: '700' },
  collectionAction: { minHeight: 48, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 10 },
  disabled: { opacity: 0.45 },
});
