import { SymbolView } from 'expo-symbols';
import React, { useMemo, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimeCard } from '@/components/AnimeCard';
import { GlassHeader } from '@/components/GlassHeader';
import { SearchBar } from '@/components/SearchBar';
import { StateFeedback } from '@/components/StateFeedback';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { ANIME_CATALOG, POPULAR_GENRES } from '@/data/mockAnime';
import { useResponsive } from '@/hooks/use-responsive';

const TRENDING_QUERIES = ['Kurotsuki', 'Cyberpunk', 'Solstice', 'Studio Vesper', 'Mecha', 'Kyoto'];
type FormatScope = 'all' | 'series' | 'movie';
type SearchSort = 'relevance' | 'score' | 'newest';

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { width, isDesktop } = useResponsive();

  const [query, setQuery] = useState('');
  const [formatScope, setFormatScope] = useState<FormatScope>('all');
  const [sortBy, setSortBy] = useState<SearchSort>('relevance');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = ANIME_CATALOG.filter((item) => {
      if (formatScope !== 'all' && item.type !== formatScope) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.japaneseTitle.toLowerCase().includes(q) ||
        item.studio.toLowerCase().includes(q) ||
        item.tagline.toLowerCase().includes(q) ||
        item.genres.some((g) => g.toLowerCase().includes(q)) ||
        item.cast.some((c) => c.toLowerCase().includes(q))
      );
    });

    if (sortBy === 'score') {
      return [...filtered].sort((a, b) => b.score - a.score);
    }
    if (sortBy === 'newest') {
      return [...filtered].sort((a, b) => b.year - a.year || b.score - a.score);
    }
    return filtered;
  }, [query, formatScope, sortBy]);

  const cardWidth = useMemo(() => {
    const usable = Math.min(width, MaxContentWidth) - Spacing.three * 2;
    const cols = width >= 1120 ? 6 : width >= 860 ? 5 : width >= 620 ? 4 : width >= 440 ? 3 : 2;
    return Math.floor((usable - 14 * (cols - 1) - 2) / cols);
  }, [width]);

  const cycleFormat = () => {
    setFormatScope((prev) => (prev === 'all' ? 'series' : prev === 'series' ? 'movie' : 'all'));
  };

  return (
    <View style={styles.screen}>
      {!isDesktop && <GlassHeader title="Search" subtitle="Series, Movies & Studios" />}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.contentContainer,
          {
            paddingTop: isDesktop ? 80 : Spacing.two,
            paddingBottom: isDesktop ? Spacing.five : insets.bottom + 84,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <SearchBar
            value={query}
            onChangeText={setQuery}
            onSubmit={() => Keyboard.dismiss()}
            onFilterPress={cycleFormat}
          />

          <View style={styles.quickMetaRow}>
            <Text style={styles.quickLabel}>
              {query.trim() ? 'FILTER SCOPE' : 'POPULAR SEARCHES'}
            </Text>
            <View style={styles.scopeRow}>
              {(['all', 'series', 'movie'] as FormatScope[]).map((scope) => {
                const active = formatScope === scope;
                return (
                  <Pressable
                    key={scope}
                    onPress={() => setFormatScope(scope)}
                    style={[styles.togglePill, active && styles.togglePillActive]}>
                    {scope === 'movie' && (
                      <SymbolView
                        name={{ ios: 'film', android: 'movie', web: 'movie' }}
                        size={12}
                        tintColor={active ? '#0F0F0F' : AniFlixColors.textSecondary}
                      />
                    )}
                    <Text style={[styles.togglePillText, active && styles.togglePillTextActive]}>
                      {scope === 'all' ? 'All' : scope === 'series' ? 'Series' : 'Movies'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.chipsWrap}>
            {TRENDING_QUERIES.map((chip) => {
              const active = query.toLowerCase() === chip.toLowerCase();
              return (
                <Pressable
                  key={chip}
                  onPress={() => setQuery(active ? '' : chip)}
                  style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{chip}</Text>
                </Pressable>
              );
            })}
            {POPULAR_GENRES.slice(0, 4).map((genre) => {
              const active = query.toLowerCase() === genre.name.toLowerCase();
              return (
                <Pressable
                  key={genre.id}
                  onPress={() => setQuery(active ? '' : genre.name)}
                  style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {genre.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.resultsHeaderRow}>
            <Text style={styles.resultsLabel}>
              {query.trim()
                ? `${results.length} ${results.length === 1 ? 'result' : 'results'} for "${query.trim()}"`
                : `Showing ${results.length} catalog titles`}
            </Text>
            <View style={styles.scopeRow}>
              {(
                [
                  { key: 'relevance', label: 'Default' },
                  { key: 'score', label: 'Top Rated' },
                  { key: 'newest', label: 'Newest' },
                ] as const
              ).map((s) => (
                <Pressable
                  key={s.key}
                  onPress={() => setSortBy(s.key)}
                  style={[styles.togglePill, sortBy === s.key && styles.togglePillActive]}>
                  <Text
                    style={[
                      styles.togglePillText,
                      sortBy === s.key && styles.togglePillTextActive,
                    ]}>
                    {s.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {results.length === 0 ? (
            <StateFeedback
              variant="empty"
              icon={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
              title={`No anime matched "${query.trim()}"`}
              message="Try searching by genre, studio, cast name, or clear your active filters."
              actionLabel="Clear Search"
              onAction={() => {
                setQuery('');
                setFormatScope('all');
              }}
            />
          ) : (
            <View style={styles.grid}>
              {results.map((item) => (
                <AnimeCard key={item.id} item={item} width={cardWidth} />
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
  quickMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  quickLabel: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  scopeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  togglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  togglePillActive: {
    backgroundColor: AniFlixColors.accent,
    borderColor: AniFlixColors.accent,
  },
  togglePillText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  togglePillTextActive: {
    color: '#0F0F0F',
    fontWeight: '800',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  chipActive: {
    backgroundColor: AniFlixColors.accentMuted,
    borderColor: AniFlixColors.accent,
  },
  chipText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: AniFlixColors.accent,
    fontWeight: '700',
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  resultsLabel: {
    color: AniFlixColors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
});
