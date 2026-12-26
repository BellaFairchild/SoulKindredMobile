import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path, Defs, LinearGradient as SvgGradient, Stop, Circle } from 'react-native-svg';

import { useQuery } from 'convex/react';
import { useAuth } from '@clerk/clerk-expo';
import { api } from '../../../convex/_generated/api';
import { useAuroraAccountData } from '@/hooks/useAuroraAccountData';
import { AURORA_MOOD_CHART_MAX, recentAuroraMoodPoints } from '@/lib/auroraMood';
import { tabBarScrollPadding } from '@/constants/layout';
import { HOME_EMOJIS, HOME_SVG_ICONS } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuaryTopHeader, SANCTUARY_HEADER_HEIGHT } from '@/components/home/SanctuaryTopHeader';

const WELLNESS_TOOLS = [
  {
    id: 'breathe',
    kicker: 'NERVOUS SYSTEM',
    title: 'Internal Peace',
    subtitle: '4 · 4 · 6 rhythmic breathing',
    icon: 'leaf-outline' as const,
    colors: ['#0D9488', '#22D3EE'] as [string, string],
    route: '/tools?tab=breathe' as const,
  },
  {
    id: 'burn',
    kicker: 'LETTING GO',
    title: 'Worry Fire',
    subtitle: 'Write or speak worries into smoke',
    icon: 'flame-outline' as const,
    colors: ['#EA580C', '#F59E0B'] as [string, string],
    route: '/burn' as const,
  },
  {
    id: 'tap',
    kicker: 'EFT GROUNDING',
    title: 'Anchor Point',
    subtitle: 'Gentle tapping to release tension',
    icon: 'hand-left-outline' as const,
    colors: ['#BE123C', '#F43F5E'] as [string, string],
    route: '/tools?tab=tap' as const,
  },
  {
    id: 'scan',
    kicker: 'PRESENCE',
    title: 'Body Connection',
    subtitle: 'Slow head-to-toe grounding scan',
    icon: 'body-outline' as const,
    colors: ['#6D28D9', '#8B5CF6'] as [string, string],
    route: '/tools?tab=scan' as const,
  },
] as const;

const generateSmoothPath = (data: number[], chartWidth: number, chartHeight: number) => {
  if (!data.length) return { line: '', points: [] as [number, number][] };

  const points: [number, number][] = data.map((val, i) => {
    const x = data.length === 1 ? chartWidth / 2 : 5 + (i / (data.length - 1)) * (chartWidth - 10);
    const clamped = Math.max(0, Math.min(AURORA_MOOD_CHART_MAX, val));
    const y = chartHeight - (clamped / AURORA_MOOD_CHART_MAX) * (chartHeight - 16) - 8;
    return [x, y];
  });

  let d = `M ${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const cp1x = x0 + (x1 - x0) / 2;
    const cp2x = x1 - (x1 - x0) / 2;
    d += ` C ${cp1x},${y0} ${cp2x},${y1} ${x1},${y1}`;
  }

  return { line: d, points };
};

export default function WellnessScreen() {
  const { userId } = useAuth();
  return <AccountWellness key={userId ?? 'signed-out'} />;
}

function AccountWellness() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const { userId, ready, progress, hub } = useAuroraAccountData();
  const moodRows = useQuery(api.reflections.recentMoods, ready ? {} : "skip");
  const daysTogether = progress?.gamificationEnabled === false ? '—' : progress?.lifetimeDays ?? '—';
  const sparks = hub?.wallet.balance ?? '—';
  const keepsakes = hub?.keepsakes.filter(item => item.earned).length ?? '—';
  const moodPoints = useMemo(() => recentAuroraMoodPoints(ready ? (moodRows ?? []).filter(row => row.userId === userId) : []), [ready, moodRows, userId]);
  const chart = useMemo(() => generateSmoothPath(moodPoints.map(m => m.value), 320, 96), [moodPoints]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuaryTopHeader />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + SANCTUARY_HEADER_HEIGHT + (isWide ? 28 : 18),
            paddingBottom: tabBarScrollPadding(insets.bottom),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={isWide ? styles.maxContentWide : styles.maxContentMobile}>
          {/* Header */}
          <View style={styles.headerBlock}>
            <View style={styles.eyebrowRow}>
              <ExpoImage
                source={HOME_SVG_ICONS.heart.source}
                style={{ width: 20, height: 20 }}
                contentFit="contain"
              />
              <Text style={styles.eyebrowText}>WELLNESS & RHYTHM</Text>
            </View>
            <Text style={[styles.pageTitle, !isWide && styles.pageTitleMobile]}>
              A gentle check on your week<Text style={styles.cyanAccent}>.</Text>
            </Text>
            <Text style={styles.pageSub}>
              Every breath, reflection, and quiet pause counts—with zero pressure to be perfect.
            </Text>
          </View>

          {/* Top Row: Emotional Rhythm Chart + Stats Column */}
          <View style={[styles.topGrid, isWide ? styles.topGridWide : styles.topGridStacked]}>
            {/* Emotional Rhythm Chart */}
            <LuminousGlass
              radius={24}
              showTopLightPass
              style={isWide ? styles.chartCardWide : undefined}
              contentStyle={styles.cardPad}
            >
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardKicker}>RECENT SAVED MOODS</Text>
                  <Text style={styles.cardTitle}>How your days have felt</Text>
                </View>
                <Pressable
                  onPress={() => router.push('/(drawer)/mood')}
                  style={({ pressed }) => [styles.smallPillBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.smallPillText}>Log Mood</Text>
                </Pressable>
              </View>

              {!moodPoints.length ? <Text style={styles.cardKicker}>{!ready ? 'Loading your saved moods…' : moodRows === undefined ? 'Loading your saved moods…' : 'Log a mood to see your rhythm here.'}</Text> :
              <View style={styles.chartBody}>
                <View style={styles.yAxis}>
                  <Text style={styles.axisText}>Bright</Text>
                  <Text style={styles.axisText}>Steady</Text>
                  <Text style={styles.axisText}>Heavy</Text>
                </View>
                <View style={styles.graphArea}>
                  <Svg height={106} width="100%" viewBox="0 0 320 106" preserveAspectRatio="none">
                    <Defs>
                      <SvgGradient id="rhythmLine" x1="0" y1="0" x2="100%" y2="0">
                        <Stop offset="0%" stopColor="#5CEBFF" />
                        <Stop offset="55%" stopColor="#6366F1" />
                        <Stop offset="100%" stopColor="#C588FF" />
                      </SvgGradient>
                      <SvgGradient id="rhythmFill" x1="0" y1="0" x2="0" y2="100%">
                        <Stop offset="0%" stopColor="#5CEBFF" stopOpacity="0.28" />
                        <Stop offset="100%" stopColor="#5CEBFF" stopOpacity="0" />
                      </SvgGradient>
                    </Defs>
                    {chart.line ? (
                      <>
                        {chart.points.length > 1 && <Path d={`${chart.line} L 315,106 L 5,106 Z`} fill="url(#rhythmFill)" />}
                        <Path
                          d={chart.line}
                          fill="none"
                          stroke="url(#rhythmLine)"
                          strokeWidth={3.5}
                          strokeLinecap="round"
                        />
                        {chart.points.map(([cx, cy], idx) => (
                          <Circle
                            key={idx}
                            cx={cx}
                            cy={cy}
                            r={idx === chart.points.length - 1 ? 5 : 3.5}
                            fill={idx === chart.points.length - 1 ? '#5CEBFF' : '#F2FAFF'}
                          />
                        ))}
                      </>
                    ) : null}
                  </Svg>
                </View>
              </View>

              }
              {moodPoints.length > 0 && <View style={styles.xAxis}>
                <Text style={styles.axisDay}>{new Date(moodPoints[0].timestamp).toLocaleDateString()}</Text>
                {moodPoints.length > 1 && <Text style={styles.axisDay}>{new Date(moodPoints[moodPoints.length - 1].timestamp).toLocaleDateString()}</Text>}
              </View>}
            </LuminousGlass>

            {/* Right Stats Stack */}
            <View style={[styles.statsCol, isWide ? styles.statsColWide : styles.statsColMobile]}>
              <LuminousGlass radius={24} showTopLightPass contentStyle={styles.statCardContent}>
                <View style={styles.statIconCircle}>
                  <ExpoImage
                    source={HOME_SVG_ICONS.calendar.source}
                    style={{ width: 24, height: 24 }}
                    contentFit="contain"
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.statNumber}>{daysTogether} Days</Text>
                  <Text style={styles.statLabel}>Days Together · Never resets</Text>
                </View>
              </LuminousGlass>

              <LuminousGlass radius={24} contentStyle={styles.statCardContent}>
                <View style={[styles.statIconCircle, styles.statIconGold]}>
                  <ExpoImage
                    source={HOME_EMOJIS.spark}
                    style={{ width: 24, height: 24 }}
                    contentFit="contain"
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.statNumber, { color: SANCTUARY_TOKENS.gold }]}>
                    {sparks} Sparks
                  </Text>
                  <Text style={styles.statLabel}>Earned through mindful presence</Text>
                </View>
              </LuminousGlass>

              <Pressable
                onPress={() => router.push('/(drawer)/journeys')}
                style={({ pressed }) => [pressed && styles.pressed]}
              >
                <LuminousGlass radius={24} contentStyle={styles.statCardContent}>
                  <View style={styles.statIconCircle}>
                    <Ionicons name="book-outline" size={22} color={SANCTUARY_TOKENS.cyan} />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={styles.statNumber}>{keepsakes} Keepsakes</Text>
                    <Text style={styles.statLabel}>Open Journeys →</Text>
                  </View>
                </LuminousGlass>
              </Pressable>
            </View>
          </View>

          {/* Grounding Toolbox Section */}
          <View style={styles.sectionBlock}>
            <Text style={styles.eyebrowText}>SOUL TOOLBOX</Text>
            <Text style={styles.sectionTitle}>Grounding practices</Text>

            <View style={[styles.toolsGrid, isWide ? styles.toolsGridWide : styles.toolsGridMobile]}>
              {WELLNESS_TOOLS.map((tool) => (
                <Pressable
                  key={tool.id}
                  onPress={() => router.push(tool.route)}
                  accessibilityRole="button"
                  accessibilityLabel={`${tool.title}. ${tool.subtitle}`}
                  style={({ pressed }) => [
                    isWide ? styles.toolCardWrapWide : styles.toolCardWrapMobile,
                    pressed && styles.pressed,
                  ]}
                >
                  <LuminousGlass radius={22} showTopLightPass contentStyle={styles.toolCardContent}>
                    <LinearGradient colors={tool.colors} style={styles.toolIconBubble}>
                      <Ionicons name={tool.icon} size={24} color="#FFFFFF" />
                    </LinearGradient>
                    <Text style={styles.toolKicker}>{tool.kicker}</Text>
                    <Text style={styles.toolTitle}>{tool.title}</Text>
                    <Text style={styles.toolSub}>{tool.subtitle}</Text>
                  </LuminousGlass>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Crisis Support Reminder Card */}
          <Pressable
            onPress={() => router.push('/(drawer)/support')}
            accessibilityRole="button"
            accessibilityLabel="Get Help. Free crisis lines including 988."
            style={({ pressed }) => [styles.supportBanner, pressed && styles.pressed]}
          >
            <View style={styles.flex1}>
              <Text style={styles.supportKicker}>ALWAYS FREE · ALWAYS HERE</Text>
              <Text style={styles.supportTitle}>Need a real person right now?</Text>
              <Text style={styles.supportSub}>
                Call or text 988 in the US & Canada, or open Get Help for local lines worldwide.
              </Text>
            </View>
            <View style={styles.supportPill}>
              <Text style={styles.supportPillText}>Get Help →</Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
  },
  flex1: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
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
  headerBlock: {
    marginBottom: 22,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyebrowText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 2,
    color: SANCTUARY_TOKENS.cyan,
  },
  pageTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1.2,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 6,
  },
  pageTitleMobile: {
    fontSize: 31,
    lineHeight: 37,
    letterSpacing: -0.7,
  },
  cyanAccent: {
    color: SANCTUARY_TOKENS.cyan,
  },
  pageSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 22,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 6,
  },
  topGrid: {
    gap: 20,
  },
  topGridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  topGridStacked: {
    flexDirection: 'column',
  },
  chartCardWide: {
    flex: 1,
  },
  cardPad: {
    padding: 20,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1.4,
    color: SANCTUARY_TOKENS.cyan,
  },
  cardTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 25,
    lineHeight: 32,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 4,
  },
  smallPillBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.42)',
    backgroundColor: 'rgba(16, 35, 70, 0.8)',
  },
  smallPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  chartBody: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    gap: 12,
  },
  yAxis: {
    height: 98,
    justifyContent: 'space-between',
  },
  axisText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    fontWeight: '700',
    color: SANCTUARY_TOKENS.textMuted,
  },
  graphArea: {
    flex: 1,
  },
  xAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingLeft: 52,
  },
  axisDay: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 12,
    fontWeight: '700',
    color: SANCTUARY_TOKENS.textMuted,
  },
  axisDayToday: {
    color: SANCTUARY_TOKENS.cyan,
  },
  statsCol: {
    gap: 12,
    justifyContent: 'space-between',
  },
  statsColWide: {
    width: 340,
  },
  statsColMobile: {
    width: '100%',
  },
  statCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  statIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(21, 43, 84, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statIconGold: {
    borderColor: 'rgba(242, 208, 130, 0.45)',
    backgroundColor: 'rgba(242, 208, 130, 0.12)',
  },
  statNumber: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    lineHeight: 28,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  statLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  sectionBlock: {
    marginTop: 32,
  },
  sectionTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 32,
    lineHeight: 38,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 4,
    marginBottom: 16,
  },
  toolsGrid: {
    gap: 16,
  },
  toolsGridWide: {
    flexDirection: 'row',
  },
  toolsGridMobile: {
    flexDirection: 'column',
  },
  toolCardWrapWide: {
    flex: 1,
  },
  toolCardWrapMobile: {
    width: '100%',
  },
  toolCardContent: {
    padding: 18,
  },
  toolIconBubble: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  toolKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.4,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  toolTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    lineHeight: 28,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 4,
  },
  toolSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 4,
  },
  supportBanner: {
    marginTop: 28,
    padding: 20,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(94, 234, 212, 0.4)',
    backgroundColor: 'rgba(10, 40, 48, 0.72)',
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  supportKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.6,
    color: '#5EEAD4',
  },
  supportTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    color: '#F0FDFA',
    marginTop: 4,
  },
  supportSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: '#CCFBF1',
    marginTop: 4,
  },
  supportPill: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0F766E',
    borderWidth: 1,
    borderColor: '#5EEAD4',
  },
  supportPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
