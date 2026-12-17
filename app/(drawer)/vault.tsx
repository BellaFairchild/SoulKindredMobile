import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useAppStore, VaultItem } from '@/state/store';
import { useSubscription } from '@/context/SubscriptionContext';
import { HOME_SVG_ICONS } from '@/components/home/SanctuaryAssets';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuaryTopHeader, SANCTUARY_HEADER_HEIGHT } from '@/components/home/SanctuaryTopHeader';

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

type VaultFilter = 'all' | 'journal' | 'media';

export default function VaultScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;
  const isTablet = width >= 640;

  const { isPremium } = useSubscription();
  const vaultItems = useAppStore((s) => s.vaultItems);
  const removeFromVault = useAppStore((s) => s.removeFromVault);

  const [filter, setFilter] = useState<VaultFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<VaultItem | null>(null);

  const counts = useMemo(
    () => ({
      all: vaultItems.length,
      journal: vaultItems.filter((i) => i.type === 'journal').length,
      media: vaultItems.filter((i) => ['meme', 'sticker', 'audio', 'link'].includes(i.type)).length,
    }),
    [vaultItems]
  );

  const filteredItems = useMemo(() => {
    const byTab =
      filter === 'all'
        ? vaultItems
        : filter === 'journal'
          ? vaultItems.filter((i) => i.type === 'journal')
          : vaultItems.filter((i) => ['meme', 'sticker', 'audio', 'link'].includes(i.type));

    const q = searchQuery.trim().toLowerCase();
    if (!q) return byTab;

    return byTab.filter((item) => {
      const haystack = [
        item.title,
        item.content ?? '',
        item.mood ?? '',
        ...(item.tags ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [vaultItems, filter, searchQuery]);

  const displayItems = useMemo(() => {
    if (isPremium) return filteredItems;
    return filteredItems.slice(0, 7);
  }, [filteredItems, isPremium]);

  const archivedCount = Math.max(0, filteredItems.length - displayItems.length);

  const handleDeleteSelected = () => {
    if (!selectedItem) return;
    Alert.alert(
      'Remove from Soul Vault?',
      'This keepsake will be removed from your local vault.',
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            removeFromVault(selectedItem.id);
            setSelectedItem(null);
          },
        },
      ]
    );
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
          {/* Header Row */}
          <View style={[styles.headerRow, !isWide && styles.headerRowStacked]}>
            <View style={styles.flex1}>
              <View style={styles.eyebrowRow}>
                <ExpoImage
                  source={HOME_SVG_ICONS.moon.source}
                  style={{ width: 20, height: 20 }}
                  contentFit="contain"
                />
                <Text style={styles.eyebrowText}>PRIVATE ARCHIVE · KEEPSAKES</Text>
              </View>
              <Text style={[styles.pageTitle, !isWide && styles.pageTitleMobile]}>
                Soul Vault<Text style={styles.cyanAccent}>.</Text>
              </Text>
              <Text style={styles.pageSub}>
                Every quiet reflection, gratitude, and keepsake you’ve saved—held safely for you.
              </Text>
            </View>

            <Pressable
              onPress={() => router.push('/(drawer)/(tabs)/journal')}
              accessibilityRole="button"
              accessibilityLabel="Write a new reflection"
              style={({ pressed }) => [styles.newBtnWrap, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={SANCTUARY_TOKENS.ctaGradient}
                locations={[0.06, 0.48, 0.94]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.newBtn}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
                <Text style={styles.newBtnText}>New Reflection</Text>
              </LinearGradient>
            </Pressable>
          </View>

          {/* Search + Filter Toolbar */}
          <View style={[styles.toolbar, isWide ? styles.toolbarWide : styles.toolbarStacked]}>
            <LuminousGlass radius={16} style={styles.searchShell} contentStyle={styles.searchRow}>
              <Ionicons name="search-outline" size={18} color={SANCTUARY_TOKENS.cyanSoft} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search reflections, moods, or #tags..."
                placeholderTextColor="rgba(166, 202, 226, 0.5)"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={SANCTUARY_TOKENS.textMuted} />
                </Pressable>
              )}
            </LuminousGlass>

            <View style={styles.filterRow}>
              <FilterPill
                label={`All (${counts.all})`}
                active={filter === 'all'}
                onPress={() => setFilter('all')}
              />
              <FilterPill
                label={`Reflections (${counts.journal})`}
                active={filter === 'journal'}
                onPress={() => setFilter('journal')}
              />
              <FilterPill
                label={`Keepsakes (${counts.media})`}
                active={filter === 'media'}
                onPress={() => setFilter('media')}
              />
            </View>
          </View>

          {/* Vault Items Grid or Empty State */}
          {displayItems.length === 0 ? (
            <LuminousGlass radius={24} showTopLightPass style={styles.emptyCard} contentStyle={styles.emptyContent}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="file-tray-outline" size={32} color={SANCTUARY_TOKENS.cyan} />
              </View>
              <Text style={styles.emptyTitle}>
                {searchQuery.trim() ? 'No matching keepsakes' : 'Your vault is quiet right now'}
              </Text>
              <Text style={styles.emptySub}>
                {searchQuery.trim()
                  ? 'Try another word, mood, or tag.'
                  : 'Reflections and daily keepsakes you save will gently gather here.'}
              </Text>
            </LuminousGlass>
          ) : (
            <View style={[styles.grid, isWide ? styles.grid3 : isTablet ? styles.grid2 : styles.grid1]}>
              {displayItems.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => setSelectedItem(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}. ${formatDate(item.date)}`}
                  style={({ pressed }) => [
                    isWide ? styles.cardCol3 : isTablet ? styles.cardCol2 : styles.cardCol1,
                    pressed && styles.pressed,
                  ]}
                >
                  <LuminousGlass radius={22} showTopLightPass contentStyle={styles.vaultCardContent}>
                    <View style={styles.cardMetaRow}>
                      <Text style={styles.cardDate}>{formatDate(item.date)}</Text>
                      {item.mood ? (
                        <View style={styles.moodBadge}>
                          <Text style={styles.moodBadgeText}>{item.mood}</Text>
                        </View>
                      ) : (
                        <View style={styles.typeBadge}>
                          <Ionicons
                            name={item.type === 'audio' ? 'musical-notes-outline' : 'sparkles-outline'}
                            size={12}
                            color={SANCTUARY_TOKENS.cyanSoft}
                          />
                          <Text style={styles.typeBadgeText}>{item.type}</Text>
                        </View>
                      )}
                    </View>

                    {item.type !== 'journal' && item.mediaUrl && (
                      <View style={styles.mediaThumbWrap}>
                        <ExpoImage
                          source={{ uri: item.mediaUrl }}
                          style={styles.mediaThumb}
                          contentFit="cover"
                        />
                      </View>
                    )}

                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {item.title}
                    </Text>

                    {item.content && (
                      <Text style={styles.cardBody} numberOfLines={4}>
                        {item.content}
                      </Text>
                    )}

                    {item.tags && item.tags.length > 0 && (
                      <View style={styles.tagsRow}>
                        {item.tags.slice(0, 3).map((tag, i) => (
                          <View key={`${tag}-${i}`} style={styles.tagPill}>
                            <Text style={styles.tagPillText}>{tag}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </LuminousGlass>
                </Pressable>
              ))}
            </View>
          )}

          {/* Respectful Archive Banner (Never Deletes User Data) */}
          {!isPremium && archivedCount > 0 && (
            <Pressable
              onPress={() => router.push('/paywall')}
              style={({ pressed }) => [styles.archiveWrap, pressed && styles.pressed]}
            >
              <LuminousGlass radius={22} showTopLightPass contentStyle={styles.archiveContent}>
                <View style={styles.archiveIcon}>
                  <Ionicons name="library-outline" size={24} color={SANCTUARY_TOKENS.cyan} />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.archiveTitle}>
                    {archivedCount} earlier {archivedCount === 1 ? 'keepsake' : 'keepsakes'} safely archived
                  </Text>
                  <Text style={styles.archiveSub}>
                    Your entries are never deleted. Explore Soul Plus to browse your full searchable archive anytime.
                  </Text>
                </View>
                <Text style={styles.archiveCta}>View Plans →</Text>
              </LuminousGlass>
            </Pressable>
          )}
        </View>
      </ScrollView>

      {/* Keepsake Full Reader Modal */}
      <Modal
        visible={!!selectedItem}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedItem(null)}
      >
        <View style={styles.modalBackdrop}>
          {selectedItem && (
            <LuminousGlass
              radius={26}
              showTopLightPass
              style={styles.modalCard}
              contentStyle={styles.modalContent}
            >
              <View style={styles.modalTopRow}>
                <Text style={styles.cardDate}>{formatDate(selectedItem.date)}</Text>
                <Pressable onPress={() => setSelectedItem(null)} hitSlop={10}>
                  <Text style={styles.modalCloseText}>Close</Text>
                </Pressable>
              </View>

              {selectedItem.type !== 'journal' && selectedItem.mediaUrl && (
                <View style={styles.modalMediaWrap}>
                  <ExpoImage
                    source={{ uri: selectedItem.mediaUrl }}
                    style={styles.mediaThumb}
                    contentFit="cover"
                  />
                </View>
              )}

              <Text style={styles.modalTitle}>{selectedItem.title}</Text>

              {selectedItem.mood && (
                <View style={[styles.moodBadge, { alignSelf: 'flex-start', marginTop: 8 }]}>
                  <Text style={styles.moodBadgeText}>Felt {selectedItem.mood}</Text>
                </View>
              )}

              {selectedItem.content && (
                <ScrollView style={styles.modalBodyScroll} showsVerticalScrollIndicator={false}>
                  <Text style={styles.modalBody}>{selectedItem.content}</Text>
                </ScrollView>
              )}

              {selectedItem.tags && selectedItem.tags.length > 0 && (
                <View style={[styles.tagsRow, { marginTop: 14 }]}>
                  {selectedItem.tags.map((tag, i) => (
                    <View key={`${tag}-${i}`} style={styles.tagPill}>
                      <Text style={styles.tagPillText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.modalFooter}>
                <Pressable
                  onPress={handleDeleteSelected}
                  style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
                >
                  <Ionicons name="trash-outline" size={16} color="#FDA4AF" />
                  <Text style={styles.deleteBtnText}>Remove</Text>
                </Pressable>
              </View>
            </LuminousGlass>
          )}
        </View>
      </Modal>
    </View>
  );
}

function FilterPill({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      style={[styles.filterPill, active && styles.filterPillActive]}
    >
      <Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text>
    </Pressable>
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
    gap: 16,
  },
  headerRowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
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
    fontSize: 46,
    lineHeight: 52,
    letterSpacing: -1.3,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 6,
  },
  pageTitleMobile: {
    fontSize: 32,
    lineHeight: 38,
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
  newBtnWrap: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
    overflow: 'hidden',
  },
  newBtn: {
    height: 46,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  newBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: '#FFFFFF',
  },
  toolbar: {
    marginTop: 22,
    gap: 14,
  },
  toolbarWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toolbarStacked: {
    flexDirection: 'column',
  },
  searchShell: {
    flex: 1,
    maxWidth: 440,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    color: SANCTUARY_TOKENS.textPrimary,
    paddingVertical: 10,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.25)',
    backgroundColor: 'rgba(12, 26, 54, 0.68)',
  },
  filterPillActive: {
    borderColor: SANCTUARY_TOKENS.cyanBright,
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
  },
  filterText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: SANCTUARY_TOKENS.textMuted,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  emptyCard: {
    marginTop: 28,
  },
  emptyContent: {
    padding: 40,
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 24,
    color: SANCTUARY_TOKENS.textPrimary,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
    marginTop: 6,
  },
  grid: {
    marginTop: 22,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  grid3: {},
  grid2: {},
  grid1: {},
  cardCol3: {
    width: '32%',
  },
  cardCol2: {
    width: '48.5%',
  },
  cardCol1: {
    width: '100%',
  },
  vaultCardContent: {
    padding: 18,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  cardDate: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.6,
    color: SANCTUARY_TOKENS.textMuted,
    textTransform: 'uppercase',
  },
  moodBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(197, 136, 255, 0.45)',
  },
  moodBadgeText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    color: '#E9D5FF',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.35)',
  },
  typeBadgeText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    textTransform: 'uppercase',
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  mediaThumbWrap: {
    height: 138,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.2)',
  },
  mediaThumb: {
    width: '100%',
    height: '100%',
  },
  cardTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 21,
    lineHeight: 27,
    color: SANCTUARY_TOKENS.textPrimary,
    marginBottom: 6,
  },
  cardBody: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textMuted,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  tagPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(16, 35, 70, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.22)',
  },
  tagPillText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 11,
    color: SANCTUARY_TOKENS.cyanSoft,
  },
  archiveWrap: {
    marginTop: 24,
  },
  archiveContent: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  archiveIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.36)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  archiveTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 20,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  archiveSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: SANCTUARY_TOKENS.textMuted,
    marginTop: 2,
  },
  archiveCta: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.cyan,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 8, 22, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '85%',
  },
  modalContent: {
    padding: 24,
  },
  modalTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalCloseText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 14,
    color: SANCTUARY_TOKENS.cyan,
  },
  modalMediaWrap: {
    height: 190,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 14,
  },
  modalTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 28,
    lineHeight: 34,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  modalBodyScroll: {
    maxHeight: 240,
    marginTop: 14,
  },
  modalBody: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 24,
    color: SANCTUARY_TOKENS.textQuote,
  },
  modalFooter: {
    marginTop: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(92, 235, 255, 0.18)',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: 'rgba(244, 63, 94, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(253, 164, 175, 0.32)',
  },
  deleteBtnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 13,
    color: '#FDA4AF',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
