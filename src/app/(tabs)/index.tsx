import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AdBannerSlot } from '@/components/AdBannerSlot';
import { AnimeCard } from '@/components/AnimeCard';
import { AnimeRow } from '@/components/AnimeRow';
import { GlassHeader } from '@/components/GlassHeader';
import { HeroBanner } from '@/components/HeroBanner';
import { LegalFooter } from '@/components/LegalFooter';
import { AniFlixColors, Radii, Spacing } from '@/constants/theme';
import { useAniFlix } from '@/context/AniFlixContext';
import {
  POPULAR_GENRES,
  getAnimeById,
  getAnimeMovies,
  getFeaturedAnime,
  getLatestEpisodes,
  getPopularAnime,
  getRecentlyAddedAnime,
  getRecommendedAnime,
  getTrendingAnime,
} from '@/data/mockAnime';
import { useResponsive } from '@/hooks/use-responsive';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDesktop } = useResponsive();

  const { continueWatching, settings, setDiscoverGenreFilter } = useAniFlix();

  const featured = getFeaturedAnime();
  const trending = getTrendingAnime();
  const popular = getPopularAnime();
  const recentlyAdded = getRecentlyAddedAnime();
  const latestEpisodes = getLatestEpisodes();
  const movies = getAnimeMovies();
  const recommended = getRecommendedAnime();

  const handleGenrePress = (genreName: string) => {
    setDiscoverGenreFilter(genreName);
    router.push('/discover');
  };

  return (
    <View style={styles.screen}>
      {!isDesktop && <GlassHeader floating showBrand />}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingBottom: isDesktop ? Spacing.five : insets.bottom + 84,
        }}
        showsVerticalScrollIndicator={false}>
        <HeroBanner items={featured} topOffset={isDesktop ? 60 : insets.top + 54} />

        <View style={styles.rowsWrap}>
          {/* 1. Continue Watching */}
          {continueWatching.length > 0 && (
            <AnimeRow
              title="Continue Watching"
              subtitle="Pick up where you paused"
              onSeeAll={() => router.push('/my-list')}
              seeAllLabel="History">
              {continueWatching.map((entry) => {
                const anime = getAnimeById(entry.animeId);
                if (!anime) return null;
                return (
                  <AnimeCard
                    key={`${entry.animeId}-${entry.episodeNumber}`}
                    item={anime}
                    variant="progress"
                    episodeNumber={entry.episodeNumber}
                    progress={entry.progress}
                    episodeLabel={
                      anime.type === 'movie' ? 'MOVIE' : `EP ${entry.episodeNumber}`
                    }
                    subtitleLabel={`${entry.episodeTitle} · ${entry.remainingLabel}`}
                  />
                );
              })}
            </AnimeRow>
          )}

          {/* 2. Trending Anime */}
          <AnimeRow
            title="Trending Anime"
            subtitle="Most watched series right now"
            onSeeAll={() => router.push('/anime')}>
            {trending.map((item) => (
              <AnimeCard
                key={item.id}
                item={item}
                rank={item.trendingRank}
                subtitleLabel={`${item.totalEpisodes ?? item.episodes.length} Eps · ${item.status}`}
              />
            ))}
          </AnimeRow>

          {/* 3. Popular Anime */}
          <AnimeRow
            title="Popular Anime"
            subtitle="Top-rated series across ANIFLIX"
            onSeeAll={() => router.push('/anime')}>
            {popular.map((item) => (
              <AnimeCard
                key={`pop-${item.id}`}
                item={item}
                subtitleLabel={`${item.totalEpisodes ?? item.episodes.length} Eps · ${item.status}`}
              />
            ))}
          </AnimeRow>

          <AdBannerSlot enabled={settings.adBannerEnabled} placement="home-mid" />

          {/* 4. Recently Added */}
          <AnimeRow
            title="Recently Added"
            subtitle="New catalog arrivals for 2025–2026"
            onSeeAll={() => {
              setDiscoverGenreFilter(null);
              router.push('/discover');
            }}>
            {recentlyAdded.map((item) => (
              <AnimeCard
                key={`recent-${item.id}`}
                item={item}
                subtitleLabel={`${item.year} · ${item.totalEpisodes ?? item.episodes.length} Eps`}
              />
            ))}
          </AnimeRow>

          {/* 5. Latest Episodes */}
          <AnimeRow
            title="Latest Episodes"
            subtitle="Fresh simulcast drops"
            onSeeAll={() => router.push('/anime')}>
            {latestEpisodes.map((item) => (
              <AnimeCard
                key={`latest-${item.id}`}
                item={item}
                variant="episode"
                episodeLabel={item.latestEpisodeLabel}
                subtitleLabel={`Aired ${item.latestAiredAgo ?? 'recently'} · ${item.studio}`}
              />
            ))}
          </AnimeRow>

          {/* 6. Anime Movies */}
          <AnimeRow
            title="Anime Movies"
            subtitle="Theatrical features & 4K remasters"
            onSeeAll={() => router.push('/movies')}>
            {movies.map((movie) => (
              <AnimeCard
                key={movie.id}
                item={movie}
                width={168}
                subtitleLabel={`${movie.runtime ?? 'Film'} · ${movie.year}`}
              />
            ))}
          </AnimeRow>

          {/* 7. Recommended Anime */}
          <AnimeRow
            title="Recommended Anime"
            subtitle="Critically acclaimed picks for you"
            onSeeAll={() => router.push('/discover')}>
            {recommended.map((item) => (
              <AnimeCard
                key={`rec-${item.id}`}
                item={item}
                subtitleLabel={`${item.genres[0]} · ★ ${item.score.toFixed(1)}`}
              />
            ))}
          </AnimeRow>

          {/* 8. Popular Genres (Horizontal Rail) */}
          <AnimeRow
            title="Popular Genres"
            subtitle="Browse by category"
            onSeeAll={() => {
              setDiscoverGenreFilter(null);
              router.push('/discover');
            }}
            seeAllLabel="Explore All">
            {POPULAR_GENRES.map((genre) => (
              <Pressable
                key={genre.id}
                onPress={() => handleGenrePress(genre.name)}
                style={({ pressed }) => [styles.genreCard, pressed && styles.pressed]}>
                <View style={[styles.genreAccentLine, { backgroundColor: genre.accent }]} />
                <View style={styles.genreCardBody}>
                  <Text style={styles.genreName}>{genre.name}</Text>
                  <Text numberOfLines={1} style={styles.genreSubtitle}>
                    {genre.subtitle}
                  </Text>
                  <View style={styles.genreFooter}>
                    <Text style={styles.genreCount}>{genre.count} titles</Text>
                    <SymbolView
                      name={{
                        ios: 'chevron.right',
                        android: 'chevron_right',
                        web: 'chevron_right',
                      }}
                      size={13}
                      tintColor={AniFlixColors.accent}
                    />
                  </View>
                </View>
              </Pressable>
            ))}
          </AnimeRow>
        </View>
        <LegalFooter />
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
  rowsWrap: {
    paddingTop: Spacing.three,
  },
  genreCard: {
    width: 186,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  genreAccentLine: {
    width: 4,
  },
  genreCardBody: {
    flex: 1,
    padding: 13,
    gap: 4,
    justifyContent: 'space-between',
  },
  genreName: {
    color: AniFlixColors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  genreSubtitle: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
  },
  genreFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  genreCount: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
