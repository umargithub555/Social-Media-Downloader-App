import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MediaViewerModal } from '@/components/MediaViewerModal';
import { PlatformBadge } from '@/components/PlatformBadge';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { useDownloader } from '@/context/DownloaderContext';
import { getLocalFileExists } from '@/services/downloader';
import { DownloadJob } from '@/types/media';
import { formatBytes, formatRelativeTime } from '@/utils/urlParser';

type FilterType = 'all' | 'video' | 'image' | 'instagram' | 'facebook' | 'tiktok' | 'x';

const FILTERS: { id: FilterType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'video', label: 'Videos' },
  { id: 'image', label: 'Images' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'x', label: 'X' },
];

export default function LibraryScreen() {
  const { history, settings, deleteHistoryItem, clearHistory, showToast } =
    useDownloader();

  const [filter, setFilter] = useState<FilterType>('all');
  const [viewerItem, setViewerItem] = useState<DownloadJob | null>(null);

  const filtered = useMemo(() => {
    return history.filter((item) => {
      if (filter === 'all') return true;
      if (filter === 'video' || filter === 'image') return item.type === filter;
      return item.platform === filter;
    });
  }, [filter, history]);

  const totalSize = useMemo(
    () => history.reduce((sum, item) => sum + (item.fileSize || 0), 0),
    [history]
  );

  const handleQuickShare = async (item: DownloadJob) => {
    if (!item.localUri || !getLocalFileExists(item.localUri)) {
      showToast('File not found in local app storage.', 'error');
      return;
    }
    try {
      await Sharing.shareAsync(item.localUri, {
        mimeType: item.type === 'image' ? 'image/jpeg' : 'video/mp4',
      });
    } catch {
      showToast('Unable to share file.', 'error');
    }
  };

  const confirmClear = () => {
    if (history.length === 0) return;
    Alert.alert(
      'Clear Library',
      'Clear download history? Files already saved to your Gallery will remain in your phone Gallery.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear History Only',
          onPress: () => clearHistory(false),
        },
        {
          text: 'Clear & Delete Local Copies',
          style: 'destructive',
          onPress: () => clearHistory(true),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Library</Text>
          <Text style={styles.subtitle}>
            {history.length} saved • {formatBytes(totalSize)} local
          </Text>
        </View>
        {history.length > 0 && (
          <Pressable onPress={confirmClear} style={styles.clearBtn}>
            <Ionicons name="trash-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.clearBtnText}>Clear</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.filterBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterBar}
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => setFilter(f.id)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.gridContent}
        columnWrapperStyle={styles.gridRow}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIconWrap}>
              <Ionicons
                name="cloud-download-outline"
                size={38}
                color={COLORS.textMuted}
              />
            </View>
            <Text style={styles.emptyTitle}>No Downloads Yet</Text>
            <Text style={styles.emptySub}>
              Paste a link or share from Instagram, Facebook, TikTok, or X to see
              your saved videos and photos here.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => setViewerItem(item)}
            style={styles.card}
          >
            <View style={styles.thumbContainer}>
              {item.thumbnail || item.localUri ? (
                <Image
                  source={{ uri: item.thumbnail || item.localUri }}
                  style={styles.thumb}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.thumbFallback}>
                  <Ionicons
                    name={item.type === 'video' ? 'videocam' : 'image'}
                    size={30}
                    color={COLORS.textMuted}
                  />
                </View>
              )}

              <LinearGradient
                colors={['rgba(0,0,0,0.45)', 'transparent', 'rgba(0,0,0,0.82)']}
                style={styles.thumbOverlay}
              >
                <View style={styles.cardTopRow}>
                  <PlatformBadge platform={item.platform} compact />
                  <View style={styles.qualityPill}>
                    <Text style={styles.qualityText}>{item.quality}</Text>
                  </View>
                </View>

                {item.type === 'video' && (
                  <View style={styles.centerPlay}>
                    <Ionicons name="play" size={20} color="#FFFFFF" />
                  </View>
                )}

                <View style={styles.cardBottomMeta}>
                  <Text style={styles.sizeText}>
                    {formatBytes(item.fileSize)}
                  </Text>
                  {item.savedToGallery && (
                    <Ionicons
                      name="checkmark-circle"
                      size={15}
                      color={COLORS.success}
                    />
                  )}
                </View>
              </LinearGradient>
            </View>

            <View style={styles.cardFooter}>
              <View style={styles.cardTextCol}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.cardTime}>
                  {formatRelativeTime(item.createdAt)}
                </Text>
              </View>
              <Pressable
                onPress={() => handleQuickShare(item)}
                style={styles.shareSmallBtn}
                hitSlop={8}
              >
                <Ionicons
                  name="share-social-outline"
                  size={16}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            </View>
          </Pressable>
        )}
      />

      <MediaViewerModal
        item={viewerItem}
        albumName={settings.albumName}
        onClose={() => setViewerItem(null)}
        onDelete={(id) => deleteHistoryItem(id, true)}
        onToast={showToast}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  clearBtnText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  filterBarWrap: {
    paddingVertical: 6,
  },
  filterBar: {
    paddingHorizontal: SPACING.md,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  gridContent: {
    padding: SPACING.md,
    paddingBottom: 40,
    gap: 12,
  },
  gridRow: {
    gap: 12,
  },
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  thumbContainer: {
    aspectRatio: 0.85,
    backgroundColor: COLORS.bgElevated,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'space-between',
    padding: 8,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  qualityPill: {
    backgroundColor: 'rgba(0,0,0,0.62)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  qualityText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  centerPlay: {
    alignSelf: 'center',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBottomMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sizeText: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '700',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    gap: 6,
  },
  cardTextCol: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 12.5,
    fontWeight: '600',
  },
  cardTime: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  shareSmallBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
  },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
});
