import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Modal,
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useNavigation, useRouter } from 'expo-router';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useConvexConnectionState, useMutation, useQuery } from 'convex/react';
import { useAuth } from '@clerk/clerk-expo';
import * as Crypto from 'expo-crypto';
import { useAuroraAccountData } from '@/hooks/useAuroraAccountData';
import { auroraEmotionForQuickMood, QUICK_CHECKIN_INTENSITY } from '@/lib/auroraMood';

import { api } from '../../../convex/_generated/api';

import { useAppStore } from '@/state/store';
import { SANCTUARY_ARTWORK } from '@/sanctuary/sanctuaryArtwork';
import { tabBarScrollPadding } from '@/constants/layout';
import {
  HOME_IMAGES,
  HOME_EMOJIS,
  HOME_SVG_ICONS,
} from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  AuroraHairline,
  SanctuaryAuroraBackdrop,
  SANCTUARY_TOKENS,
  SANCTUARY_FONTS,
} from '@/components/home/LuminousSurface';

const AMBIENT_SPARKS = [
  { left: '12%', top: '73%', size: 5, color: '#EAC477', opacity: 0.45 },
  { left: '26%', top: '64%', size: 2.5, color: '#DDD6FE', opacity: 0.25 },
  { left: '41%', top: '80%', size: 5.5, color: '#F8E3AE', opacity: 0.35 },
  { left: '73%', top: '76%', size: 5.5, color: '#EAC477', opacity: 0.35 },
  { left: '66%', top: '48%', size: 3, color: '#A78BFA', opacity: 0.3 },
] as const;

const CHECKIN_MOODS = [
  { label: 'Tired', value: 0 },
  { label: 'Happy', value: 1 },
  { label: 'Energized', value: 2 },
  { label: 'Calm', value: 3 },
  { label: 'Thoughtful', value: 4 },
  { label: 'Stressed', value: 5 },
] as const;

const KINDRED_WORLDS = [
  {
    id: 'reflection-lake',
    kicker: 'STILL WATER · REFLECTION',
    title: 'Reflection Lake',
    image: SANCTUARY_ARTWORK['reflection-lake'].desktop,
    route: { pathname: '/(drawer)/journeys', params: { destination: 'reflection_lake' } } as const,
  },
  {
    id: 'worry-fire',
    kicker: 'FIRESIDE · LETTING GO',
    title: 'Worry Fire',
    image: SANCTUARY_ARTWORK['worry-fire'].desktop,
    route: { pathname: '/(drawer)/journeys', params: { destination: 'worry_fire' } } as const,
  },
  {
    id: 'sandy-beach',
    kicker: 'OCEAN AIR · COMING LATER',
    title: 'Sandy Beach Walk',
    image: HOME_IMAGES.worldSandyBeach,
    route: '/(drawer)/scenes' as const,
  },
] as const;

const SERIF_FONT = SANCTUARY_FONTS.serif;
const SANS_FONT = SANCTUARY_FONTS.sans;

export default function HomeScreen() {
  const { userId } = useAuth();
  return <AuroraHome key={userId ?? 'signed-out'} />;
}

function AuroraHome() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const isWide = width >= 900;
  const isCompactPhone = width < 440;

  const { userId, ready, timeZone, profile, progress, hub } = useAuroraAccountData();
  const activeCompanion = useQuery(api.companions.getActive, ready ? {} : 'skip');
  const sparks = hub?.wallet.balance ?? '—';
  const daysTogether = progress?.gamificationEnabled === false ? '—' : progress?.lifetimeDays ?? '—';
  const checkedInToday = progress?.checkedInToday ?? false;
  const saveCheckin = useMutation(api.progress.recordAuroraCheckin);
  const { isWebSocketConnected } = useConvexConnectionState();
  const ambienceEnabled = useAppStore((s) => s.ambienceEnabled);
  const setAmbienceEnabled = useAppStore((s) => s.setAmbienceEnabled);

  const [activitiesOpen, setActivitiesOpen] = useState(true);
  const [immersiveOpen, setImmersiveOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [selectedMood, setSelectedMood] = useState<number>(3);

  const [checkinBusy, setCheckinBusy] = useState(false);
  const [checkinError, setCheckinError] = useState(false);
  const pending = useRef<{ eventId: string; mood: number } | null>(null);
  const inFlight = useRef(false);
  const resolvedUserName = profile?.name || 'friend';
  const resolvedCompanionName = (activeCompanion?.userId === userId ? activeCompanion?.name : undefined) || profile?.companion?.name || 'Kindred';
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const handleConfirmCheckIn = async () => {
    if (!ready || inFlight.current || !isWebSocketConnected) return;
    if (!pending.current) pending.current = { eventId: Crypto.randomUUID(), mood: selectedMood };
    const attempt = pending.current;
    const emotion = auroraEmotionForQuickMood(attempt.mood);
    if (!emotion) {
      setCheckinError(true);
      return;
    }
    inFlight.current = true;
    setCheckinBusy(true);
    setCheckinError(false);
    try {
      const result = await saveCheckin({
        eventId: attempt.eventId,
        timeZone,
        emotion,
        intensity: QUICK_CHECKIN_INTENSITY,
      });
      if (!result?.saved) {
        throw new Error('Check-in was not confirmed.');
      }
      pending.current = null;
      if (!mounted.current) return;
      setCheckInOpen(false);
      Alert.alert('Check-in saved', 'Your mood is saved to your account.');
    } catch {
      if (mounted.current) setCheckinError(true);
    } finally {
      inFlight.current = false;
      if (mounted.current) setCheckinBusy(false);
    }
  };

  const handleVoicePress = () => {
    router.push('/(drawer)/voice');
  };

  const handleToggleAmbience = () => {
    setAmbienceEnabled(!ambienceEnabled);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Deep Aurora Night Canvas */}
      <SanctuaryAuroraBackdrop />

      {/* Fixed Top Navigation Header */}
      <View style={[styles.headerShell, { paddingTop: insets.top }]}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={styles.headerBackdrop} />
        <AuroraHairline style={styles.headerTopHairline} />

        <View
          style={[
            styles.headerInner,
            isWide ? styles.maxContentWide : styles.maxContentMobile,
          ]}
        >
          {/* Left: Menu + Brand */}
          <View style={styles.headerGroup}>
            <Pressable
              onPress={() => navigation.openDrawer()}
              accessibilityRole="button"
              accessibilityLabel="Open menu"
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <LuminousGlass radius={12} style={styles.iconBtn48} contentStyle={styles.centerFill}>
                <ExpoImage
                  source={HOME_SVG_ICONS.menu.source}
                  style={{ width: HOME_SVG_ICONS.menu.width, height: HOME_SVG_ICONS.menu.height }}
                  contentFit="contain"
                />
              </LuminousGlass>
            </Pressable>

            <Pressable
              onPress={() => router.replace('/(drawer)/(tabs)')}
              accessibilityRole="button"
              accessibilityLabel="SoulKindred Home"
              style={({ pressed }) => [styles.brandBtn, pressed && styles.pressed]}
            >
              <View style={styles.brandBadge}>
                <LinearGradient
                  colors={['#1B3E78', '#142D5B', '#0D1B3D']}
                  start={{ x: 0.2, y: 0.1 }}
                  end={{ x: 0.8, y: 0.9 }}
                  style={StyleSheet.absoluteFill}
                />
                <ExpoImage
                  source={HOME_IMAGES.brandMark}
                  style={styles.brandArt}
                  contentFit="cover"
                />
              </View>
              <Text
                style={[styles.brandWordmark, isCompactPhone && styles.brandWordmarkCompact]}
                numberOfLines={1}
              >
                SK<Text style={styles.cyanAccent}>.</Text>
              </Text>
            </Pressable>
          </View>

          {/* Right: Sparks + Bell + Companion Avatar */}
          <View style={[styles.headerGroup, isCompactPhone && { gap: 8 }]}>
            <Pressable
              onPress={() =>
                Alert.alert(
                  `${sparks} Kindred Sparks`,
                  'Earned through eligible completed Journey activities. Spend them in the Kindred Boutique.'
                )
              }
              accessibilityRole="button"
              accessibilityLabel={`${sparks} Kindred Sparks`}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <LuminousGlass
                radius={16}
                style={[styles.sparksPill, isCompactPhone && styles.sparksPillCompact]}
                contentStyle={styles.sparksPillContent}
              >
                <ExpoImage
                  source={HOME_EMOJIS.spark}
                  style={{ width: 22, height: 22 }}
                  contentFit="contain"
                />
                <Text style={styles.sparksCount}>{sparks}</Text>
                {!isCompactPhone && <Text style={styles.sparksLabel}>Sparks</Text>}
              </LuminousGlass>
            </Pressable>

            <Pressable
              onPress={() =>
                Alert.alert(
                  'Calm Notifications',
                  'No urgent alerts. Your sanctuary is quiet and waiting whenever you need a moment.'
                )
              }
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <LuminousGlass radius={12} style={styles.iconBtn48} contentStyle={styles.centerFill}>
                <ExpoImage
                  source={HOME_EMOJIS.bell}
                  style={{ width: 34, height: 34 }}
                  contentFit="contain"
                />
              </LuminousGlass>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(drawer)/companion')}
              accessibilityRole="button"
              accessibilityLabel="Companion profile"
              style={({ pressed }) => [styles.avatarRing, pressed && styles.pressed]}
            >
              <ExpoImage
                source={HOME_IMAGES.companionAvatar}
                style={styles.avatarImage}
                contentFit="cover"
              />
            </Pressable>
          </View>
        </View>

        <AuroraHairline style={styles.headerBottomHairline} />
      </View>

      {/* Main Scrollable Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 76 + (isWide ? 24 : 18),
            paddingBottom: tabBarScrollPadding(insets.bottom),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={isWide ? styles.maxContentWide : styles.maxContentMobile}>
          {/* Greeting Row + Days Together Pill */}
          <View style={[styles.greetingRow, !isWide && styles.greetingRowStacked]}>
            <View style={styles.greetingLeft}>
              <View style={styles.eyebrowRow}>
                <ExpoImage
                  source={HOME_SVG_ICONS.moon.source}
                  style={{ width: HOME_SVG_ICONS.moon.width, height: HOME_SVG_ICONS.moon.height }}
                  contentFit="contain"
                />
                <Text style={[styles.eyebrowText, !isWide && styles.eyebrowTextMobile]}>
                  YOUR LITTLE CORNER OF THE UNIVERSE
                </Text>
              </View>

              <Text style={[styles.welcomeHeading, !isWide && styles.welcomeHeadingMobile]}>
                Welcome back, {resolvedUserName}
                <Text style={styles.cyanAccent}>.</Text>
              </Text>

              <Text style={styles.welcomeSubtitle}>
                Make yourself at home. There’s no rush here.
              </Text>
            </View>

            <Pressable
              onPress={() =>
                Alert.alert(
                  progress?.gamificationEnabled === false ? 'Days Together is hidden' : daysTogether === '—' ? 'Days Together is loading' : `${daysTogether} Days Together`,
                  'Your lifetime Days Together count grows with eligible daily check-ins, not conversations. Missing a day does not reset it.'
                )
              }
              accessibilityRole="button"
              accessibilityLabel={`${daysTogether} Days Together. Little moments add up`}
              style={({ pressed }) => [
                !isWide && styles.daysPillWrapMobile,
                pressed && styles.pressed,
              ]}
            >
              <LuminousGlass radius={16} style={styles.daysPill} contentStyle={styles.daysPillContent}>
                <ExpoImage
                  source={HOME_SVG_ICONS.calendar.source}
                  style={{
                    width: HOME_SVG_ICONS.calendar.width,
                    height: HOME_SVG_ICONS.calendar.height,
                  }}
                  contentFit="contain"
                />
                <Text style={styles.daysPillText} numberOfLines={1}>
                  <Text style={styles.daysPillBold}>{daysTogether} Days Together</Text>
                  <Text style={styles.daysPillMuted}> · Little moments add up</Text>
                </Text>
              </LuminousGlass>
            </Pressable>
          </View>

          {/* Sanctuary Hero + Right Rail Grid */}
          <View style={[styles.mainGrid, isWide ? styles.mainGridWide : styles.mainGridStacked]}>
            {/* Left: Your Sanctuary Card */}
            <View
              style={[
                styles.sanctuaryCard,
                isWide ? styles.sanctuaryCardWide : styles.sanctuaryCardMobile,
              ]}
            >
              <ExpoImage
                source={isWide ? SANCTUARY_ARTWORK['companion-cabin'].hero : SANCTUARY_ARTWORK['companion-cabin'].mobile}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />

              {/* Ambient Floating Sparks */}
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                {AMBIENT_SPARKS.map((dot, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.sparkMote,
                      {
                        left: dot.left as any,
                        top: dot.top as any,
                        width: dot.size,
                        height: dot.size,
                        borderRadius: dot.size / 2,
                        backgroundColor: dot.color,
                        opacity: dot.opacity,
                      },
                    ]}
                  />
                ))}
              </View>

              {/* Editorial Scrim Overlays */}
              <LinearGradient
                colors={['rgba(19, 17, 39, 0)', 'rgba(19, 17, 39, 0.78)', 'rgb(16, 14, 34)']}
                locations={[0.38, 0.83, 1]}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                colors={['rgba(18, 15, 36, 0.56)', 'rgba(18, 15, 36, 0)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.65, y: 0.6 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Top Luminous Hairline */}
              <View pointerEvents="none" style={styles.cardTopLightWrap}>
                <AuroraHairline style={styles.cardTopLightLine} />
              </View>

              {/* Sanctuary Card Inner Controls */}
              <View style={styles.sanctuaryInner}>
                {/* Top Row: YOUR SANCTUARY Pill + Expand */}
                <View style={styles.sanctuaryTopRow}>
                  <View style={styles.sanctuaryStatusPill}>
                    <View style={styles.statusDotWrap}>
                      <View style={styles.statusDotHalo} />
                      <View style={styles.statusDotCore} />
                    </View>
                    <Text style={styles.sanctuaryStatusText}>YOUR SANCTUARY</Text>
                  </View>

                  <Pressable
                    onPress={() => setImmersiveOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Enter immersive mode"
                    style={({ pressed }) => [styles.circleGlassBtn48, pressed && styles.pressed]}
                  >
                    <ExpoImage
                      source={HOME_SVG_ICONS.expand.source}
                      style={{
                        width: HOME_SVG_ICONS.expand.width,
                        height: HOME_SVG_ICONS.expand.height,
                      }}
                      contentFit="contain"
                    />
                  </Pressable>
                </View>

                {/* Bottom Row: Companion Caption + Voice/Ambience Controls */}
                <View style={styles.sanctuaryBottomRow}>
                  <Pressable
                    onPress={() => router.push('/(drawer)/(tabs)/chat')}
                    accessibilityRole="button"
                    accessibilityLabel={`At home with ${resolvedCompanionName}. Open chat`}
                    style={styles.sanctuaryCaptionCol}
                  >
                    <Text style={styles.sanctuaryKicker}>Twilight at the Cabin</Text>
                    <Text style={[styles.sanctuaryTitle, !isWide && styles.sanctuaryTitleMobile]}>
                      At home with {resolvedCompanionName}
                      <Text style={styles.cyanBrightAccent}>.</Text>
                    </Text>
                    <Text style={styles.sanctuaryQuote}>“I saved you the comfiest seat.”</Text>
                  </Pressable>

                  <View style={styles.sanctuaryControls}>
                    <Pressable
                      onPress={handleVoicePress}
                      accessibilityRole="button"
                      accessibilityLabel="Open voice controls"
                      style={({ pressed }) => [styles.circleGlassBtn48, pressed && styles.pressed]}
                    >
                      <ExpoImage
                        source={HOME_SVG_ICONS.mic.source}
                        style={{
                          width: HOME_SVG_ICONS.mic.width,
                          height: HOME_SVG_ICONS.mic.height,
                        }}
                        contentFit="contain"
                      />
                    </Pressable>

                    <Pressable
                      onPress={handleToggleAmbience}
                      accessibilityRole="button"
                      accessibilityLabel={
                        ambienceEnabled ? 'Turn ambience off' : 'Turn ambience on'
                      }
                      style={({ pressed }) => [
                        styles.circleGlassBtn48,
                        ambienceEnabled && styles.circleGlassBtnActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <ExpoImage
                        source={HOME_SVG_ICONS.ambienceOff.source}
                        style={{
                          width: HOME_SVG_ICONS.ambienceOff.width,
                          height: HOME_SVG_ICONS.ambienceOff.height,
                        }}
                        contentFit="contain"
                      />
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>

            {/* Right Rail: Daily Check-In + Together Today */}
            <View style={[styles.rightRail, isWide ? styles.rightRailWide : styles.rightRailMobile]}>
              {/* Daily Check-In Card */}
              <LuminousGlass
                radius={24}
                showTopLightPass
                style={styles.checkInCard}
                contentStyle={styles.checkInCardContent}
              >
                <View style={styles.checkInTopRow}>
                  <View style={styles.checkInTitleCol}>
                    <View style={styles.checkInKickerRow}>
                      <ExpoImage
                        source={HOME_SVG_ICONS.heart.source}
                        style={{
                          width: HOME_SVG_ICONS.heart.width,
                          height: HOME_SVG_ICONS.heart.height,
                        }}
                        contentFit="contain"
                      />
                      <Text style={styles.checkInKicker}>DAILY CHECK-IN</Text>
                    </View>
                    <Text style={styles.checkInHeading}>How are you,{'\n'}really?</Text>
                  </View>

                  <View style={styles.checkInEmojiAnchor}>
                    <ExpoImage
                      source={HOME_EMOJIS.checkin}
                      style={{ width: 52, height: 52 }}
                      contentFit="contain"
                    />
                  </View>
                </View>

                <Text style={styles.checkInSub}>Take a little moment for yourself.</Text>

                <Pressable
                  onPress={() => setCheckInOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Check in"
                  style={({ pressed }) => [styles.checkInBtnWrap, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={SANCTUARY_TOKENS.ctaGradient}
                    locations={[0.06, 0.48, 0.94]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.checkInBtn}
                  >
                    <Text style={styles.checkInBtnText}>
                      {checkedInToday ? 'Check in again' : 'Check in'}
                    </Text>
                    <ExpoImage
                      source={HOME_SVG_ICONS.arrowWhite.source}
                      style={{
                        width: HOME_SVG_ICONS.arrowWhite.width,
                        height: HOME_SVG_ICONS.arrowWhite.height,
                      }}
                      contentFit="contain"
                    />
                  </LinearGradient>
                </Pressable>
              </LuminousGlass>

              {/* Together Today Header */}
              <View style={styles.togetherHeader}>
                <Text style={styles.togetherHeading}>Together today</Text>
                <Pressable
                  onPress={() => setActivitiesOpen((prev) => !prev)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    activitiesOpen ? 'Collapse activities' : 'Expand activities'
                  }
                  style={({ pressed }) => [styles.collapseBtn, pressed && styles.pressed]}
                >
                  <ExpoImage
                    source={HOME_SVG_ICONS.chevronDown.source}
                    style={[
                      {
                        width: HOME_SVG_ICONS.chevronDown.width,
                        height: HOME_SVG_ICONS.chevronDown.height,
                      },
                      { transform: [{ rotate: activitiesOpen ? '90deg' : '0deg' }] },
                    ]}
                    contentFit="contain"
                  />
                </Pressable>
              </View>

              {/* Activity Action Cards */}
              {activitiesOpen && (
                <View style={styles.activityList}>
                  {/* Talk Together */}
                  <Pressable
                    onPress={() => router.push('/(drawer)/(tabs)/chat')}
                    accessibilityRole="button"
                    accessibilityLabel="Talk Together. A chat whenever you like"
                    style={({ pressed }) => [pressed && styles.pressed]}
                  >
                    <LuminousGlass radius={16} contentStyle={styles.activityRow}>
                      <View style={styles.activityIconBox}>
                        <ExpoImage
                          source={HOME_SVG_ICONS.talkMic.source}
                          style={{
                            width: HOME_SVG_ICONS.talkMic.width,
                            height: HOME_SVG_ICONS.talkMic.height,
                          }}
                          contentFit="contain"
                        />
                      </View>
                      <View style={styles.activityTextCol}>
                        <Text style={styles.activityTitle}>Talk Together</Text>
                        <Text style={styles.activitySub}>A chat whenever you like</Text>
                      </View>
                      <ExpoImage
                        source={HOME_SVG_ICONS.chevronRight.source}
                        style={{
                          width: HOME_SVG_ICONS.chevronRight.width,
                          height: HOME_SVG_ICONS.chevronRight.height,
                        }}
                        contentFit="contain"
                      />
                    </LuminousGlass>
                  </Pressable>

                  {/* Choose a Journey */}
                  <Pressable
                    onPress={() => router.push('/(drawer)/journeys')}
                    accessibilityRole="button"
                    accessibilityLabel="Choose a Journey. Go somewhere beautiful"
                    style={({ pressed }) => [pressed && styles.pressed]}
                  >
                    <LuminousGlass radius={16} contentStyle={styles.activityRow}>
                      <View style={styles.activityEmojiCircle}>
                        <ExpoImage
                          source={HOME_EMOJIS.map}
                          style={{ width: 42, height: 42 }}
                          contentFit="contain"
                        />
                      </View>
                      <View style={styles.activityTextCol}>
                        <Text style={styles.activityTitle}>Choose a Journey</Text>
                        <Text style={styles.activitySub}>Go somewhere beautiful</Text>
                      </View>
                      <ExpoImage
                        source={HOME_SVG_ICONS.chevronRight.source}
                        style={{
                          width: HOME_SVG_ICONS.chevronRight.width,
                          height: HOME_SVG_ICONS.chevronRight.height,
                        }}
                        contentFit="contain"
                      />
                    </LuminousGlass>
                  </Pressable>

                  {/* Quiet Together */}
                  <Pressable
                    onPress={() => router.push('/tools?tab=breathe')}
                    accessibilityRole="button"
                    accessibilityLabel="Quiet Together. Company without words"
                    style={({ pressed }) => [pressed && styles.pressed]}
                  >
                    <LuminousGlass radius={16} contentStyle={styles.activityRow}>
                      <View style={styles.activityEmojiCircle}>
                        <ExpoImage
                          source={HOME_EMOJIS.tea}
                          style={{ width: 42, height: 42 }}
                          contentFit="contain"
                        />
                      </View>
                      <View style={styles.activityTextCol}>
                        <Text style={styles.activityTitle}>Quiet Together</Text>
                        <Text style={styles.activitySub}>Company without words</Text>
                      </View>
                      <ExpoImage
                        source={HOME_SVG_ICONS.chevronRight.source}
                        style={{
                          width: HOME_SVG_ICONS.chevronRight.width,
                          height: HOME_SVG_ICONS.chevronRight.height,
                        }}
                        contentFit="contain"
                      />
                    </LuminousGlass>
                  </Pressable>
                </View>
              )}
            </View>
          </View>

          {/* KINDRED WORLDS Section */}
          <View style={styles.worldsSection}>
            <View style={[styles.worldsHeader, !isWide && styles.worldsHeaderStacked]}>
              <View>
                <Text style={styles.worldsEyebrow}>KINDRED WORLDS</Text>
                <Text style={[styles.worldsTitle, !isWide && styles.worldsTitleMobile]}>
                  A little further from everyday
                </Text>
              </View>

              <Pressable
                onPress={() => router.push('/(drawer)/journeys')}
                accessibilityRole="button"
                accessibilityLabel="View world map"
                style={({ pressed }) => [styles.worldMapBtn, pressed && styles.pressed]}
              >
                <View style={styles.worldMapEmojiAnchor}>
                  <ExpoImage
                    source={HOME_EMOJIS.map}
                    style={{ width: 26, height: 26 }}
                    contentFit="contain"
                  />
                </View>
                <Text style={styles.worldMapText}>View world map</Text>
                <ExpoImage
                  source={HOME_SVG_ICONS.arrowCyan.source}
                  style={{
                    width: HOME_SVG_ICONS.arrowCyan.width,
                    height: HOME_SVG_ICONS.arrowCyan.height,
                  }}
                  contentFit="contain"
                />
              </Pressable>
            </View>

            <View style={[styles.worldsGrid, isWide ? styles.worldsGridWide : styles.worldsGridStacked]}>
              {KINDRED_WORLDS.map((world) => (
                <Pressable
                  key={world.id}
                  disabled={world.id === 'sandy-beach'}
                  accessibilityState={{ disabled: world.id === 'sandy-beach' }}
                  onPress={() => router.push(world.route)}
                  accessibilityRole="button"
                  accessibilityLabel={`${world.title}. ${world.kicker}`}
                  style={({ pressed }) => [
                    styles.worldCard,
                    isWide && styles.worldCardWide,
                    pressed && styles.pressed,
                  ]}
                >
                  <ExpoImage
                    source={world.image}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                  />
                  <LinearGradient
                    colors={['rgba(16, 13, 32, 0)', 'rgba(16, 13, 32, 0.34)', 'rgb(16, 13, 32)']}
                    locations={[0, 0.5, 1]}
                    style={StyleSheet.absoluteFill}
                  />

                  <View style={styles.worldCardInner}>
                    <View style={styles.worldCardTextCol}>
                      <Text style={styles.worldCardKicker}>{world.kicker}</Text>
                      <Text style={styles.worldCardTitle}>{world.title}</Text>
                    </View>

                    <LinearGradient
                      colors={['#46D8FF', '#5678FF', '#8C3AFF']}
                      start={{ x: 0.15, y: 0.1 }}
                      end={{ x: 0.85, y: 0.9 }}
                      style={styles.worldArrowCircle}
                    >
                      <ExpoImage
                        source={HOME_SVG_ICONS.arrowCircle.source}
                        style={{
                          width: HOME_SVG_ICONS.arrowCircle.width,
                          height: HOME_SVG_ICONS.arrowCircle.height,
                        }}
                        contentFit="contain"
                      />
                    </LinearGradient>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerTagline}>Calm. Caring. Connections.</Text>
            <Pressable
              onPress={() => navigation.openDrawer()}
              accessibilityRole="button"
              accessibilityLabel="Prototype Index"
              style={({ pressed }) => [styles.footerLinkBtn, pressed && styles.pressed]}
            >
              <Text style={styles.footerLinkText}>Prototype Index</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Daily Check-In Modal */}
      <Modal
        visible={checkInOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCheckInOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <LuminousGlass
            radius={24}
            showTopLightPass
            style={styles.modalCard}
            contentStyle={styles.modalCardContent}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>How are you, really?</Text>
              <Pressable
                onPress={() => setCheckInOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close check-in"
                style={styles.modalCloseBtn}
              >
                <Text style={styles.modalCloseText}>Close</Text>
              </Pressable>
            </View>
            <Text style={styles.modalSub}>
              Pick the feeling that sits closest right now. No pressure—just noticing.
            </Text>

            <View style={styles.moodGrid}>
              {CHECKIN_MOODS.map((m) => {
                const active = selectedMood === m.value;
                return (
                  <Pressable
                    key={m.label}
                    disabled={checkinBusy || pending.current !== null}
                    onPress={() => setSelectedMood(m.value)}
                    style={[styles.moodChip, active && styles.moodChipActive]}
                  >
                    <Text numberOfLines={1} style={[styles.moodChipLabel, active && styles.moodChipLabelActive]}>
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {!isWebSocketConnected && <Text style={styles.modalSub}>Connect to save your mood. It isn’t saved offline.</Text>}
            {checkinError && <Text accessibilityRole="alert" style={styles.modalSub}>Couldn’t confirm the save. Your selection is still here; retry when connected.</Text>}
            <Text style={styles.modalSub}>Quick check-ins use a default intensity of 3/5. For a custom intensity, use Mood Check-in.</Text>
            <Pressable accessibilityRole="button" disabled={checkinBusy || !ready || !isWebSocketConnected} accessibilityState={{ disabled: checkinBusy || !ready || !isWebSocketConnected, busy: checkinBusy }} onPress={() => void handleConfirmCheckIn()} style={[styles.checkInBtnWrap, (checkinBusy || !ready || !isWebSocketConnected) && {opacity: 0.5}]}>
              <LinearGradient
                colors={SANCTUARY_TOKENS.ctaGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.checkInBtn}
              >
                <Text style={styles.checkInBtnText}>{checkinBusy ? 'Saving…' : checkinError ? 'Retry Save' : 'Save Check-in'}</Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={() => {
                if (inFlight.current) return;
                setCheckInOpen(false);
                router.push('/(drawer)/(tabs)/journal');
              }}
              style={styles.modalSecondaryLink}
            >
              <Text style={styles.modalSecondaryText}>Open Full Journal →</Text>
            </Pressable>
          </LuminousGlass>
        </View>
      </Modal>

      {/* Immersive Sanctuary Full-Screen Modal */}
      <Modal
        visible={immersiveOpen}
        animationType="fade"
        onRequestClose={() => setImmersiveOpen(false)}
      >
        <View style={styles.immersiveRoot}>
          <ExpoImage
            source={SANCTUARY_ARTWORK['companion-cabin'].hero}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
          <LinearGradient
            colors={['rgba(7,14,32,0.45)', 'transparent', 'rgba(7,14,32,0.88)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.immersiveHeader, { paddingTop: insets.top + 16 }]}>
            <View style={styles.sanctuaryStatusPill}>
              <View style={styles.statusDotCore} />
              <Text style={styles.sanctuaryStatusText}>TWILIGHT AT THE CABIN</Text>
            </View>
            <Pressable
              onPress={() => setImmersiveOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="Exit immersive mode"
              style={styles.immersiveClosePill}
            >
              <Text style={styles.immersiveCloseText}>Exit</Text>
            </Pressable>
          </View>
          <View style={[styles.immersiveFooter, { paddingBottom: insets.bottom + 36 }]}>
            <Text style={styles.sanctuaryTitle}>
              At home with {resolvedCompanionName}
              <Text style={styles.cyanBrightAccent}>.</Text>
            </Text>
            <Text style={styles.sanctuaryQuote}>“Take a slow breath. I’m right here.”</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
  },
  auroraGlowTopLeft: {
    position: 'absolute',
    top: -120,
    left: -80,
    width: 460,
    height: 460,
    borderRadius: 230,
    backgroundColor: 'rgba(56, 215, 255, 0.10)',
  },
  auroraGlowTopRight: {
    position: 'absolute',
    top: 40,
    right: -110,
    width: 480,
    height: 480,
    borderRadius: 240,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
  },
  auroraGlowBottom: {
    position: 'absolute',
    bottom: -140,
    alignSelf: 'center',
    width: 560,
    height: 360,
    borderRadius: 280,
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
  },
  headerShell: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    ...Platform.select({
      ios: {
        shadowColor: '#38D7FF',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 20,
      },
      android: {
        elevation: 12,
      },
      web: {
        boxShadow: '0px 6px 28px 0px rgba(56, 215, 255, 0.42)',
      } as any,
    }),
  },
  headerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: SANCTUARY_TOKENS.headerBg,
  },
  headerTopHairline: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    width: undefined,
  },
  headerBottomHairline: {
    width: '100%',
  },
  headerInner: {
    height: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'center',
    width: '100%',
  },
  maxContentWide: {
    maxWidth: 1232,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 28,
  },
  maxContentMobile: {
    width: '100%',
    paddingHorizontal: 16,
  },
  headerGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn48: {
    width: 48,
    height: 48,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
  },
  brandBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.53)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  brandArt: {
    width: 36,
    height: 36,
  },
  brandWordmark: {
    fontFamily: SERIF_FONT,
    fontSize: 27,
    letterSpacing: -0.65,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  brandWordmarkCompact: {
    fontSize: 21,
  },
  cyanAccent: {
    color: SANCTUARY_TOKENS.cyan,
  },
  cyanBrightAccent: {
    color: SANCTUARY_TOKENS.cyanBright,
  },
  sparksPill: {
    height: 48,
  },
  sparksPillCompact: {
    height: 44,
  },
  sparksPillContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
  sparksCount: {
    fontFamily: SANS_FONT,
    fontWeight: '800',
    fontSize: 16,
    color: SANCTUARY_TOKENS.gold,
  },
  sparksLabel: {
    fontFamily: SANS_FONT,
    fontWeight: '800',
    fontSize: 16,
    color: SANCTUARY_TOKENS.gold,
  },
  avatarRing: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(21, 43, 84, 0.7)',
    borderWidth: 1.5,
    borderColor: 'rgba(103, 243, 255, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#52EBFF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.65,
        shadowRadius: 12,
      },
      web: {
        boxShadow: '0px 0px 18px 0px rgba(82, 235, 255, 0.7)',
      } as any,
    }),
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 16,
  },
  greetingRowStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  greetingLeft: {
    flexShrink: 1,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyebrowText: {
    fontFamily: SANS_FONT,
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: 2.2,
    color: SANCTUARY_TOKENS.cyan,
  },
  eyebrowTextMobile: {
    fontSize: 12,
    letterSpacing: 1.5,
    flexShrink: 1,
  },
  welcomeHeading: {
    fontFamily: SERIF_FONT,
    fontSize: 54,
    lineHeight: 60,
    letterSpacing: -1.6,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 6,
  },
  welcomeHeadingMobile: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.9,
  },
  welcomeSubtitle: {
    fontFamily: SANS_FONT,
    fontSize: 15,
    lineHeight: 22,
    color: 'rgba(166, 202, 226, 0.72)',
    marginTop: 6,
  },
  daysPillWrapMobile: {
    alignSelf: 'flex-start',
  },
  daysPill: {
    minHeight: 48,
  },
  daysPillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  daysPillText: {
    fontSize: 15,
    lineHeight: 22,
  },
  daysPillBold: {
    fontFamily: SANS_FONT,
    fontWeight: '700',
    color: SANCTUARY_TOKENS.textPrimary,
  },
  daysPillMuted: {
    fontFamily: SANS_FONT,
    fontWeight: '400',
    color: SANCTUARY_TOKENS.textMuted,
  },
  mainGrid: {
    marginTop: 24,
    gap: 20,
  },
  mainGridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  mainGridStacked: {
    flexDirection: 'column',
  },
  sanctuaryCard: {
    backgroundColor: '#0E1B38',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.glassBorderStrong,
    borderRadius: 28,
    overflow: 'hidden',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#38D7FF',
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.35,
        shadowRadius: 24,
      },
      android: {
        elevation: 10,
      },
      web: {
        boxShadow:
          '0px 0px 32px -6px rgba(56, 215, 255, 0.52), 0px 0px 52px -16px rgba(139, 92, 246, 0.45), 0px 22px 50px -20px rgba(4, 9, 24, 0.92)',
      } as any,
    }),
  },
  sanctuaryCardWide: {
    flex: 1,
    minHeight: 536,
  },
  sanctuaryCardMobile: {
    width: '100%',
    minHeight: 410,
  },
  sparkMote: {
    position: 'absolute',
  },
  cardTopLightWrap: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    zIndex: 5,
  },
  cardTopLightLine: {
    borderRadius: 999,
  },
  sanctuaryInner: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 20,
    zIndex: 2,
  },
  sanctuaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sanctuaryStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(10, 24, 52, 0.87)',
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.6)',
  },
  statusDotWrap: {
    width: 8,
    height: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDotHalo: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(103, 243, 255, 0.33)',
  },
  statusDotCore: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: SANCTUARY_TOKENS.cyanBright,
  },
  sanctuaryStatusText: {
    fontFamily: SANS_FONT,
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 1,
    color: '#E8FAFF',
  },
  circleGlassBtn48: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(10, 24, 52, 0.88)',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.glassBorderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleGlassBtnActive: {
    borderColor: SANCTUARY_TOKENS.cyanBright,
    backgroundColor: 'rgba(20, 56, 108, 0.92)',
  },
  sanctuaryBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  sanctuaryCaptionCol: {
    flex: 1,
  },
  sanctuaryKicker: {
    fontFamily: SANS_FONT,
    fontWeight: '700',
    fontSize: 15,
    color: SANCTUARY_TOKENS.cyanSoft,
    marginBottom: 4,
  },
  sanctuaryTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 46,
    lineHeight: 50,
    letterSpacing: -1.1,
    color: SANCTUARY_TOKENS.textHero,
  },
  sanctuaryTitleMobile: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
  },
  sanctuaryQuote: {
    fontFamily: SANS_FONT,
    fontSize: 15,
    lineHeight: 22,
    color: SANCTUARY_TOKENS.textQuote,
    marginTop: 6,
  },
  sanctuaryControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rightRail: {
    gap: 12,
  },
  rightRailWide: {
    width: 312,
  },
  rightRailMobile: {
    width: '100%',
  },
  checkInCard: {
    width: '100%',
  },
  checkInCardContent: {
    padding: 16,
  },
  checkInTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  checkInTitleCol: {
    flex: 1,
  },
  checkInEmojiAnchor: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  worldMapEmojiAnchor: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  checkInKickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkInKicker: {
    fontFamily: SANS_FONT,
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 0.6,
    color: SANCTUARY_TOKENS.cyan,
  },
  checkInHeading: {
    fontFamily: SERIF_FONT,
    fontSize: 27,
    lineHeight: 34,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 8,
  },
  checkInSub: {
    fontFamily: SANS_FONT,
    fontSize: 15,
    lineHeight: 22,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 8,
  },
  checkInBtnWrap: {
    marginTop: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#52EBFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.45,
        shadowRadius: 14,
      },
      web: {
        boxShadow: '0px 0px 20px 0px rgba(82, 235, 255, 0.55), 0px 6px 20px 0px rgba(168, 85, 247, 0.6)',
      } as any,
    }),
  },
  checkInBtn: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  checkInBtnText: {
    fontFamily: SANS_FONT,
    fontWeight: '800',
    fontSize: 16,
    color: '#FFFFFF',
  },
  togetherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginTop: 2,
  },
  togetherHeading: {
    fontFamily: SERIF_FONT,
    fontSize: 22,
    lineHeight: 30,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  collapseBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityList: {
    gap: 10,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    minHeight: 76,
  },
  activityIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(21, 43, 84, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.34)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityEmojiCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(112, 184, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  activityTextCol: {
    flex: 1,
  },
  activityTitle: {
    fontFamily: SANS_FONT,
    fontWeight: '700',
    fontSize: 17,
    lineHeight: 24,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  activitySub: {
    fontFamily: SANS_FONT,
    fontSize: 14,
    lineHeight: 20,
    color: SANCTUARY_TOKENS.textMuted,
  },
  worldsSection: {
    marginTop: 32,
  },
  worldsHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  worldsHeaderStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  worldsEyebrow: {
    fontFamily: SANS_FONT,
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: 2.2,
    color: SANCTUARY_TOKENS.cyan,
  },
  worldsTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 38,
    lineHeight: 46,
    letterSpacing: -0.9,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 4,
  },
  worldsTitleMobile: {
    fontSize: 27,
    lineHeight: 33,
  },
  worldMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 8,
  },
  worldMapText: {
    fontFamily: SANS_FONT,
    fontWeight: '800',
    fontSize: 16,
    color: SANCTUARY_TOKENS.cyan,
  },
  worldsGrid: {
    marginTop: 16,
    gap: 16,
  },
  worldsGridWide: {
    flexDirection: 'row',
  },
  worldsGridStacked: {
    flexDirection: 'column',
  },
  worldCard: {
    height: 176,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(103, 243, 255, 0.47)',
    overflow: 'hidden',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#38D7FF',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 18,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0px 0px 24px -8px rgba(56, 215, 255, 0.48), 0px 16px 34px -16px rgba(4, 9, 24, 0.88)',
      } as any,
    }),
  },
  worldCardWide: {
    flex: 1,
  },
  worldCardInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    padding: 18,
  },
  worldCardTextCol: {
    flex: 1,
    paddingRight: 12,
  },
  worldCardKicker: {
    fontFamily: SANS_FONT,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.7,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  worldCardTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 27,
    lineHeight: 34,
    color: '#FFFFFF',
    marginTop: 4,
  },
  worldArrowCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    marginTop: 32,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(92, 235, 255, 0.34)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerTagline: {
    fontFamily: SERIF_FONT,
    fontSize: 17,
    color: SANCTUARY_TOKENS.textMuted,
  },
  footerLinkBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  footerLinkText: {
    fontFamily: SANS_FONT,
    fontWeight: '700',
    fontSize: 15,
    color: SANCTUARY_TOKENS.cyan,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.985 }],
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 9, 24, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
  },
  modalCardContent: {
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 24,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  modalCloseBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  modalCloseText: {
    color: SANCTUARY_TOKENS.cyan,
    fontWeight: '700',
    fontSize: 14,
  },
  modalSub: {
    fontSize: 14,
    lineHeight: 20,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 6,
  },
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 18,
  },
  moodChip: {
    width: '31%',
    minHeight: 44,
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.2)',
    backgroundColor: 'rgba(14, 30, 62, 0.6)',
  },
  moodChipActive: {
    borderColor: SANCTUARY_TOKENS.cyanBright,
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
  },
  moodChipEmoji: {
    fontSize: 24,
  },
  moodChipLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 4,
  },
  moodChipLabelActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  modalSecondaryLink: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 8,
  },
  modalSecondaryText: {
    color: SANCTUARY_TOKENS.cyan,
    fontWeight: '700',
    fontSize: 14,
  },
  immersiveRoot: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
    justifyContent: 'space-between',
  },
  immersiveHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  immersiveClosePill: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(10, 24, 52, 0.88)',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.glassBorderStrong,
  },
  immersiveCloseText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  immersiveFooter: {
    paddingHorizontal: 24,
  },
});
