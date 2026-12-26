import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { ARTWORK_ONLY_WORLDS, SANCTUARY_ARTWORK, type SanctuaryArtworkId } from '@/sanctuary/sanctuaryArtwork';
import { useAppStore } from '@/state/store';
import { HOME_IMAGES, HOME_EMOJIS, HOME_SVG_ICONS } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuaryTopHeader, SANCTUARY_HEADER_HEIGHT } from '@/components/home/SanctuaryTopHeader';

const CATEGORIES = ['All Worlds', 'Sanctuary', 'Water', 'Fireside', 'Nature'] as const;

const WORLD_CATALOG = [
  {
    id: 'cabin',
    kicker: 'YOUR SANCTUARY · DEFAULT',
    title: 'Twilight at the Cabin',
    subtitle: 'Warm hearth, lake twilight, and quiet company with Aria.',
    category: 'Sanctuary',
    artworkId: 'companion-cabin',
    sparkCost: 0,
    route: '/(drawer)/(tabs)' as const,
  },
  {
    id: 'reflection-lake',
    kicker: 'STILL WATER · REFLECTION',
    title: 'Reflection Lake',
    subtitle: 'Clear alpine water for unhurried journaling and perspective.',
    category: 'Water',
    artworkId: 'reflection-lake',
    sparkCost: 0,
    route: { pathname: '/(drawer)/journeys', params: { destination: 'reflection_lake' } } as const,
  },
  {
    id: 'worry-fire',
    kicker: 'FIRESIDE · LETTING GO',
    title: 'Worry Fire',
    subtitle: 'Release heavy thoughts into soft embers under a twilight sky.',
    category: 'Fireside',
    artworkId: 'worry-fire',
    sparkCost: 0,
    route: { pathname: '/(drawer)/journeys', params: { destination: 'worry_fire' } } as const,
  },
  {
    id: 'sandy-beach',
    kicker: 'OCEAN AIR · EXPLORATION',
    title: 'Sandy Beach Walk',
    subtitle: 'Sunset shoreline and gentle waves for breathing and resetting.',
    category: 'Water',
    image: HOME_IMAGES.worldSandyBeach,
    sparkCost: 0,
    route: '/tools?tab=breathe' as const,
  },
] as const;

export default function KindredWorldsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const currentSceneId = useAppStore((s) => s.currentSceneId);
  const setCurrentSceneId = useAppStore((s) => s.setCurrentSceneId);
  const [artworkPreview, setArtworkPreview] = useState<{ id: SanctuaryArtworkId; title: string } | null>(null);
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]>('All Worlds');

  const filteredWorlds =
    activeCategory === 'All Worlds'
      ? WORLD_CATALOG
      : WORLD_CATALOG.filter((w) => w.category === activeCategory);

  const filteredArtwork = ARTWORK_ONLY_WORLDS.filter(
    (world) => activeCategory === 'All Worlds' || world.category === activeCategory,
  );

  const handleEnterWorld = (world: (typeof WORLD_CATALOG)[number]) => {
    setCurrentSceneId(world.id);
    router.push(world.route);
  };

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
            paddingBottom: insets.bottom + 48,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={isWide ? styles.maxContentWide : styles.maxContentMobile}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <View style={styles.eyebrowRow}>
                <ExpoImage source={HOME_EMOJIS.map} style={{ width: 24, height: 24 }} contentFit="contain" />
                <Text style={styles.eyebrowText}>KINDRED WORLDS · WORLD MAP</Text>
              </View>
              <Text style={[styles.pageTitle, !isWide && styles.pageTitleMobile]}>
                A little further from everyday<Text style={styles.cyanAccent}>.</Text>
              </Text>
              <Text style={styles.pageSub}>
                Choose a serene place to meet your companion—each world sets its own calm rhythm.
              </Text>
            </View>
          </View>

          {/* Category Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRow}
          >
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setActiveCategory(cat)}
                  style={[styles.categoryChip, active && styles.categoryChipActive]}
                >
                  <Text style={[styles.categoryText, active && styles.categoryTextActive]}>
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Worlds Grid */}
          <View style={[styles.grid, isWide ? styles.gridWide : styles.gridMobile]}>
            {filteredWorlds.map((world) => {
              const isEquipped = currentSceneId === world.id;
              const artworkId = 'artworkId' in world ? world.artworkId : undefined;
              const artwork = artworkId ? SANCTUARY_ARTWORK[artworkId] : undefined;
              return (
                <View key={world.id} style={isWide ? styles.worldCardWide : styles.fullWidth}>
                  <Pressable
                    onPress={() => handleEnterWorld(world)}
                    accessibilityRole="button"
                    accessibilityLabel={`${world.title}. ${world.subtitle}`}
                    style={({ pressed }) => [
                      styles.worldCard,
                      !isWide && artwork && styles.artCardMobile,
                      pressed && styles.pressed,
                    ]}
                  >
                    <ExpoImage
                      source={'image' in world ? world.image : isWide ? artwork?.desktop : artwork?.mobile}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                    />
                    <LinearGradient
                      colors={['rgba(10, 14, 34, 0.15)', 'rgba(10, 14, 34, 0.45)', 'rgb(12, 13, 30)']}
                      locations={[0, 0.5, 1]}
                      style={StyleSheet.absoluteFill}
                    />

                    <View style={styles.cardTopRow}>
                      <View style={styles.statusPill}>
                        <Text style={styles.statusPillText}>
                          {isEquipped ? 'CURRENT SANCTUARY' : 'OPEN TO VISIT'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardBottomRow}>
                      <View style={styles.cardTextCol}>
                        <Text style={styles.cardKicker}>{world.kicker}</Text>
                        <Text style={styles.cardTitle}>{world.title}</Text>
                        <Text style={styles.cardSub} numberOfLines={2}>
                          {world.subtitle}
                        </Text>
                      </View>

                      <LinearGradient
                        colors={['#46D8FF', '#5678FF', '#8C3AFF']}
                        start={{ x: 0.15, y: 0.1 }}
                        end={{ x: 0.85, y: 0.9 }}
                        style={styles.arrowCircle}
                      >
                        <ExpoImage
                          source={HOME_SVG_ICONS.arrowCircle.source}
                          style={{ width: 21, height: 21 }}
                          contentFit="contain"
                        />
                      </LinearGradient>
                    </View>
                  </Pressable>
                  {!!artworkId && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`View ${world.title} artwork`}
                      onPress={() => setArtworkPreview({ id: artworkId, title: world.title })}
                      style={({ pressed }) => [styles.artworkLink, pressed && styles.pressed]}
                    >
                      <Text style={styles.artworkLinkText}>View artwork</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>

          {filteredArtwork.length > 0 && (
            <View style={styles.artworkSection}>
              <Text accessibilityRole="header" style={[styles.pageTitle, styles.pageTitleMobile]}>Sanctuary artwork</Text>
              <Text style={styles.pageSub}>Concept artwork. These designs are not yet explorable in live 3D.</Text>
              <View style={[styles.grid, isWide ? styles.gridWide : styles.gridMobile]}>
                {filteredArtwork.map((world) => (
                  <Pressable
                    key={world.id}
                    accessibilityRole="button"
                    accessibilityLabel={`View ${world.title} concept artwork. ${world.subtitle}`}
                    onPress={() => setArtworkPreview({ id: world.id, title: world.title })}
                    style={({ pressed }) => [
                      styles.worldCard,
                      isWide ? styles.worldCardWide : styles.artCardMobile,
                      pressed && styles.pressed,
                    ]}
                  >
                    <ExpoImage
                      source={isWide ? SANCTUARY_ARTWORK[world.id].desktop : SANCTUARY_ARTWORK[world.id].mobile}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                    />
                    <LinearGradient
                      colors={['rgba(10, 14, 34, 0.15)', 'rgba(10, 14, 34, 0.38)', 'rgb(12, 13, 30)']}
                      locations={[0, 0.5, 1]}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.cardTopRow}>
                      <View style={styles.statusPill}><Text style={styles.statusPillText}>ARTWORK ONLY</Text></View>
                    </View>
                    <View style={styles.cardTextColPreview}>
                      <Text style={styles.cardTitle}>{world.title}</Text>
                      <Text style={styles.cardSub}>{world.subtitle}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Upcoming Boutique Teaser */}
          <LuminousGlass radius={22} style={styles.teaserCard} contentStyle={styles.teaserContent}>
            <View style={styles.flex1}>
              <Text style={styles.teaserKicker}>KINDRED BOUTIQUE · COMING NEXT</Text>
              <Text style={styles.teaserTitle}>Unlock seasonal sanctuaries with Kindred Sparks</Text>
              <Text style={styles.teaserSub}>
                Starry Night Sky, Zen Garden, Moonlit Lake Dock, and Celestial Observatory—always previewable, never randomized.
              </Text>
            </View>
          </LuminousGlass>
        </View>
      </ScrollView>
      {artworkPreview && (
        <Modal visible animationType="none" onRequestClose={() => setArtworkPreview(null)}>
          <View accessibilityViewIsModal style={[styles.previewRoot, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.previewHeader}>
              <Text accessibilityRole="header" style={styles.previewTitle}>{artworkPreview.title}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close artwork" onPress={() => setArtworkPreview(null)} style={styles.artworkLink}>
                <Text style={styles.artworkLinkText}>Close</Text>
              </Pressable>
            </View>
            <ExpoImage
              source={SANCTUARY_ARTWORK[artworkPreview.id].hero}
              accessibilityLabel={SANCTUARY_ARTWORK[artworkPreview.id].description}
              accessible
              accessibilityRole="image"
              style={styles.previewImage}
              contentFit="contain"
            />
            <Text style={styles.pageSub}>Illustrated preview, not an in-app screenshot.</Text>
          </View>
        </Modal>
      )}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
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
  categoryRow: {
    gap: 10,
    paddingVertical: 20,
  },
  categoryChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
    backgroundColor: 'rgba(12, 26, 54, 0.7)',
  },
  categoryChipActive: {
    borderColor: SANCTUARY_TOKENS.cyanBright,
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
  },
  categoryText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 14,
    color: SANCTUARY_TOKENS.textMuted,
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  grid: {
    gap: 20,
  },
  gridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridMobile: {
    flexDirection: 'column',
  },
  worldCard: {
    height: 260,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: 'rgba(103, 243, 255, 0.5)',
    overflow: 'hidden',
    justifyContent: 'space-between',
    padding: 20,
  },
  worldCardWide: {
    width: '48.8%',
  },
  fullWidth: { width: '100%' },
  artCardMobile: { height: undefined, aspectRatio: 4 / 5, maxHeight: 480 },
  artworkSection: { marginTop: 24, gap: 12 },
  artworkLink: {
    alignSelf: 'flex-start', minHeight: 48, paddingHorizontal: 14, justifyContent: 'center',
  },
  artworkLinkText: { color: SANCTUARY_TOKENS.cyanSoft, fontSize: 14, fontWeight: '700' },
  cardTextColPreview: { alignSelf: 'stretch' },
  previewRoot: { flex: 1, paddingHorizontal: 16, gap: 12, backgroundColor: SANCTUARY_TOKENS.bgBase },
  previewHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  previewTitle: { flex: 1, color: SANCTUARY_TOKENS.textPrimary, fontSize: 24, fontFamily: SANCTUARY_FONTS.serif },
  previewImage: { flex: 1, width: '100%' },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(10, 24, 52, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(103, 243, 255, 0.5)',
  },
  statusPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.2,
    color: '#E8FAFF',
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardTextCol: {
    flex: 1,
  },
  cardKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1.1,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  cardTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 28,
    lineHeight: 34,
    color: '#FFFFFF',
    marginTop: 4,
  },
  cardSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 20,
    color: SANCTUARY_TOKENS.textQuote,
    marginTop: 4,
  },
  arrowCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  teaserCard: {
    marginTop: 24,
  },
  teaserContent: {
    padding: 20,
  },
  teaserKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1.5,
    color: SANCTUARY_TOKENS.gold,
  },
  teaserTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 4,
  },
  teaserSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 20,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 4,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
