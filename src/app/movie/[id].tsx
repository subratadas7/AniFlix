import { Image } from 'expo-image';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimeCard } from '@/components/AnimeCard';
import { AnimeRow } from '@/components/AnimeRow';
import { DiscussionSection } from '@/components/DiscussionSection';
import { GlassHeader } from '@/components/GlassHeader';
import { StateFeedback } from '@/components/StateFeedback';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useAniFlix } from '@/context/AniFlixContext';
import { getAnimeById, getAnimeMovies } from '@/data/mockAnime';
import { useResponsive } from '@/hooks/use-responsive';

export default function MovieDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isWide } = useResponsive();

  const { isInMyList, toggleMyList } = useAniFlix();
  const movies = getAnimeMovies();
  const found = getAnimeById(id);
  if (found && found.type === 'series') {
    return <Redirect href={`/anime/${found.id}`} />;
  }
  const movie = found && found.type === 'movie' ? found : undefined;

  if (!movie) {
    return (
      <View style={styles.screen}>
        <GlassHeader showBack title="Movie Details" subtitle="Not Found" />
        <View style={styles.errorContainer}>
          <View style={styles.errorInner}>
            <StateFeedback
              variant="error"
              title="Movie Not Found"
              message={`No anime movie matching "${id ?? 'unknown'}" exists in the local catalog.`}
              actionLabel="Browse Movies"
              onAction={() => router.replace('/movies')}
              secondaryLabel="Go Home"
              onSecondaryAction={() => router.replace('/')}
            />
          </View>
        </View>
      </View>
    );
  }

  const saved = isInMyList(movie.id);
  const otherMovies = movies.filter((m) => m.id !== movie.id);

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
        title={movie.title}
        subtitle={`Theatrical Film · ${movie.runtime ?? 'Feature'}`}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.five }}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.backdropWrap, { height: isWide ? 400 : 300 }]}>
          <Image source={movie.backdrop} contentFit="cover" style={StyleSheet.absoluteFill} />
          <View style={[styles.backdropScrim, webBackdropGradient]} />
        </View>

        <View style={styles.containerWrap}>
          <View style={styles.container}>
            <View style={[styles.heroBlock, isWide && styles.heroBlockWide]}>
              <Image source={movie.poster} contentFit="cover" style={styles.poster} />

              <View style={styles.heroInfo}>
                <View style={styles.badges}>
                  <View style={styles.filmBadge}>
                    <SymbolView
                      name={{ ios: 'film.fill', android: 'movie', web: 'movie' }}
                      size={11}
                      tintColor="#0F0F0F"
                    />
                    <Text style={styles.filmBadgeText}>ANIME FILM</Text>
                  </View>
                  <View style={styles.metaPill}>
                    <SymbolView
                      name={{ ios: 'star.fill', android: 'star', web: 'star' }}
                      size={12}
                      tintColor={AniFlixColors.accent}
                    />
                    <Text style={styles.metaPillText}>{movie.score.toFixed(1)}</Text>
                  </View>
                  <View style={styles.metaPill}>
                    <Text style={styles.metaPillText}>{movie.runtime ?? '2h 00m'}</Text>
                  </View>
                  <View style={styles.metaPill}>
                    <Text style={styles.metaPillText}>{movie.rating}</Text>
                  </View>
                </View>

                <Text style={styles.title}>{movie.title}</Text>
                <Text style={styles.japaneseTitle}>{movie.japaneseTitle}</Text>
                <Text style={styles.tagline}>{movie.tagline}</Text>

                <View style={styles.ctaRow}>
                  <Pressable
                    onPress={() => router.push(`/player/${movie.id}?ep=1`)}
                    style={({ pressed }) => [styles.playBtn, pressed && styles.pressed]}>
                    <SymbolView
                      name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                      size={17}
                      tintColor="#0F0F0F"
                    />
                    <Text style={styles.playBtnText}>WATCH FEATURE FILM</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => toggleMyList(movie.id)}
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

            <View style={styles.detailsCard}>
              <Text style={styles.sectionLabel}>THEATRICAL OVERVIEW</Text>
              <Text style={styles.synopsis}>{movie.synopsis}</Text>

              <View style={styles.genreRow}>
                {movie.genres.map((g) => (
                  <View key={g} style={styles.genreChip}>
                    <Text style={styles.genreChipText}>{g}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.specGrid}>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>STUDIO</Text>
                  <Text style={styles.specValue}>{movie.studio}</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>RELEASE YEAR</Text>
                  <Text style={styles.specValue}>{movie.year}</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>AUDIO MASTER</Text>
                  <Text style={styles.specValue}>{movie.audioTracks.join(' · ')}</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>VOICE CAST</Text>
                  <Text style={styles.specValue}>{movie.cast.join(', ')}</Text>
                </View>
              </View>
            </View>

            <View style={styles.discussionWrap}>
              <DiscussionSection
                animeId={movie.id}
                episodeNumber={null}
                showRating
                title="Film Reviews & Discussions"
                subtitle={`Community reviews and spoiler-safe reactions for ${movie.title}`}
              />
            </View>
          </View>
        </View>

        {otherMovies.length > 0 && (
          <View style={styles.relatedWrap}>
            <AnimeRow title="More Anime Movies" subtitle="Curated theatrical features">
              {otherMovies.map((item) => (
                <AnimeCard key={item.id} item={item} width={168} />
              ))}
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
  filmBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.xs,
  },
  filmBadgeText: {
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
    fontSize: 30,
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
  discussionWrap: {
    marginTop: Spacing.two,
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
