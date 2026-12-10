import { Image } from 'expo-image';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimeCard } from '@/components/AnimeCard';
import { AnimeRow } from '@/components/AnimeRow';
import { DiscussionSection } from '@/components/DiscussionSection';
import { GlassHeader } from '@/components/GlassHeader';
import { StateFeedback } from '@/components/StateFeedback';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useAniFlix } from '@/context/AniFlixContext';
import { ANIME_CATALOG, getAnimeById } from '@/data/mockAnime';
import { useResponsive } from '@/hooks/use-responsive';

type DiscussionScope = 'reviews' | 'episodes';

export default function AnimeDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isWide } = useResponsive();

  const { isInMyList, toggleMyList, continueWatching } = useAniFlix();
  const anime = getAnimeById(id);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [discussionScope, setDiscussionScope] = useState<DiscussionScope>('reviews');
  const [discussionEp, setDiscussionEp] = useState(1);

  if (!anime) {
    return (
      <View style={styles.screen}>
        <GlassHeader showBack title="Anime Details" subtitle="Not Found" />
        <View style={styles.errorContainer}>
          <View style={styles.errorInner}>
            <StateFeedback
              variant="error"
              title="Anime Title Not Found"
              message={`No series matching "${id ?? 'unknown'}" exists in the local catalog.`}
              actionLabel="Browse Discover"
              onAction={() => router.replace('/discover')}
              secondaryLabel="Go Home"
              onSecondaryAction={() => router.replace('/')}
            />
          </View>
        </View>
      </View>
    );
  }

  if (anime.type === 'movie') {
    return <Redirect href={`/movie/${anime.id}`} />;
  }

  const saved = isInMyList(anime.id);
  const resumeEntry = continueWatching.find((c) => c.animeId === anime.id);
  const startEpisode = resumeEntry?.episodeNumber ?? 1;
  const seasonCount = anime.seasons ?? 1;
  const related = ANIME_CATALOG.filter((item) => item.id !== anime.id && item.type === 'series').slice(
    0,
    6
  );

  const webBackdropGradient =
    Platform.OS === 'web'
      ? ({
          backgroundImage:
            'linear-gradient(180deg, rgba(15,15,15,0.45) 0%, rgba(15,15,15,0.82) 72%, #0F0F0F 100%)',
        } as ViewStyle)
      : undefined;

  return (
    <View style={styles.screen}>
      <GlassHeader
        floating
        showBack
        title={anime.title}
        subtitle={`${anime.studio} · ${anime.status}`}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.five }}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.backdropWrap, { height: isWide ? 380 : 280 }]}>
          <Image source={anime.backdrop} contentFit="cover" style={StyleSheet.absoluteFill} />
          <View style={[styles.backdropScrim, webBackdropGradient]} />
        </View>

        <View style={styles.containerWrap}>
          <View style={styles.container}>
            {/* Hero Poster + Primary Metadata */}
            <View style={[styles.heroBlock, isWide && styles.heroBlockWide]}>
              <Image source={anime.poster} contentFit="cover" style={styles.poster} />

              <View style={styles.heroInfo}>
                <View style={styles.badges}>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusPillText}>{anime.status.toUpperCase()}</Text>
                  </View>
                  <View style={styles.metaPill}>
                    <SymbolView
                      name={{ ios: 'star.fill', android: 'star', web: 'star' }}
                      size={12}
                      tintColor={AniFlixColors.accent}
                    />
                    <Text style={styles.metaPillText}>{anime.score.toFixed(1)}</Text>
                  </View>
                  <View style={styles.metaPill}>
                    <Text style={styles.metaPillText}>{anime.year}</Text>
                  </View>
                  <View style={styles.metaPill}>
                    <Text style={styles.metaPillText}>{anime.rating}</Text>
                  </View>
                </View>

                <Text style={styles.title}>{anime.title}</Text>
                <Text style={styles.japaneseTitle}>{anime.japaneseTitle}</Text>
                <Text style={styles.tagline}>{anime.tagline}</Text>

                <View style={styles.ctaRow}>
                  <Pressable
                    onPress={() => router.push(`/player/${anime.id}?ep=${startEpisode}`)}
                    style={({ pressed }) => [styles.playBtn, pressed && styles.pressed]}>
                    <SymbolView
                      name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                      size={17}
                      tintColor="#0F0F0F"
                    />
                    <Text style={styles.playBtnText}>
                      {resumeEntry ? `RESUME EP ${startEpisode}` : 'WATCH NOW'}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => toggleMyList(anime.id)}
                    style={({ pressed }) => [
                      styles.saveBtn,
                      saved && styles.saveBtnActive,
                      pressed && styles.pressed,
                    ]}>
                    <SymbolView
                      name={
                        saved
                          ? { ios: 'bookmark.fill', android: 'bookmark', web: 'bookmark' }
                          : { ios: 'plus', android: 'add', web: 'add' }
                      }
                      size={17}
                      tintColor={saved ? AniFlixColors.accent : AniFlixColors.text}
                    />
                    <Text style={[styles.saveBtnText, saved && styles.saveBtnTextActive]}>
                      {saved ? 'IN MY LIST' : 'ADD TO MY LIST'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Synopsis + Studio + Tracks */}
            <View style={styles.detailsCard}>
              <Text style={styles.sectionLabel}>SYNOPSIS</Text>
              <Text style={styles.synopsis}>{anime.synopsis}</Text>

              <View style={styles.genreRow}>
                {anime.genres.map((g) => (
                  <View key={g} style={styles.genreChip}>
                    <Text style={styles.genreChipText}>{g}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.specGrid}>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>STUDIO</Text>
                  <Text style={styles.specValue}>{anime.studio}</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>RELEASE YEAR</Text>
                  <Text style={styles.specValue}>{anime.year}</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>AUDIO</Text>
                  <Text style={styles.specValue}>{anime.audioTracks.join(' · ')}</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>SUBTITLES</Text>
                  <Text style={styles.specValue}>{anime.subtitleLanguages.join(', ')}</Text>
                </View>
              </View>
            </View>

            {/* Seasons & Episodes */}
            <View style={styles.episodesHeader}>
              <Text style={styles.sectionTitle}>Episodes ({anime.episodes.length})</Text>
              <View style={styles.seasonTabs}>
                {Array.from({ length: seasonCount }, (_, i) => i + 1).map((season) => (
                  <Pressable
                    key={season}
                    onPress={() => setSelectedSeason(season)}
                    style={[styles.seasonPill, selectedSeason === season && styles.seasonPillActive]}>
                    <Text
                      style={[
                        styles.seasonPillText,
                        selectedSeason === season && styles.seasonPillTextActive,
                      ]}>
                      Season {season}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.episodesList}>
              {anime.episodes.map((ep) => (
                <Pressable
                  key={ep.id}
                  onPress={() => router.push(`/player/${anime.id}?ep=${ep.number}`)}
                  style={({ pressed }) => [styles.episodeCard, pressed && styles.pressed]}>
                  <View style={styles.epThumbWrap}>
                    <Image source={ep.thumbnail} contentFit="cover" style={styles.epThumb} />
                    <View style={styles.epPlayOverlay}>
                      <SymbolView
                        name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                        size={14}
                        tintColor="#0F0F0F"
                      />
                    </View>
                  </View>
                  <View style={styles.epInfo}>
                    <View style={styles.epTopRow}>
                      <Text style={styles.epNumber}>
                        S{selectedSeason} · EP {ep.number}
                      </Text>
                      <Text style={styles.epDuration}>
                        {ep.duration}
                        {ep.airedAgo ? ` · ${ep.airedAgo}` : ''}
                      </Text>
                    </View>
                    <Text numberOfLines={1} style={styles.epTitle}>
                      {ep.title}
                    </Text>
                    <Text numberOfLines={2} style={styles.epSynopsis}>
                      {ep.synopsis}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>

            {/* Reviews & Episode Discussions */}
            <View style={styles.discussionWrap}>
              <View style={styles.scopeSwitchRow}>
                <Pressable
                  onPress={() => setDiscussionScope('reviews')}
                  style={[
                    styles.scopeBtn,
                    discussionScope === 'reviews' && styles.scopeBtnActive,
                  ]}>
                  <Text
                    style={[
                      styles.scopeBtnText,
                      discussionScope === 'reviews' && styles.scopeBtnTextActive,
                    ]}>
                    Series Reviews
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setDiscussionScope('episodes')}
                  style={[
                    styles.scopeBtn,
                    discussionScope === 'episodes' && styles.scopeBtnActive,
                  ]}>
                  <Text
                    style={[
                      styles.scopeBtnText,
                      discussionScope === 'episodes' && styles.scopeBtnTextActive,
                    ]}>
                    Episode Discussions
                  </Text>
                </Pressable>
              </View>

              {discussionScope === 'episodes' && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.epPickRow}>
                  {anime.episodes.map((ep) => (
                    <Pressable
                      key={`disc-ep-${ep.number}`}
                      onPress={() => setDiscussionEp(ep.number)}
                      style={[
                        styles.epPickChip,
                        discussionEp === ep.number && styles.epPickChipActive,
                      ]}>
                      <Text
                        style={[
                          styles.epPickText,
                          discussionEp === ep.number && styles.epPickTextActive,
                        ]}>
                        EP {ep.number}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}

              <DiscussionSection
                animeId={anime.id}
                episodeNumber={discussionScope === 'reviews' ? null : discussionEp}
                showRating={discussionScope === 'reviews'}
                title={
                  discussionScope === 'reviews'
                    ? 'Reviews & Discussions'
                    : `Episode ${discussionEp} Discussion`
                }
                subtitle={
                  discussionScope === 'reviews'
                    ? `Community reviews and moderated discussions for ${anime.title}`
                    : `Episode-specific thread for S${selectedSeason} · EP ${discussionEp}`
                }
              />
            </View>
          </View>
        </View>

        <View style={styles.relatedWrap}>
          <AnimeRow title="More Like This" subtitle="Recommended series from ANIFLIX">
            {related.map((item) => (
              <AnimeCard key={item.id} item={item} />
            ))}
          </AnimeRow>
        </View>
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
  backdropWrap: {
    width: '100%',
    position: 'relative',
    backgroundColor: AniFlixColors.bgElevated,
  },
  backdropScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 15, 15, 0.58)',
  },
  containerWrap: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    marginTop: -90,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  heroBlock: {
    gap: Spacing.three,
  },
  heroBlockWide: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  poster: {
    width: 150,
    aspectRatio: 2 / 3,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    backgroundColor: AniFlixColors.surface,
  },
  heroInfo: {
    flex: 1,
    gap: 8,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  statusPill: {
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.xs,
  },
  statusPillText: {
    color: '#0F0F0F',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.xs,
  },
  metaPillText: {
    color: AniFlixColors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    color: AniFlixColors.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  japaneseTitle: {
    color: AniFlixColors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  tagline: {
    color: AniFlixColors.textSecondary,
    fontSize: 14,
    fontStyle: 'italic',
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: Radii.md,
  },
  playBtnText: {
    color: '#0F0F0F',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: Radii.md,
  },
  saveBtnActive: {
    borderColor: AniFlixColors.accent,
    backgroundColor: AniFlixColors.accentMuted,
  },
  saveBtnText: {
    color: AniFlixColors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  saveBtnTextActive: {
    color: AniFlixColors.accent,
  },
  detailsCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    gap: 12,
  },
  sectionLabel: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  synopsis: {
    color: AniFlixColors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  genreRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  genreChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  genreChipText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    borderTopWidth: 1,
    borderTopColor: AniFlixColors.glassBorderSubtle,
    paddingTop: 12,
  },
  specBox: {
    minWidth: 150,
    flex: 1,
    gap: 2,
  },
  specLabel: {
    color: AniFlixColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  specValue: {
    color: AniFlixColors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  episodesHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    color: AniFlixColors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  seasonTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  seasonPill: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  seasonPillActive: {
    backgroundColor: AniFlixColors.accent,
    borderColor: AniFlixColors.accent,
  },
  seasonPillText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  seasonPillTextActive: {
    color: '#0F0F0F',
    fontWeight: '800',
  },
  episodesList: {
    gap: 10,
  },
  episodeCard: {
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    padding: 10,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  epThumbWrap: {
    width: 132,
    aspectRatio: 16 / 9,
    borderRadius: Radii.sm,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AniFlixColors.bgElevated,
  },
  epThumb: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  epPlayOverlay: {
    width: 30,
    height: 30,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  epInfo: {
    flex: 1,
    gap: 3,
  },
  epTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  epNumber: {
    color: AniFlixColors.accent,
    fontSize: 11,
    fontWeight: '800',
  },
  epDuration: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  epTitle: {
    color: AniFlixColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  epSynopsis: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  discussionWrap: {
    marginTop: Spacing.three,
    gap: 12,
  },
  scopeSwitchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  scopeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  scopeBtnActive: {
    backgroundColor: AniFlixColors.accent,
    borderColor: AniFlixColors.accent,
  },
  scopeBtnText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  scopeBtnTextActive: {
    color: '#0F0F0F',
    fontWeight: '800',
  },
  epPickRow: {
    gap: 6,
  },
  epPickChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  epPickChipActive: {
    borderColor: AniFlixColors.accent,
    backgroundColor: AniFlixColors.accentMuted,
  },
  epPickText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  epPickTextActive: {
    color: AniFlixColors.accent,
  },
  relatedWrap: {
    marginTop: Spacing.four,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.three,
  },
  errorInner: {
    width: '100%',
    maxWidth: 520,
  },
  pressed: {
    opacity: 0.8,
  },
});
