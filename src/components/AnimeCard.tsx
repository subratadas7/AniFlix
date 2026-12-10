import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { AniFlixColors, Radii } from '@/constants/theme';
import type { AnimeItem } from '@/data/mockAnime';

export type AnimeCardVariant = 'poster' | 'episode' | 'progress';

export interface AnimeCardProps {
  item: AnimeItem;
  variant?: AnimeCardVariant;
  rank?: number;
  progress?: number;
  episodeNumber?: number;
  episodeLabel?: string;
  subtitleLabel?: string;
  width?: number;
  style?: StyleProp<ViewStyle>;
}

export function AnimeCard({
  item,
  variant = 'poster',
  rank,
  progress,
  episodeNumber,
  episodeLabel,
  subtitleLabel,
  width,
  style,
}: AnimeCardProps) {
  const router = useRouter();
  const [hovered, setHovered] = useState(false);

  const isWide = variant === 'episode' || variant === 'progress';
  const cardWidth = width ?? (isWide ? 264 : 156);
  const aspectRatio = isWide ? 16 / 9 : 2 / 3;

  const handlePress = () => {
    if (variant === 'progress') {
      router.push(`/player/${item.id}?ep=${episodeNumber ?? 1}`);
      return;
    }
    if (item.type === 'movie') {
      router.push(`/movie/${item.id}`);
      return;
    }
    router.push(`/anime/${item.id}`);
  };

  const countLabel =
    item.type === 'movie'
      ? item.runtime ?? 'Movie'
      : `${item.totalEpisodes ?? item.episodes.length} Eps`;

  return (
    <Pressable
      onPress={handlePress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.card,
        { width: cardWidth },
        hovered && styles.hoveredCard,
        pressed && styles.pressed,
        style,
      ]}>
      <View
        style={[
          styles.mediaFrame,
          { aspectRatio },
          hovered && styles.mediaFrameHovered,
        ]}>
        <Image
          source={isWide ? item.backdrop : item.poster}
          contentFit="cover"
          transition={200}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.mediaOverlay} />

        {/* Top badges */}
        <View style={styles.topRow}>
          {typeof rank === 'number' ? (
            <View style={styles.rankBadge}>
              <Text style={styles.rankText}>#{rank}</Text>
            </View>
          ) : (
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
            </View>
          )}

          <View style={styles.scoreBadge}>
            <SymbolView
              name={{ ios: 'star.fill', android: 'star', web: 'star' }}
              size={10}
              tintColor={AniFlixColors.accent}
            />
            <Text style={styles.scoreText}>{item.score.toFixed(1)}</Text>
          </View>
        </View>

        {/* Wide card bottom episode / play row */}
        {isWide && (
          <View style={styles.wideBottomRow}>
            {episodeLabel ? (
              <View style={styles.episodePill}>
                <Text style={styles.episodePillText}>{episodeLabel}</Text>
              </View>
            ) : (
              <View />
            )}

            <View style={styles.playMini}>
              <SymbolView
                name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                size={13}
                tintColor="#0F0F0F"
              />
            </View>
          </View>
        )}

        {/* Continue watching orange progress bar */}
        {variant === 'progress' && typeof progress === 'number' && (
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.max(5, Math.min(100, Math.round(progress * 100)))}%` },
              ]}
            />
          </View>
        )}
      </View>

      <View style={styles.meta}>
        <Text numberOfLines={2} style={[styles.title, hovered && styles.titleHovered]}>
          {item.title}
        </Text>
        <Text numberOfLines={1} style={styles.subtitle}>
          {subtitleLabel ?? `${countLabel} · ${item.status}`}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
  },
  hoveredCard: {
    transform: [{ translateY: -2 }],
  },
  pressed: {
    opacity: 0.82,
  },
  mediaFrame: {
    width: '100%',
    borderRadius: Radii.md,
    overflow: 'hidden',
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorderSubtle,
    justifyContent: 'space-between',
    padding: 8,
    position: 'relative',
  },
  mediaFrameHovered: {
    borderColor: AniFlixColors.accent,
  },
  mediaOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 15, 15, 0.16)',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  rankBadge: {
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.xs,
  },
  rankText: {
    color: '#0F0F0F',
    fontSize: 10,
    fontWeight: '900',
  },
  statusBadge: {
    backgroundColor: 'rgba(15, 15, 15, 0.82)',
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.xs,
  },
  statusText: {
    color: AniFlixColors.textSecondary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(15, 15, 15, 0.84)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.xs,
  },
  scoreText: {
    color: AniFlixColors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  wideBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
    marginBottom: 4,
  },
  episodePill: {
    backgroundColor: 'rgba(15, 15, 15, 0.88)',
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radii.xs,
  },
  episodePillText: {
    color: AniFlixColors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  playMini: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  progressFill: {
    height: '100%',
    backgroundColor: AniFlixColors.accent,
  },
  meta: {
    gap: 3,
    paddingHorizontal: 1,
  },
  title: {
    color: AniFlixColors.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  titleHovered: {
    color: AniFlixColors.accent,
  },
  subtitle: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '500',
  },
});
