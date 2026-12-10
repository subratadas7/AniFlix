import { ApiClient } from '@/services/engine/ApiClient';
import { RequestValidator } from '@/services/engine/RequestValidator';
import { ResponseMapper } from '@/services/engine/ResponseMapper';
import { ResponseValidator } from '@/services/engine/ResponseValidator';
import type {
  AdapterResponse,
  MockFixtureScenario,
  NormalizedAnimeDetails,
  NormalizedEpisode,
  NormalizedMediaSummary,
  NormalizedPlaybackSource,
  NormalizedSubtitleTrack,
  ProviderAdapter,
  ProviderConnectionResult,
  ProviderRecord,
} from '@/types/providerEngine';

export const providerAdapter: ProviderAdapter = {
  id: 'aniflix-central-adapter',

  validateConfig(provider: ProviderRecord) {
    return RequestValidator.validateProviderConfig(provider);
  },

  async testConnection(
    provider: ProviderRecord,
    scenario: MockFixtureScenario = 'auto'
  ): Promise<ProviderConnectionResult> {
    const checkedAt = new Date().toISOString();

    if (provider.isInformationalOnly) {
      return {
        status: 'not_configured',
        latencyMs: 0,
        contentType: 'application/json',
        httpStatus: null,
        message: 'Informational metadata reference only (connection & torrent extraction disabled).',
        validatedSampleCount: 0,
        sampleTitles: [],
        missingFields: [],
        checkedAt,
      };
    }

    if (!provider.baseUrl.trim()) {
      return {
        status: 'not_configured',
        latencyMs: 0,
        contentType: 'application/json',
        httpStatus: null,
        message: 'Not Configured: Add a valid HTTPS Base URL first.',
        validatedSampleCount: 0,
        sampleTitles: [],
        missingFields: [],
        checkedAt,
      };
    }

    const exec = await ApiClient.execute({
      provider,
      endpointKey: 'search',
      variables: { query: 'kurotsuki' },
      scenario,
    });

    if (!exec.ok || !exec.response) {
      return {
        status: exec.errorStatus ?? 'unavailable',
        latencyMs: 0,
        contentType: 'application/json',
        httpStatus: exec.errorStatus === 'auth_failed' ? 401 : null,
        message: exec.errorMessage ?? 'Connection test failed.',
        validatedSampleCount: 0,
        sampleTitles: [],
        missingFields: [],
        checkedAt,
      };
    }

    const validation = ResponseValidator.validateHttpAndSchema(provider, exec.response);
    if (!validation.valid) {
      return {
        status: validation.status,
        latencyMs: exec.response.latencyMs,
        contentType: exec.response.contentType,
        httpStatus: exec.response.httpStatus,
        message: validation.error ?? 'Invalid response.',
        validatedSampleCount: 0,
        sampleTitles: [],
        missingFields: validation.missingFields,
        checkedAt,
      };
    }

    const mapped = ResponseMapper.mapMediaList(provider, exec.response.payload);
    return {
      status: 'connected',
      latencyMs: exec.response.latencyMs,
      contentType: exec.response.contentType,
      httpStatus: exec.response.httpStatus,
      message: `Connected (${exec.response.latencyMs} ms) · Mapped ${mapped.length} normalized items`,
      validatedSampleCount: mapped.length,
      sampleTitles: mapped.map((m) => m.title),
      missingFields: [],
      checkedAt,
    };
  },

  async search(provider: ProviderRecord, query: string): Promise<AdapterResponse<NormalizedMediaSummary[]>> {
    if (!provider.capabilities.search) {
      return { ok: false, status: 'unavailable', error: 'Search disabled for provider.', latencyMs: 0 };
    }
    const exec = await ApiClient.execute({
      provider,
      endpointKey: 'search',
      variables: { query },
    });
    if (!exec.ok || !exec.response) {
      return { ok: false, status: exec.errorStatus ?? 'unavailable', error: exec.errorMessage, latencyMs: 0 };
    }
    const validation = ResponseValidator.validateHttpAndSchema(provider, exec.response);
    if (!validation.valid) {
      return { ok: false, status: validation.status, error: validation.error, latencyMs: exec.response.latencyMs };
    }
    const items = ResponseMapper.mapMediaList(provider, exec.response.payload);
    const q = query.trim().toLowerCase();
    return {
      ok: true,
      status: 'connected',
      data: q ? items.filter((i) => i.title.toLowerCase().includes(q)) : items,
      latencyMs: exec.response.latencyMs,
    };
  },

  async getAnimeDetails(
    provider: ProviderRecord,
    externalId: string
  ): Promise<AdapterResponse<NormalizedAnimeDetails>> {
    const exec = await ApiClient.execute({
      provider,
      endpointKey: 'animeDetails',
      variables: { id: externalId },
    });
    if (!exec.ok || !exec.response) {
      return { ok: false, status: exec.errorStatus ?? 'unavailable', error: exec.errorMessage, latencyMs: 0 };
    }
    const details = ResponseMapper.mapAnimeDetails(provider, exec.response.payload, externalId);
    if (!details) {
      return {
        ok: false,
        status: 'invalid_response',
        error: 'Unable to map anime details fields.',
        latencyMs: exec.response.latencyMs,
      };
    }
    return { ok: true, status: 'connected', data: details, latencyMs: exec.response.latencyMs };
  },

  async getMovieDetails(
    provider: ProviderRecord,
    externalId: string
  ): Promise<AdapterResponse<NormalizedMediaSummary>> {
    const exec = await ApiClient.execute({
      provider,
      endpointKey: 'movieDetails',
      variables: { id: externalId },
    });
    if (!exec.ok || !exec.response) {
      return { ok: false, status: exec.errorStatus ?? 'unavailable', error: exec.errorMessage, latencyMs: 0 };
    }
    const details = ResponseMapper.mapAnimeDetails(provider, exec.response.payload, externalId);
    if (!details) {
      return {
        ok: false,
        status: 'invalid_response',
        error: 'Unable to map movie details fields.',
        latencyMs: exec.response.latencyMs,
      };
    }
    return {
      ok: true,
      status: 'connected',
      data: { ...details, mediaType: 'movie' },
      latencyMs: exec.response.latencyMs,
    };
  },

  async getSeasonsAndEpisodes(
    provider: ProviderRecord,
    externalId: string,
    season = 1
  ): Promise<AdapterResponse<NormalizedEpisode[]>> {
    const exec = await ApiClient.execute({
      provider,
      endpointKey: 'episodes',
      variables: { id: externalId, season: String(season) },
    });
    if (!exec.ok || !exec.response) {
      return { ok: false, status: exec.errorStatus ?? 'unavailable', error: exec.errorMessage, latencyMs: 0 };
    }
    const episodes = ResponseMapper.mapEpisodes(provider, exec.response.payload);
    return { ok: true, status: 'connected', data: episodes, latencyMs: exec.response.latencyMs };
  },

  async getSubtitles(
    provider: ProviderRecord,
    externalId: string
  ): Promise<AdapterResponse<NormalizedSubtitleTrack[]>> {
    const exec = await ApiClient.execute({
      provider,
      endpointKey: 'subtitles',
      variables: { id: externalId },
    });
    if (!exec.ok || !exec.response) {
      return { ok: false, status: exec.errorStatus ?? 'unavailable', error: exec.errorMessage, latencyMs: 0 };
    }
    return {
      ok: true,
      status: 'connected',
      data: ResponseMapper.mapSubtitles(exec.response.payload),
      latencyMs: exec.response.latencyMs,
    };
  },

  async getPlaybackSources(
    provider: ProviderRecord,
    episodeExternalId: string
  ): Promise<AdapterResponse<NormalizedPlaybackSource[]>> {
    if (
      provider.category !== 'authorized_playback_provider' &&
      provider.category !== 'official_video_provider'
    ) {
      return {
        ok: false,
        status: 'unavailable',
        error: 'Metadata/subtitle providers do not grant video playback rights.',
        latencyMs: 0,
      };
    }
    const exec = await ApiClient.execute({
      provider,
      endpointKey: 'playbackSources',
      variables: { episodeId: episodeExternalId },
    });
    if (!exec.ok || !exec.response) {
      return { ok: false, status: exec.errorStatus ?? 'unavailable', error: exec.errorMessage, latencyMs: 0 };
    }
    return {
      ok: true,
      status: 'connected',
      data: ResponseMapper.mapPlaybackSources(provider, exec.response.payload),
      latencyMs: exec.response.latencyMs,
    };
  },
};

export const declarativeJsonProviderAdapter = providerAdapter;
