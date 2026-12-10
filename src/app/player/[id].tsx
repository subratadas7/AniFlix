import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DiscussionSection } from '@/components/DiscussionSection';
import { GlassHeader } from '@/components/GlassHeader';
import { StateFeedback } from '@/components/StateFeedback';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useAniFlix } from '@/context/AniFlixContext';
import { getAnimeById } from '@/data/mockAnime';
import { useResponsive } from '@/hooks/use-responsive';

const QUALITY_OPTIONS = ['Auto (4K)', '1080p', '720p', '480p'] as const;
const VOLUME_STEPS = [100, 70, 35, 0] as const;

export default function VideoPlayerPlaceholderScreen() {
  const { id, ep } = useLocalSearchParams<{ id: string; ep?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDesktop } = useResponsive();

  const { providers, settings, recordWatchProgress } = useAniFlix();
  const anime = getAnimeById(id);
  const initialEpNum = Number(ep) || 1;
  const [currentEp, setCurrentEp] = useState(initialEpNum);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progressPct, setProgressPct] = useState(18);
  const [volumeIdx, setVolumeIdx] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  const [audioTrack, setAudioTrack] = useState(() => {
    if (!anime) return 'Japanese (Original)';
    return settings.preferredAudio === 'English' && anime.audioTracks.length > 1
      ? anime.audioTracks[1]
      : anime.audioTracks[0];
  });
  const [subtitleLang, setSubtitleLang] = useState<string>(() =>
    anime?.subtitleLanguages[0] ?? 'English'
  );
  const [quality, setQuality] = useState<string>(settings.preferredQuality);
  const playbackProviders = providers.filter(
    (p) =>
      p.enabled &&
      !p.isInformationalOnly &&
      (p.category === 'authorized_playback_provider' ||
        p.category === 'official_video_provider') &&
      p.streamProtocol !== 'NONE'
  );
  const [selectedProviderId, setSelectedProviderId] = useState<string>(
    () => playbackProviders[0]?.id ?? ''
  );

  if (!anime) {
    return (
      <View style={styles.screen}>
        <GlassHeader showBack showQuickActions={false} title="Video Player" subtitle="Unavailable" />
        <View style={styles.errorContainer}>
          <View style={styles.errorInner}>
            <StateFeedback
              variant="error"
              title="Stream Placeholder Unavailable"
              message={`No mock stream entry found for "${id ?? 'unknown'}".`}
              actionLabel="Back to Home"
              onAction={() => router.replace('/')}
            />
          </View>
        </View>
      </View>
    );
  }

  const activeProvider =
    playbackProviders.find((p) => p.id === selectedProviderId) ?? playbackProviders[0] ?? null;
  const episodeObj =
    anime.episodes.find((item) => item.number === currentEp) ?? anime.episodes[0];
  const hasNextEpisode = anime.type === 'series' && currentEp < anime.episodes.length;
  const volume = VOLUME_STEPS[volumeIdx];

  const syncProgress = (nextEp: number, nextPct: number, epTitle: string) => {
    const minsLeft = Math.max(1, Math.round(((100 - nextPct) / 100) * 24));
    recordWatchProgress({
      animeId: anime.id,
      episodeNumber: nextEp,
      episodeTitle: epTitle,
      progress: Math.max(0.05, Math.min(0.98, nextPct / 100)),
      remainingLabel: `${minsLeft}m left`,
    });
  };

  const seekBy = (delta: number) => {
    const nextPct = Math.max(0, Math.min(100, progressPct + delta));
    setProgressPct(nextPct);
    syncProgress(currentEp, nextPct, episodeObj.title);
  };

  const goToEpisode = (epNum: number) => {
    const targetEp = anime.episodes.find((e) => e.number === epNum);
    if (!targetEp) return;
    setCurrentEp(epNum);
    setProgressPct(8);
    setIsPlaying(true);
    syncProgress(epNum, 8, targetEp.title);
  };

  const formatSeekTime = (pct: number) => {
    const totalSec = 24 * 60;
    const cur = Math.round((pct / 100) * totalSec);
    const mm = String(Math.floor(cur / 60)).padStart(2, '0');
    const ss = String(cur % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  return (
    <View style={styles.screen}>
      <GlassHeader
        showBack
        showQuickActions={false}
        title={anime.title}
        subtitle={
          anime.type === 'movie'
            ? `Feature Film · ${anime.runtime ?? '2h'}`
            : `EP ${episodeObj.number} · ${episodeObj.title}`
        }
        rightSlot={
          <Pressable
            onPress={() => router.push('/providers')}
            style={({ pressed }) => [styles.providerBadge, pressed && styles.pressed]}>
            <View style={styles.liveDot} />
            <Text style={styles.providerBadgeText}>
              {activeProvider ? activeProvider.shortCode : 'MOCK'} · {quality}
            </Text>
          </Pressable>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: insets.bottom + Spacing.five },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.inner, isExpanded && styles.innerExpanded]}>
          {/* Minimal Cinema Video Stage — zero ads */}
          <View style={[styles.playerStage, isDesktop && !isExpanded && styles.playerStageDesktop]}>
            <Image
              source={episodeObj?.thumbnail ?? anime.backdrop}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.stageScrim} />

            {/* Top Minimal HUD */}
            <View style={styles.stageTopHud}>
              <View style={styles.placeholderTag}>
                <Text style={styles.placeholderTagText}>
                  VIDEO PLAYER PLACEHOLDER · {activeProvider?.streamProtocol ?? 'MOCK HLS'}
                </Text>
              </View>
              <Pressable
                onPress={() => seekBy(10)}
                style={({ pressed }) => [styles.skipIntroBtn, pressed && styles.pressed]}>
                <Text style={styles.skipIntroText}>Skip Intro →</Text>
              </Pressable>
            </View>

            {/* Center Transport */}
            <View style={styles.centerControls}>
              <Pressable
                onPress={() => seekBy(-8)}
                style={({ pressed }) => [styles.transportMini, pressed && styles.pressed]}
                accessibilityLabel="Rewind 10 seconds">
                <SymbolView
                  name={{ ios: 'gobackward.10', android: 'replay_10', web: 'replay_10' }}
                  size={24}
                  tintColor={AniFlixColors.text}
                />
              </Pressable>

              <Pressable
                onPress={() => setIsPlaying((prev) => !prev)}
                style={({ pressed }) => [styles.playMainBtn, pressed && styles.pressed]}
                accessibilityLabel={isPlaying ? 'Pause' : 'Play'}>
                <SymbolView
                  name={
                    isPlaying
                      ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
                      : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
                  }
                  size={30}
                  tintColor="#0F0F0F"
                />
              </Pressable>

              <Pressable
                onPress={() => seekBy(8)}
                style={({ pressed }) => [styles.transportMini, pressed && styles.pressed]}
                accessibilityLabel="Forward 10 seconds">
                <SymbolView
                  name={{ ios: 'goforward.10', android: 'forward_10', web: 'forward_10' }}
                  size={24}
                  tintColor={AniFlixColors.text}
                />
              </Pressable>
            </View>

            {/* Bottom Scrubber & Transport Controls */}
            <View style={styles.stageBottomHud}>
              <View style={styles.timeRow}>
                <Text style={styles.timeText}>
                  {formatSeekTime(progressPct)} / {episodeObj.duration}
                </Text>
                <Text style={styles.timeText}>{isPlaying ? 'Playing (Mock)' : 'Paused'}</Text>
              </View>

              {/* Interactive Seek Bar */}
              <View style={styles.seekRow}>
                <Pressable
                  onPress={() => seekBy(-15)}
                  style={styles.seekStepHit}
                  accessibilityLabel="Seek backward">
                  <View style={styles.scrubberTrack}>
                    <View style={[styles.scrubberFill, { width: `${progressPct}%` }]} />
                  </View>
                </Pressable>
              </View>

              <View style={styles.bottomActions}>
                <View style={styles.leftHudGroup}>
                  <Pressable
                    onPress={() => setVolumeIdx((i) => (i + 1) % VOLUME_STEPS.length)}
                    style={({ pressed }) => [styles.hudActionBtn, pressed && styles.pressed]}>
                    <SymbolView
                      name={
                        volume === 0
                          ? { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' }
                          : { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' }
                      }
                      size={16}
                      tintColor={AniFlixColors.text}
                    />
                    <Text style={styles.hudBtnText}>{volume === 0 ? 'Muted' : `${volume}%`}</Text>
                  </Pressable>

                  <Text style={styles.streamMeta}>
                    {subtitleLang === 'Off' ? 'CC Off' : `CC: ${subtitleLang}`} · {quality}
                  </Text>
                </View>

                <View style={styles.rightHudGroup}>
                  {hasNextEpisode && (
                    <Pressable
                      onPress={() => goToEpisode(currentEp + 1)}
                      style={({ pressed }) => [styles.nextEpBtn, pressed && styles.pressed]}>
                      <Text style={styles.nextEpText}>Next EP</Text>
                      <SymbolView
                        name={{ ios: 'forward.end.fill', android: 'skip_next', web: 'skip_next' }}
                        size={14}
                        tintColor="#0F0F0F"
                      />
                    </Pressable>
                  )}

                  <Pressable
                    onPress={() => setIsExpanded((v) => !v)}
                    style={({ pressed }) => [styles.hudActionBtn, pressed && styles.pressed]}
                    accessibilityLabel="Toggle theater fullscreen">
                    <SymbolView
                      name={{
                        ios: isExpanded
                          ? 'arrow.down.right.and.arrow.up.left'
                          : 'arrow.up.left.and.arrow.down.right',
                        android: isExpanded ? 'close_fullscreen' : 'fullscreen',
                        web: isExpanded ? 'close_fullscreen' : 'fullscreen',
                      }}
                      size={17}
                      tintColor={AniFlixColors.text}
                    />
                  </Pressable>
                </View>
              </View>
            </View>
          </View>

          {/* Stream Controls Card: Quality, Audio, Subtitles, Source Provider */}
          <View style={styles.controlsCard}>
            <View style={styles.controlsHeaderRow}>
              <Text style={styles.episodesTitle}>Playback &amp; Source Settings</Text>
              <Pressable
                onPress={() =>
                  router.push(anime.type === 'movie' ? `/movie/${anime.id}` : `/anime/${anime.id}`)
                }
                style={({ pressed }) => [styles.detailsLinkBtn, pressed && styles.pressed]}>
                <Text style={styles.detailsLinkText}>
                  {anime.type === 'movie' ? 'Movie Details' : 'Anime Details'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.controlGroup}>
              <Text style={styles.controlLabel}>AUTHORIZED PLAYBACK SOURCE</Text>
              <View style={styles.pillRow}>
                {playbackProviders.length > 0 ? (
                  playbackProviders.map((prov) => {
                    const active = activeProvider?.id === prov.id;
                    return (
                      <Pressable
                        key={prov.id}
                        onPress={() => setSelectedProviderId(prov.id)}
                        style={[styles.pill, active && styles.pillActive]}>
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>
                          {prov.name} ({prov.streamProtocol})
                        </Text>
                      </Pressable>
                    );
                  })
                ) : (
                  <View style={styles.pill}>
                    <Text style={styles.pillText}>Local Mock Stage (No playback API active)</Text>
                  </View>
                )}
                <Pressable
                  onPress={() => router.push('/providers')}
                  style={styles.manageLinkPill}>
                  <Text style={styles.manageLinkText}>Manage Providers →</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.controlGroup}>
              <Text style={styles.controlLabel}>QUALITY</Text>
              <View style={styles.pillRow}>
                {QUALITY_OPTIONS.map((opt) => (
                  <Pressable
                    key={opt}
                    onPress={() => setQuality(opt)}
                    style={[styles.pill, quality === opt && styles.pillActive]}>
                    <Text style={[styles.pillText, quality === opt && styles.pillTextActive]}>
                      {opt}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.controlGroup}>
              <Text style={styles.controlLabel}>AUDIO</Text>
              <View style={styles.pillRow}>
                {anime.audioTracks.map((track) => (
                  <Pressable
                    key={track}
                    onPress={() => setAudioTrack(track)}
                    style={[styles.pill, audioTrack === track && styles.pillActive]}>
                    <Text style={[styles.pillText, audioTrack === track && styles.pillTextActive]}>
                      {track}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.controlGroup}>
              <Text style={styles.controlLabel}>SUBTITLES</Text>
              <View style={styles.pillRow}>
                {[...anime.subtitleLanguages, 'Off'].map((sub) => (
                  <Pressable
                    key={sub}
                    onPress={() => setSubtitleLang(sub)}
                    style={[styles.pill, subtitleLang === sub && styles.pillActive]}>
                    <Text style={[styles.pillText, subtitleLang === sub && styles.pillTextActive]}>
                      {sub}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          {/* Episode Switcher */}
          {anime.type === 'series' && (
            <View style={styles.episodesCard}>
              <Text style={styles.episodesTitle}>Episodes in {anime.title}</Text>
              <View style={styles.epChipGrid}>
                {anime.episodes.map((item) => {
                  const active = item.number === currentEp;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => goToEpisode(item.number)}
                      style={[styles.epChip, active && styles.epChipActive]}>
                      <Text style={[styles.epChipText, active && styles.epChipTextActive]}>
                        EP {item.number} · {item.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* Episode-Specific Discussions Below Video Player */}
          <View style={styles.discussionWrap}>
            <DiscussionSection
              animeId={anime.id}
              episodeNumber={anime.type === 'movie' ? null : currentEp}
              showRating={anime.type === 'movie'}
              title={
                anime.type === 'movie'
                  ? 'Film Discussion'
                  : `Episode ${currentEp} Discussion`
              }
              subtitle={
                anime.type === 'movie'
                  ? `Share your thoughts on ${anime.title}`
                  : `${episodeObj.title} · Episode-specific spoiler-tagged thread`
              }
            />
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
    paddingTop: Spacing.two,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  innerExpanded: {
    maxWidth: 1600,
  },
  providerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.sm,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: AniFlixColors.success,
  },
  providerBadgeText: {
    color: AniFlixColors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  playerStage: {
    width: '100%',
    aspectRatio: 16 / 9,
    minHeight: 230,
    borderRadius: Radii.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    backgroundColor: '#000000',
    justifyContent: 'space-between',
    padding: Spacing.three,
    position: 'relative',
  },
  playerStageDesktop: {
    maxHeight: 540,
  },
  stageScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.56)',
  },
  stageTopHud: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    zIndex: 2,
  },
  placeholderTag: {
    backgroundColor: 'rgba(15, 15, 15, 0.85)',
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.xs,
  },
  placeholderTagText: {
    color: AniFlixColors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  skipIntroBtn: {
    backgroundColor: 'rgba(15, 15, 15, 0.88)',
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.sm,
  },
  skipIntroText: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  centerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    zIndex: 2,
  },
  transportMini: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(15, 15, 15, 0.78)',
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playMainBtn: {
    width: 62,
    height: 62,
    borderRadius: Radii.pill,
    backgroundColor: AniFlixColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageBottomHud: {
    gap: 8,
    zIndex: 2,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  seekRow: {
    width: '100%',
  },
  seekStepHit: {
    paddingVertical: 4,
  },
  scrubberTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    overflow: 'hidden',
  },
  scrubberFill: {
    height: '100%',
    backgroundColor: AniFlixColors.accent,
  },
  bottomActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftHudGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rightHudGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hudActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 15, 15, 0.82)',
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.sm,
  },
  hudBtnText: {
    color: AniFlixColors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  streamMeta: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  nextEpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.sm,
  },
  nextEpText: {
    color: '#0F0F0F',
    fontSize: 11,
    fontWeight: '900',
  },
  controlsCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    gap: 14,
  },
  controlsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  detailsLinkBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  detailsLinkText: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  controlGroup: {
    gap: 8,
  },
  controlLabel: {
    color: AniFlixColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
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
  manageLinkPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  manageLinkText: {
    color: AniFlixColors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  episodesCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    gap: 12,
  },
  episodesTitle: {
    color: AniFlixColors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  epChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  epChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  epChipActive: {
    backgroundColor: AniFlixColors.accent,
    borderColor: AniFlixColors.accent,
  },
  epChipText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  epChipTextActive: {
    color: '#0F0F0F',
    fontWeight: '800',
  },
  discussionWrap: {
    marginTop: Spacing.two,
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
