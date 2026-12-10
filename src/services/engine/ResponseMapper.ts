import type {
  NormalizedAnimeDetails,
  NormalizedEpisode,
  NormalizedMediaSummary,
  NormalizedPlaybackSource,
  NormalizedSubtitleTrack,
  ProviderRecord,
} from '@/types/providerEngine';
import { safeGetByPath } from '@/utils/providerSecurity';

/**
 * Pure declarative field mapper (zero eval / user code execution).
 */
export const ResponseMapper = {
  mapMediaList(provider: ProviderRecord, payload: unknown): NormalizedMediaSummary[] {
    const rawItems = safeGetByPath(payload, provider.fieldMapping.itemsPath);
    if (!Array.isArray(rawItems)) return [];

    const out: NormalizedMediaSummary[] = [];
    for (const entry of rawItems) {
      const idVal = safeGetByPath(entry, provider.fieldMapping.idField);
      const titleVal = safeGetByPath(entry, provider.fieldMapping.titleField);
      if (idVal === undefined || titleVal === undefined) continue;

      const rawType = safeGetByPath(entry, provider.fieldMapping.typeField);
      const lowerType = typeof rawType === 'string' ? rawType.toLowerCase() : '';
      const mediaType: NormalizedMediaSummary['mediaType'] = lowerType.includes('ova')
        ? 'ova'
        : lowerType.includes('ona')
          ? 'ona'
          : lowerType.includes('special')
            ? 'special'
            : lowerType.includes('movie')
              ? 'movie'
              : 'anime';

      const posterVal = safeGetByPath(entry, provider.fieldMapping.posterField);
      const synopsisVal = safeGetByPath(entry, provider.fieldMapping.synopsisField);
      const scoreVal = safeGetByPath(entry, provider.fieldMapping.scoreField);
      const yearVal = safeGetByPath(entry, provider.fieldMapping.yearField);
      const genresVal = safeGetByPath(entry, 'genres');

      out.push({
        externalId: String(idVal),
        providerId: provider.id,
        title: String(titleVal),
        mediaType,
        posterUrl: typeof posterVal === 'string' ? posterVal : undefined,
        synopsis: typeof synopsisVal === 'string' ? synopsisVal : undefined,
        score: typeof scoreVal === 'number' ? scoreVal : undefined,
        year: typeof yearVal === 'number' ? yearVal : undefined,
        genres: Array.isArray(genresVal)
          ? genresVal.filter((g): g is string => typeof g === 'string')
          : [],
      });
    }
    return out;
  },

  mapAnimeDetails(
    provider: ProviderRecord,
    payload: unknown,
    fallbackId: string
  ): NormalizedAnimeDetails | null {
    const root =
      safeGetByPath(payload, 'data.Media') ??
      safeGetByPath(payload, 'data') ??
      safeGetByPath(payload, 'payload') ??
      payload;
    const title = safeGetByPath(root, provider.fieldMapping.titleField);
    if (typeof title !== 'string' || !title.trim()) return null;

    return {
      externalId: String(safeGetByPath(root, provider.fieldMapping.idField) ?? fallbackId),
      providerId: provider.id,
      title,
      mediaType: 'anime',
      synopsis:
        typeof safeGetByPath(root, provider.fieldMapping.synopsisField) === 'string'
          ? String(safeGetByPath(root, provider.fieldMapping.synopsisField))
          : undefined,
      score:
        typeof safeGetByPath(root, provider.fieldMapping.scoreField) === 'number'
          ? Number(safeGetByPath(root, provider.fieldMapping.scoreField))
          : undefined,
      year:
        typeof safeGetByPath(root, provider.fieldMapping.yearField) === 'number'
          ? Number(safeGetByPath(root, provider.fieldMapping.yearField))
          : undefined,
      genres: [],
      studio: typeof safeGetByPath(root, 'studio') === 'string' ? String(safeGetByPath(root, 'studio')) : undefined,
    };
  },

  mapEpisodes(provider: ProviderRecord, payload: unknown): NormalizedEpisode[] {
    const rawEps = safeGetByPath(payload, provider.fieldMapping.episodesPath);
    if (!Array.isArray(rawEps)) return [];

    return rawEps.map((ep, idx) => ({
      externalId: String(safeGetByPath(ep, 'id') ?? `ep-${idx + 1}`),
      seasonNumber: Number(safeGetByPath(ep, 'seasonNumber') ?? 1),
      episodeNumber: Number(safeGetByPath(ep, 'episodeNumber') ?? idx + 1),
      title: String(safeGetByPath(ep, 'title') ?? `Episode ${idx + 1}`),
      durationLabel:
        typeof safeGetByPath(ep, 'durationLabel') === 'string'
          ? String(safeGetByPath(ep, 'durationLabel'))
          : '24m',
    }));
  },

  mapSubtitles(payload: unknown): NormalizedSubtitleTrack[] {
    const rawSubs = safeGetByPath(payload, 'data.subtitles') ?? safeGetByPath(payload, 'data');
    if (!Array.isArray(rawSubs)) return [];
    return rawSubs.map((s, idx) => ({
      id: String(safeGetByPath(s, 'id') ?? `sub-${idx}`),
      language: String(safeGetByPath(s, 'language') ?? 'English'),
      format: 'VTT',
      label: String(safeGetByPath(s, 'label') ?? 'Subtitle Track'),
    }));
  },

  mapPlaybackSources(provider: ProviderRecord, payload: unknown): NormalizedPlaybackSource[] {
    if (
      provider.category !== 'authorized_playback_provider' &&
      provider.category !== 'official_video_provider'
    ) {
      // Enforce rights separation: metadata/subtitle providers never grant streaming rights
      return [];
    }

    const rawSources =
      safeGetByPath(payload, 'data.sources') ?? safeGetByPath(payload, 'payload.sources');
    if (!Array.isArray(rawSources)) return [];

    const out: NormalizedPlaybackSource[] = [];
    for (const s of rawSources) {
      const url = safeGetByPath(s, provider.fieldMapping.streamUrlField);
      if (typeof url === 'string' && url.startsWith('https://')) {
        out.push({
          streamUrl: url,
          protocol: provider.streamProtocol === 'EMBED' ? 'EMBED' : 'HLS',
          qualityLabel: String(safeGetByPath(s, 'qualityLabel') ?? '1080p'),
          isDub: Boolean(safeGetByPath(s, 'isDub')),
          subtitleLanguages: ['English'],
          audioLanguages: ['Japanese'],
        });
      }
    }
    return out;
  },
};
