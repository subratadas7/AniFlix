import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimeCard } from '@/components/AnimeCard';
import { AnimeRow } from '@/components/AnimeRow';
import { GlassHeader } from '@/components/GlassHeader';
import { StateFeedback } from '@/components/StateFeedback';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useAniFlix } from '@/context/AniFlixContext';
import { getAnimeById } from '@/data/mockAnime';
import { useResponsive } from '@/hooks/use-responsive';

export default function MyListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, isDesktop } = useResponsive();
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const {
    storageLoading,
    storageError,
    retryStorageLoad,
    myListIds,
    toggleMyList,
    clearMyList,
    continueWatching,
    removeContinueWatching,
  } = useAniFlix();

  const savedItems = myListIds.map((id) => getAnimeById(id)).filter((x) => x !== undefined);

  const usable = Math.min(width, MaxContentWidth) - Spacing.three * 2;
  const twoColCardWidth = Math.floor((usable - 14 - 2) / 2);

  return (
    <View style={styles.screen}>
      {!isDesktop && <GlassHeader title="My List" subtitle="Persisted Locally" />}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingTop: isDesktop ? 80 : Spacing.two,
          paddingBottom: isDesktop ? Spacing.five : insets.bottom + 84,
        }}
        showsVerticalScrollIndicator={false}>
        <View style={styles.centerWrap}>
          <View style={styles.inner}>
            <View style={styles.headerRow}>
              <View style={styles.titleBlock}>
                <Text style={styles.pageTitle}>My Watchlist</Text>
                <Text style={styles.pageSubtitle}>
                  {savedItems.length} saved {savedItems.length === 1 ? 'title' : 'titles'} ·{' '}
                  {continueWatching.length} in progress · Saved locally
                </Text>
              </View>
              <View style={styles.headerActions}>
                {savedItems.length > 0 &&
                  (confirmClearAll ? (
                    <View style={styles.confirmClearRow}>
                      <Pressable
                        onPress={() => {
                          clearMyList();
                          setConfirmClearAll(false);
                        }}
                        style={styles.confirmClearBtn}>
                        <Text style={styles.confirmClearText}>Clear All</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setConfirmClearAll(false)}
                        style={styles.cancelClearBtn}>
                        <Text style={styles.cancelClearText}>Cancel</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => setConfirmClearAll(true)}
                      style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}>
                      <Text style={styles.clearBtnText}>Clear</Text>
                    </Pressable>
                  ))}

                <Pressable
                  onPress={() => router.push('/discover')}
                  style={({ pressed }) => [styles.browseBtn, pressed && styles.pressed]}>
                  <SymbolView
                    name={{ ios: 'plus', android: 'add', web: 'add' }}
                    size={15}
                    tintColor="#0F0F0F"
                  />
                  <Text style={styles.browseBtnText}>Add Titles</Text>
                </Pressable>
              </View>
            </View>

            {storageLoading ? (
              <StateFeedback
                variant="loading"
                title="Loading Watchlist"
                message="Restoring your locally saved anime and watch progress..."
              />
            ) : storageError ? (
              <StateFeedback
                variant="error"
                title="Could Not Load Local Watchlist"
                message={storageError}
                actionLabel="Retry"
                onAction={retryStorageLoad}
              />
            ) : savedItems.length === 0 ? (
              <StateFeedback
                variant="empty"
                icon={{ ios: 'bookmark', android: 'bookmark_border', web: 'bookmark_border' }}
                title="Your watchlist is empty"
                message="Bookmark series or anime movies from Home, Discover, or Search. Your list persists automatically on this device."
                actionLabel="Explore Anime"
                onAction={() => router.push('/discover')}
              />
            ) : (
              <View style={styles.listGrid}>
                {savedItems.map((item) => {
                  const progressItem = continueWatching.find((c) => c.animeId === item.id);
                  const resumeEp = progressItem?.episodeNumber ?? 1;
                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.card,
                        isDesktop ? { width: twoColCardWidth } : styles.cardFull,
                      ]}>
                      <Pressable
                        onPress={() =>
                          router.push(
                            item.type === 'movie' ? `/movie/${item.id}` : `/anime/${item.id}`
                          )
                        }
                        style={styles.cardMain}>
                        <Image source={item.poster} contentFit="cover" style={styles.poster} />
                        <View style={styles.cardInfo}>
                          <View style={styles.typeBadgeRow}>
                            <View style={styles.typePill}>
                              <Text style={styles.typePillText}>
                                {item.type === 'movie' ? 'MOVIE' : 'SERIES'}
                              </Text>
                            </View>
                            <Text style={styles.scoreText}>★ {item.score.toFixed(1)}</Text>
                          </View>
                          <Text numberOfLines={2} style={styles.cardTitle}>
                            {item.title}
                          </Text>
                          <Text numberOfLines={1} style={styles.cardMeta}>
                            {item.studio} · {item.year}
                          </Text>
                          <Text numberOfLines={2} style={styles.cardSynopsis}>
                            {item.tagline}
                          </Text>
                          {progressItem && (
                            <View style={styles.progressWrap}>
                              <Text style={styles.progressText}>
                                {item.type === 'movie' ? 'Movie' : `EP ${progressItem.episodeNumber}`}{' '}
                                · {progressItem.remainingLabel}
                              </Text>
                              <View style={styles.progressTrack}>
                                <View
                                  style={[
                                    styles.progressFill,
                                    { width: `${Math.round(progressItem.progress * 100)}%` },
                                  ]}
                                />
                              </View>
                            </View>
                          )}
                        </View>
                      </Pressable>

                      <View style={styles.cardActions}>
                        <Pressable
                          onPress={() => router.push(`/player/${item.id}?ep=${resumeEp}`)}
                          style={({ pressed }) => [styles.playBtn, pressed && styles.pressed]}>
                          <SymbolView
                            name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                            size={14}
                            tintColor="#0F0F0F"
                          />
                          <Text style={styles.playBtnText}>
                            {progressItem
                              ? item.type === 'movie'
                                ? 'Resume'
                                : `Resume EP ${resumeEp}`
                              : 'Watch'}
                          </Text>
                        </Pressable>

                        <Pressable
                          onPress={() => toggleMyList(item.id)}
                          style={({ pressed }) => [styles.removeBtn, pressed && styles.pressed]}>
                          <SymbolView
                            name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                            size={14}
                            tintColor={AniFlixColors.danger}
                          />
                          <Text style={styles.removeBtnText}>Remove</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </View>

        {!storageLoading && continueWatching.length > 0 && (
          <View style={styles.continueRowWrap}>
            <AnimeRow
              title="Continue Watching"
              subtitle="Tap any card to resume playback">
              {continueWatching.map((entry) => {
                const anime = getAnimeById(entry.animeId);
                if (!anime) return null;
                return (
                  <View key={`mylist-cw-${entry.animeId}-${entry.episodeNumber}`} style={styles.cwWrap}>
                    <AnimeCard
                      item={anime}
                      variant="progress"
                      episodeNumber={entry.episodeNumber}
                      progress={entry.progress}
                      episodeLabel={anime.type === 'movie' ? 'MOVIE' : `EP ${entry.episodeNumber}`}
                      subtitleLabel={`${entry.episodeTitle} · ${entry.remainingLabel}`}
                    />
                    <Pressable
                      onPress={() => removeContinueWatching(entry.animeId)}
                      style={({ pressed }) => [styles.cwDismissBtn, pressed && styles.pressed]}
                      accessibilityLabel={`Dismiss ${anime.title} from Continue Watching`}>
                      <SymbolView
                        name={{ ios: 'xmark', android: 'close', web: 'close' }}
                        size={11}
                        tintColor={AniFlixColors.textSecondary}
                      />
                    </Pressable>
                  </View>
                );
              })}
            </AnimeRow>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AniFlixColors.bg,
  },
  scroll: {
    flex: 1,
  },
  centerWrap: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    flex: 1,
    minWidth: 200,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pageTitle: {
    color: AniFlixColors.text,
    fontSize: 26,
    fontWeight: '800',
  },
  pageSubtitle: {
    color: AniFlixColors.textSecondary,
    fontSize: 13,
  },
  clearBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  clearBtnText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  confirmClearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  confirmClearBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(239, 68, 68, 0.24)',
    borderWidth: 1,
    borderColor: AniFlixColors.danger,
  },
  confirmClearText: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  cancelClearBtn: {
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  cancelClearText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  browseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  browseBtnText: {
    color: '#0F0F0F',
    fontSize: 13,
    fontWeight: '800',
  },
  listGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  card: {
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: 12,
    gap: 12,
  },
  cardFull: {
    width: '100%',
  },
  cardMain: {
    flexDirection: 'row',
    gap: 12,
  },
  poster: {
    width: 90,
    aspectRatio: 2 / 3,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.bgElevated,
  },
  cardInfo: {
    flex: 1,
    gap: 5,
  },
  typeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  typePill: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.xs,
  },
  typePillText: {
    color: AniFlixColors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
  },
  scoreText: {
    color: AniFlixColors.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  cardTitle: {
    color: AniFlixColors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  cardMeta: {
    color: AniFlixColors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  cardSynopsis: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  progressWrap: {
    marginTop: 4,
    gap: 4,
  },
  progressText: {
    color: AniFlixColors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: AniFlixColors.accent,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: AniFlixColors.glassBorderSubtle,
    paddingTop: 10,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.md,
  },
  playBtnText: {
    color: '#0F0F0F',
    fontSize: 12,
    fontWeight: '800',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.md,
  },
  removeBtnText: {
    color: AniFlixColors.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  continueRowWrap: {
    marginTop: Spacing.four,
  },
  cwWrap: {
    position: 'relative',
  },
  cwDismissBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(15, 15, 15, 0.88)',
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
