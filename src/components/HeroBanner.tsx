import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useAniFlix } from '@/context/AniFlixContext';
import type { AnimeItem } from '@/data/mockAnime';
import { useResponsive } from '@/hooks/use-responsive';

export interface HeroBannerProps {
  items: AnimeItem[];
  topOffset?: number;
}

export function HeroBanner({ items, topOffset = 0 }: HeroBannerProps) {
  const router = useRouter();
  const { isDesktop: isWide } = useResponsive();
  const { isInMyList, toggleMyList } = useAniFlix();
  const [activeIndex, setActiveIndex] = useState(0);

  if (items.length === 0) return null;
  const active = items[activeIndex % items.length];
  const saved = isInMyList(active.id);
  const heroHeight = (isWide ? 540 : 460) + topOffset;

  const openDetails = () => {
    router.push(active.type === 'movie' ? `/movie/${active.id}` : `/anime/${active.id}`);
  };

  const openPlayer = () => {
    router.push(`/player/${active.id}?ep=1`);
  };

  const webBottomGradient =
    Platform.OS === 'web'
      ? ({
          backgroundImage:
            'linear-gradient(180deg, rgba(15,15,15,0.45) 0%, rgba(15,15,15,0.12) 34%, rgba(15,15,15,0.88) 76%, #0F0F0F 100%)',
        } as ViewStyle)
      : undefined;

  const webLeftGradient =
    Platform.OS === 'web'
      ? ({
          backgroundImage:
            'linear-gradient(90deg, rgba(15,15,15,0.94) 0%, rgba(15,15,15,0.72) 45%, rgba(15,15,15,0.12) 100%)',
        } as ViewStyle)
      : undefined;

  return (
    <View style={[styles.container, { height: heroHeight }]}>
      <Image
        source={active.backdrop}
        contentFit="cover"
        transition={280}
        style={StyleSheet.absoluteFill}
      />

      <View style={[StyleSheet.absoluteFill, styles.nativeScrimTop]} />
      <View style={[StyleSheet.absoluteFill, styles.nativeScrimLeft, webLeftGradient]} />
      <View style={[StyleSheet.absoluteFill, styles.nativeScrimBottom, webBottomGradient]} />

      <View style={[styles.contentWrap, { paddingTop: topOffset + Spacing.four }]}>
        <View style={styles.contentInner}>
          <View style={styles.badgeRow}>
            <View style={styles.featuredBadge}>
              <Text style={styles.featuredLabel}>
                {active.trendingRank ? `FEATURED #${active.trendingRank}` : 'FEATURED'}
              </Text>
            </View>

            <View style={styles.metaPill}>
              <SymbolView
                name={{ ios: 'star.fill', android: 'star', web: 'star' }}
                size={12}
                tintColor={AniFlixColors.accent}
              />
              <Text style={styles.metaPillText}>{active.score.toFixed(1)}</Text>
            </View>

            <Text style={styles.metaDivider}>•</Text>
            <Text style={styles.metaText}>{active.year}</Text>
            <Text style={styles.metaDivider}>•</Text>
            <Text style={styles.metaText}>{active.rating}</Text>
            <Text style={styles.metaDivider}>•</Text>
            <Text style={styles.metaText}>
              {active.type === 'movie'
                ? active.runtime ?? 'Movie'
                : `${active.totalEpisodes ?? active.episodes.length} Episodes`}
            </Text>
          </View>

          <Text style={[styles.title, isWide && styles.titleWide]} numberOfLines={2}>
            {active.title}
          </Text>

          <Text style={styles.synopsis} numberOfLines={isWide ? 3 : 2}>
            {active.synopsis}
          </Text>

          <View style={styles.genreRow}>
            {active.genres.map((genre) => (
              <View key={genre} style={styles.genreChip}>
                <Text style={styles.genreChipText}>{genre}</Text>
              </View>
            ))}
          </View>

          <View style={styles.ctaRow}>
            <Pressable
              onPress={openPlayer}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                size={17}
                tintColor="#0F0F0F"
              />
              <Text style={styles.primaryBtnText}>WATCH NOW</Text>
            </Pressable>

            <Pressable
              onPress={openDetails}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'info.circle', android: 'info', web: 'info' }}
                size={17}
                tintColor={AniFlixColors.text}
              />
              <Text style={styles.secondaryBtnText}>DETAILS</Text>
            </Pressable>

            <Pressable
              onPress={() => toggleMyList(active.id)}
              style={({ pressed }) => [
                styles.bookmarkBtn,
                saved && styles.bookmarkBtnActive,
                pressed && styles.pressed,
              ]}
              accessibilityLabel={saved ? 'Remove from My List' : 'Add to My List'}>
              <SymbolView
                name={
                  saved
                    ? { ios: 'bookmark.fill', android: 'bookmark', web: 'bookmark' }
                    : { ios: 'plus', android: 'add', web: 'add' }
                }
                size={18}
                tintColor={saved ? AniFlixColors.accent : AniFlixColors.text}
              />
            </Pressable>
          </View>

          {items.length > 1 && (
            <View style={styles.carouselDots}>
              {items.map((item, idx) => {
                const isSelected = idx === activeIndex % items.length;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setActiveIndex(idx)}
                    style={[styles.dot, isSelected && styles.dotActive]}
                    accessibilityLabel={`Feature ${item.title}`}
                  />
                );
              })}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
    justifyContent: 'flex-end',
    overflow: 'hidden',
    backgroundColor: AniFlixColors.bg,
  },
  nativeScrimTop: {
    backgroundColor: 'rgba(15, 15, 15, 0.35)',
  },
  nativeScrimLeft: {
    right: '20%',
    backgroundColor: 'rgba(15, 15, 15, 0.5)',
  },
  nativeScrimBottom: {
    top: '28%',
    backgroundColor: 'rgba(15, 15, 15, 0.86)',
  },
  contentWrap: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.four,
  },
  contentInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  featuredBadge: {
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.sm,
  },
  featuredLabel: {
    color: '#0F0F0F',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaPillText: {
    color: AniFlixColors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  metaDivider: {
    color: AniFlixColors.textMuted,
    fontSize: 12,
  },
  metaText: {
    color: AniFlixColors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  title: {
    color: AniFlixColors.text,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
    letterSpacing: -0.4,
    maxWidth: 640,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  titleWide: {
    fontSize: 44,
    lineHeight: 50,
  },
  synopsis: {
    color: '#D4D4D4',
    fontSize: 14,
    lineHeight: 21,
    maxWidth: 560,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },
  genreRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  genreChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    backgroundColor: 'rgba(32, 32, 32, 0.85)',
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  genreChipText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  primaryBtnText: {
    color: '#0F0F0F',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  secondaryBtn: {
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
  secondaryBtnText: {
    color: AniFlixColors.text,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  bookmarkBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookmarkBtnActive: {
    borderColor: AniFlixColors.accent,
    backgroundColor: AniFlixColors.accentMuted,
  },
  carouselDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  dot: {
    width: 20,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  dotActive: {
    width: 36,
    backgroundColor: AniFlixColors.accent,
  },
  pressed: {
    opacity: 0.84,
  },
});
