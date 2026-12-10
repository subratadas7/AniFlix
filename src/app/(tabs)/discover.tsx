import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimeCard } from '@/components/AnimeCard';
import { GlassHeader } from '@/components/GlassHeader';
import { StateFeedback } from '@/components/StateFeedback';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useAniFlix } from '@/context/AniFlixContext';
import { ANIME_CATALOG, POPULAR_GENRES } from '@/data/mockAnime';
import { useResponsive } from '@/hooks/use-responsive';

type TypeFilter = 'all' | 'series' | 'movie';
type StatusFilter = 'all' | 'Airing' | 'Completed';
type SortOption = 'trending' | 'score' | 'newest';

export default function DiscoverScreen() {
  const insets = useSafeAreaInsets();
  const { width, isDesktop } = useResponsive();

  const { discoverGenreFilter, setDiscoverGenreFilter } = useAniFlix();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('trending');

  const filteredCatalog = useMemo(() => {
    const list = ANIME_CATALOG.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (discoverGenreFilter && !item.genres.includes(discoverGenreFilter)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'score') return b.score - a.score;
      if (sortBy === 'newest') return b.year - a.year || b.score - a.score;
      return (a.trendingRank ?? 99) - (b.trendingRank ?? 99) || b.score - a.score;
    });
  }, [typeFilter, statusFilter, discoverGenreFilter, sortBy]);

  const cardWidth = useMemo(() => {
    const usable = Math.min(width, MaxContentWidth) - Spacing.three * 2;
    const cols = width >= 1120 ? 6 : width >= 860 ? 5 : width >= 620 ? 4 : width >= 440 ? 3 : 2;
    return Math.floor((usable - 14 * (cols - 1) - 2) / cols);
  }, [width]);

  return (
    <View style={styles.screen}>
      {!isDesktop && <GlassHeader title="Discover" subtitle="Browse Series & Films" />}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.contentContainer,
          {
            paddingTop: isDesktop ? 80 : Spacing.two,
            paddingBottom: isDesktop ? Spacing.five : insets.bottom + 84,
          },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.heroIntro}>
            <Text style={styles.pageTitle}>Discover Catalog</Text>
            <Text style={styles.pageSubtitle}>
              Filter {ANIME_CATALOG.length} curated titles by format, status, sort order, and genre.
            </Text>
          </View>

          <View style={styles.filterPanel}>
            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>FORMAT</Text>
              <View style={styles.pillRow}>
                {(['all', 'series', 'movie'] as TypeFilter[]).map((option) => {
                  const active = typeFilter === option;
                  return (
                    <Pressable
                      key={option}
                      onPress={() => setTypeFilter(option)}
                      style={[styles.pill, active && styles.pillActive]}>
                      <Text style={[styles.pillText, active && styles.pillTextActive]}>
                        {option === 'all' ? 'All' : option === 'series' ? 'Series' : 'Movies'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>STATUS</Text>
              <View style={styles.pillRow}>
                {(['all', 'Airing', 'Completed'] as StatusFilter[]).map((option) => {
                  const active = statusFilter === option;
                  return (
                    <Pressable
                      key={option}
                      onPress={() => setStatusFilter(option)}
                      style={[styles.pill, active && styles.pillActive]}>
                      <Text style={[styles.pillText, active && styles.pillTextActive]}>
                        {option === 'all' ? 'Any' : option}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>SORT</Text>
              <View style={styles.pillRow}>
                {(
                  [
                    { key: 'trending', label: 'Trending' },
                    { key: 'score', label: 'Top Rated' },
                    { key: 'newest', label: 'Newest' },
                  ] as const
                ).map((option) => {
                  const active = sortBy === option.key;
                  return (
                    <Pressable
                      key={option.key}
                      onPress={() => setSortBy(option.key)}
                      style={[styles.pill, active && styles.pillActive]}>
                      <Text style={[styles.pillText, active && styles.pillTextActive]}>
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.genreChips}>
            <Pressable
              onPress={() => setDiscoverGenreFilter(null)}
              style={[styles.genreChip, !discoverGenreFilter && styles.genreChipActive]}>
              <Text
                style={[styles.genreChipText, !discoverGenreFilter && styles.genreChipTextActive]}>
                All Genres
              </Text>
            </Pressable>
            {POPULAR_GENRES.map((genre) => {
              const active = discoverGenreFilter === genre.name;
              return (
                <Pressable
                  key={genre.id}
                  onPress={() => setDiscoverGenreFilter(active ? null : genre.name)}
                  style={[styles.genreChip, active && styles.genreChipActive]}>
                  <Text style={[styles.genreChipText, active && styles.genreChipTextActive]}>
                    {genre.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={styles.resultCount}>
            Showing {filteredCatalog.length} {filteredCatalog.length === 1 ? 'title' : 'titles'}
          </Text>

          {filteredCatalog.length === 0 ? (
            <StateFeedback
              variant="empty"
              title="No matching titles"
              message="Try clearing your active genre, status, or format filters to see the full catalog."
              actionLabel="Reset Filters"
              onAction={() => {
                setTypeFilter('all');
                setStatusFilter('all');
                setSortBy('trending');
                setDiscoverGenreFilter(null);
              }}
            />
          ) : (
            <View style={styles.grid}>
              {filteredCatalog.map((item) => (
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
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  heroIntro: {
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
  filterPanel: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    justifyContent: 'space-between',
  },
  filterGroup: {
    gap: 8,
  },
  filterLabel: {
    color: AniFlixColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  pillActive: {
    backgroundColor: AniFlixColors.accent,
    borderColor: AniFlixColors.accent,
  },
  pillText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  pillTextActive: {
    color: '#0F0F0F',
    fontWeight: '800',
  },
  genreChips: {
    gap: 8,
    paddingVertical: 2,
  },
  genreChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  genreChipActive: {
    backgroundColor: AniFlixColors.accentMuted,
    borderColor: AniFlixColors.accent,
  },
  genreChipText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  genreChipTextActive: {
    color: AniFlixColors.accent,
  },
  resultCount: {
    color: AniFlixColors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
});
