import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  AppStateStatus,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActiveDownloadCard } from '@/components/ActiveDownloadCard';
import { MediaViewerModal } from '@/components/MediaViewerModal';
import {
  PlatformBadge,
  PlatformIconCircle,
} from '@/components/PlatformBadge';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { useDownloader } from '@/context/DownloaderContext';
import { DownloadJob, Platform } from '@/types/media';
import {
  detectPlatform,
  extractUrlFromText,
  getPlatformLabel,
  isSupportedSocialUrl,
} from '@/utils/urlParser';

const PLATFORMS: { id: Platform; title: string; subtitle: string }[] = [
  { id: 'instagram', title: 'Instagram', subtitle: 'Reels, Posts & Carousels' },
  { id: 'facebook', title: 'Facebook', subtitle: 'Reels, Watch & Photos' },
  { id: 'tiktok', title: 'TikTok', subtitle: 'HD No Watermark & Slides' },
  { id: 'x', title: 'X (Twitter)', subtitle: 'HD Videos, GIFs & Photos' },
];

export default function HomeScreen() {
  const router = useRouter();
  const {
    settings,
    activeJobs,
    history,
    isResolving,
    processUrl,
    cancelJob,
    retryJob,
    dismissJob,
    deleteHistoryItem,
    updateSettings,
    showToast,
  } = useDownloader();

  const [urlInput, setUrlInput] = useState('');
  const [clipboardSuggestion, setClipboardSuggestion] = useState<{
    url: string;
    platform: Platform;
  } | null>(null);
  const [viewerItem, setViewerItem] = useState<DownloadJob | null>(null);

  const dismissedClipboardRef = useRef<string | null>(null);
  const lastInputLengthRef = useRef<number>(0);

  const checkClipboard = useCallback(async () => {
    if (!settings.autoDetectClipboard) {
      setClipboardSuggestion(null);
      return;
    }
    try {
      const text = await Clipboard.getStringAsync();
      if (!text) return;
      const extracted = extractUrlFromText(text);
      if (
        extracted &&
        isSupportedSocialUrl(extracted) &&
        extracted !== dismissedClipboardRef.current
      ) {
        setClipboardSuggestion({
          url: extracted,
          platform: detectPlatform(extracted),
        });
      }
    } catch {
      // Clipboard access not ready
    }
  }, [settings.autoDetectClipboard]);

  useEffect(() => {
    checkClipboard();
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        checkClipboard();
      }
    });
    return () => sub.remove();
  }, [checkClipboard]);

  const handleSubmit = async (raw?: string, forcePicker = false) => {
    Keyboard.dismiss();
    let target = (raw ?? urlInput).trim();

    if (!target) {
      const clipText = await Clipboard.getStringAsync().catch(() => '');
      if (!clipText.trim()) {
        showToast('Clipboard is empty — copy a social link first.', 'info');
        return;
      }
      target = clipText.trim();
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setUrlInput('');
    lastInputLengthRef.current = 0;

    if (clipboardSuggestion && target.includes(clipboardSuggestion.url)) {
      dismissedClipboardRef.current = clipboardSuggestion.url;
      setClipboardSuggestion(null);
    }

    await processUrl(target, { forcePicker });
  };

  const handleInputChange = (nextText: string) => {
    const prevLen = lastInputLengthRef.current;
    lastInputLengthRef.current = nextText.length;
    setUrlInput(nextText);

    // Detect direct paste into the input box -> instant download if enabled!
    const delta = nextText.length - prevLen;
    if (
      settings.autoDownload &&
      delta >= 15 &&
      isSupportedSocialUrl(nextText)
    ) {
      handleSubmit(nextText, false);
    }
  };

  const detectedInputPlatform = urlInput.trim()
    ? detectPlatform(extractUrlFromText(urlInput) || urlInput)
    : 'unknown';

  const hasVercelBackend = Boolean(settings.apiBaseUrl.trim());
  const recentItems = history.slice(0, 6);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>SM Downloader</Text>
            <Pressable
              onPress={() => router.navigate('/settings')}
              style={styles.backendStatusRow}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: hasVercelBackend
                      ? COLORS.success
                      : COLORS.accent,
                  },
                ]}
              />
              <Text style={styles.backendStatusText}>
                {hasVercelBackend
                  ? 'Vercel API Ready • Direct CDN Save'
                  : 'Direct On-Device Mode • Tap to Add Vercel API'}
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => {
              const next = !settings.autoDownload;
              updateSettings({ autoDownload: next });
              Haptics.selectionAsync().catch(() => {});
              showToast(
                next
                  ? 'Instant HD Auto-Download ON'
                  : 'Quality Picker Mode ON',
                'info'
              );
            }}
            style={[
              styles.modePill,
              settings.autoDownload && styles.modePillActive,
            ]}
          >
            <Ionicons
              name={settings.autoDownload ? 'flash' : 'options-outline'}
              size={14}
              color={settings.autoDownload ? '#FFFFFF' : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.modePillText,
                settings.autoDownload && styles.modePillTextActive,
              ]}
            >
              {settings.autoDownload ? 'Instant' : 'Picker'}
            </Text>
          </Pressable>
        </View>

        {/* Smart Clipboard Auto-Detect Banner */}
        {clipboardSuggestion && (
          <Pressable
            onPress={() => handleSubmit(clipboardSuggestion.url, false)}
            style={({ pressed }) => [
              styles.clipBannerWrap,
              pressed && { opacity: 0.92 },
            ]}
          >
            <LinearGradient
              colors={['rgba(139,92,246,0.22)', 'rgba(6,182,212,0.18)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.clipBanner}
            >
              <PlatformIconCircle
                platform={clipboardSuggestion.platform}
                size={36}
              />
              <View style={styles.clipTextWrap}>
                <Text style={styles.clipTitle}>
                  {getPlatformLabel(clipboardSuggestion.platform)} link in
                  clipboard
                </Text>
                <Text style={styles.clipUrl} numberOfLines={1}>
                  {clipboardSuggestion.url}
                </Text>
              </View>
              <View style={styles.clipRight}>
                <View style={styles.clipActionChip}>
                  <Ionicons name="download" size={14} color="#FFFFFF" />
                  <Text style={styles.clipActionText}>Save</Text>
                </View>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    dismissedClipboardRef.current = clipboardSuggestion.url;
                    setClipboardSuggestion(null);
                  }}
                  hitSlop={10}
                >
                  <Ionicons name="close" size={18} color={COLORS.textMuted} />
                </Pressable>
              </View>
            </LinearGradient>
          </Pressable>
        )}

        {/* Main Paste & Download Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <Text style={styles.heroHeading}>Paste Link to Download</Text>
            {detectedInputPlatform !== 'unknown' && (
              <PlatformBadge platform={detectedInputPlatform} />
            )}
          </View>

          <View style={styles.inputWrap}>
            <Ionicons
              name="link-outline"
              size={20}
              color={COLORS.textMuted}
              style={styles.inputIcon}
            />
            <TextInput
              value={urlInput}
              onChangeText={handleInputChange}
              placeholder="Instagram, Facebook, TikTok, or X link..."
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={() => handleSubmit()}
            />
            {urlInput.length > 0 && (
              <Pressable
                onPress={() => {
                  setUrlInput('');
                  lastInputLengthRef.current = 0;
                }}
                hitSlop={8}
              >
                <Ionicons
                  name="close-circle"
                  size={19}
                  color={COLORS.textMuted}
                />
              </Pressable>
            )}
          </View>

          <View style={styles.heroButtons}>
            <Pressable
              onPress={() => handleSubmit()}
              disabled={isResolving}
              style={({ pressed }) => [
                styles.primaryBtnWrap,
                pressed && { opacity: 0.9 },
              ]}
            >
              <LinearGradient
                colors={COLORS.primaryGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtn}
              >
                <Ionicons
                  name={
                    urlInput.trim() ? 'download-outline' : 'clipboard-outline'
                  }
                  size={19}
                  color="#FFFFFF"
                />
                <Text style={styles.primaryBtnText}>
                  {urlInput.trim()
                    ? settings.autoDownload
                      ? 'Download HD Now'
                      : 'Fetch & Choose'
                    : 'Paste & Download'}
                </Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={() => handleSubmit(undefined, true)}
              disabled={isResolving}
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Ionicons
                name="options-outline"
                size={19}
                color={COLORS.text}
              />
            </Pressable>
          </View>

          {/* Native Share Hint */}
          <View style={styles.shareHint}>
            <Ionicons
              name="share-social-outline"
              size={15}
              color={COLORS.accent}
            />
            <Text style={styles.shareHintText}>
              Or tap <Text style={styles.bold}>Share → SM Downloader</Text> inside
              Instagram, Facebook, TikTok, or X to download automatically.
            </Text>
          </View>
        </View>

        {/* Active Downloads */}
        {activeJobs.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Active Downloads</Text>
              <Text style={styles.sectionCount}>{activeJobs.length}</Text>
            </View>
            <View style={styles.stackGap}>
              {activeJobs.map((job) => (
                <ActiveDownloadCard
                  key={job.id}
                  job={job}
                  onCancel={cancelJob}
                  onRetry={retryJob}
                  onDismiss={dismissJob}
                />
              ))}
            </View>
          </View>
        )}

        {/* Supported Platforms */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Supported Platforms</Text>
          <View style={styles.platformRow}>
            {PLATFORMS.map((p) => (
              <View key={p.id} style={styles.platformCard}>
                <PlatformIconCircle platform={p.id} size={38} />
                <Text style={styles.platformTitle}>{p.title}</Text>
                <Text style={styles.platformSub} numberOfLines={2}>
                  {p.subtitle}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Recent Downloads */}
        {recentItems.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Downloads</Text>
              <Pressable onPress={() => router.navigate('/library')}>
                <Text style={styles.seeAllText}>See All ({history.length})</Text>
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recentRow}
            >
              {recentItems.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => setViewerItem(item)}
                  style={styles.recentCard}
                >
                  {item.thumbnail || item.localUri ? (
                    <Image
                      source={{ uri: item.thumbnail || item.localUri }}
                      style={styles.recentThumb}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={styles.recentPlaceholder}>
                      <Ionicons
                        name={item.type === 'video' ? 'videocam' : 'image'}
                        size={26}
                        color={COLORS.textMuted}
                      />
                    </View>
                  )}

                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.82)']}
                    style={styles.recentOverlay}
                  >
                    <View style={styles.recentTopBadges}>
                      <PlatformBadge platform={item.platform} compact />
                      {item.type === 'video' && (
                        <View style={styles.playPill}>
                          <Ionicons name="play" size={10} color="#FFF" />
                        </View>
                      )}
                    </View>
                    <Text style={styles.recentTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                  </LinearGradient>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>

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
  scroll: {
    flex: 1,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: 40,
    gap: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandTitle: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  backendStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  backendStatusText: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    fontWeight: '500',
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modePillActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.25)',
    borderColor: COLORS.primary,
  },
  modePillText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  modePillTextActive: {
    color: '#FFFFFF',
  },
  clipBannerWrap: {
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.35)',
  },
  clipBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  clipTextWrap: {
    flex: 1,
    gap: 2,
  },
  clipTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  clipUrl: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
  },
  clipRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clipActionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  clipActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroHeading: {
    color: COLORS.text,
    fontSize: 15.5,
    fontWeight: '700',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    paddingHorizontal: 12,
    height: 52,
    gap: 8,
  },
  inputIcon: {
    marginRight: 2,
  },
  input: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
  },
  heroButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtnWrap: {
    flex: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    width: 50,
    height: 50,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceHighlight,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareHint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    borderRadius: RADIUS.sm,
    padding: 10,
  },
  shareHintText: {
    flex: 1,
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  bold: {
    color: COLORS.text,
    fontWeight: '700',
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  sectionCount: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  seeAllText: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  stackGap: {
    gap: 10,
  },
  platformRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  platformCard: {
    width: '48.3%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    alignItems: 'center',
    gap: 7,
  },
  platformTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  platformSub: {
    color: COLORS.textMuted,
    fontSize: 10.5,
    textAlign: 'center',
    lineHeight: 14,
  },
  recentRow: {
    gap: 12,
  },
  recentCard: {
    width: 128,
    height: 174,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  recentThumb: {
    width: '100%',
    height: '100%',
  },
  recentPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'space-between',
    padding: 8,
  },
  recentTopBadges: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playPill: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentTitle: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600',
  },
});
