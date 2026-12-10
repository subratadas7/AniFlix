import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimeCard } from '@/components/AnimeCard';
import { GlassHeader } from '@/components/GlassHeader';
import { StateFeedback } from '@/components/StateFeedback';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { ANIME_CATALOG, POPULAR_GENRES } from '@/data/mockAnime';
import { useResponsive } from '@/hooks/use-responsive';

export default function AnimeCatalogScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useResponsive();
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);

  const seriesList = useMemo(() => {
    return ANIME_CATALOG.filter(
      (item) =>
        item.type === 'series' && (!selectedGenre || item.genres.includes(selectedGenre))
    );
  }, [selectedGenre]);

  const cardWidth = useMemo(() => {
    const usable = Math.min(width, MaxContentWidth) - Spacing.three * 2;
    const cols = width >= 1120 ? 6 : width >= 860 ? 5 : width >= 620 ? 4 : width >= 440 ? 3 : 2;
    return Math.floor((usable - 14 * (cols - 1) - 2) / cols);
  }, [width]);

  return (
    <View style={styles.screen}>
      <GlassHeader showBack title="Anime Series" subtitle={`${seriesList.length} Series`} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: insets.bottom + Spacing.five },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.headerBlock}>
            <Text style={styles.pageTitle}>All Anime Series</Text>
            <Text style={styles.pageSubtitle}>
              Simulcasts, completed seasons, and curated dark fantasy, cyberpunk &amp; action series.
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.genreRow}>
            <Pressable
              onPress={() => setSelectedGenre(null)}
              style={[styles.chip, !selectedGenre && styles.chipActive]}>
              <Text style={[styles.chipText, !selectedGenre && styles.chipTextActive]}>
                All Genres
              </Text>
            </Pressable>
            {POPULAR_GENRES.map((genre) => {
              const active = selectedGenre === genre.name;
              return (
                <Pressable
                  key={genre.id}
                  onPress={() => setSelectedGenre(active ? null : genre.name)}
                  style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {genre.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {seriesList.length === 0 ? (
            <StateFeedback
              variant="empty"
              title="No series found for this genre"
              message="Reset the genre filter to view all series."
              actionLabel="Show All Series"
              onAction={() => setSelectedGenre(null)}
            />
          ) : (
            <View style={styles.grid}>
              {seriesList.map((item) => (
                <AnimeCard
                  key={item.id}
                  item={item}
                  width={cardWidth}
                  rank={item.trendingRank}
                />
              ))}
            </View>
          )}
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
  genreRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  chipActive: {
    backgroundColor: AniFlixColors.accent,
    borderColor: AniFlixColors.accent,
  },
  chipText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#0F0F0F',
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
});
