import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimeCard } from '@/components/AnimeCard';
import { GlassHeader } from '@/components/GlassHeader';
import { AniFlixColors, MaxContentWidth, Spacing } from '@/constants/theme';
import { getAnimeMovies } from '@/data/mockAnime';
import { useResponsive } from '@/hooks/use-responsive';

export default function MoviesCatalogScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useResponsive();
  const movies = getAnimeMovies();

  const cardWidth = useMemo(() => {
    const usable = Math.min(width, MaxContentWidth) - Spacing.three * 2;
    const cols = width >= 1120 ? 5 : width >= 860 ? 4 : width >= 620 ? 3 : 2;
    return Math.floor((usable - 16 * (cols - 1) - 2) / cols);
  }, [width]);

  return (
    <View style={styles.screen}>
      <GlassHeader showBack title="Anime Movies" subtitle={`${movies.length} Theatrical Features`} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: insets.bottom + Spacing.five },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.headerBlock}>
            <Text style={styles.pageTitle}>Theatrical Anime Movies</Text>
            <Text style={styles.pageSubtitle}>
              Feature-length anime films with Dolby Atmos audio and 4K remasters.
            </Text>
          </View>

          <View style={styles.grid}>
            {movies.map((movie) => (
              <AnimeCard
                key={movie.id}
                item={movie}
                width={cardWidth}
                subtitleLabel={`${movie.runtime ?? 'Film'} · ${movie.year}`}
              />
            ))}
          </View>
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
  contentContainer: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  headerBlock: {
    gap: 4,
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
});
