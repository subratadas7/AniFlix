import {
  DEFAULT_PROVIDER_ENDPOINTS,
  EMPTY_CAPABILITIES,
  SCHEMA_DEFAULT_MAPPINGS,
} from '@/data/builtInPresets';
import type {
  ProviderAuthType,
  ProviderCategory,
  ProviderProtocolType,
  ProviderRecord,
  ResponseSchemaPreset,
} from '@/types/providerEngine';

export interface MockFixtureBundle {
  fixtureHost: string;
  requiresAuth: boolean;
  simulatedStatusCode: 200 | 401 | 429 | 503;
  contentType: string;
  simulatedLatencyMs: number;
  searchResponse: unknown;
  animeDetailsResponse: unknown;
  movieDetailsResponse: unknown;
  episodesResponse: unknown;
  subtitlesResponse: unknown;
  playbackResponse: unknown;
}

export const MOCK_PROVIDER_FIXTURES: Record<string, MockFixtureBundle> = {
  'api.anicore-fixture.mock': {
    fixtureHost: 'api.anicore-fixture.mock',
    requiresAuth: true,
    simulatedStatusCode: 200,
    contentType: 'application/json',
    simulatedLatencyMs: 44,
    searchResponse: {
      data: {
        results: [
          {
            id: 'kurotsuki-eclipse',
            title: 'Kurotsuki: Eclipse Protocol',
            type: 'anime',
            posterUrl: 'local://poster-eclipse',
            synopsis: 'A disgraced blade-tuner inherits a forbidden obsidian core.',
            score: 9.2,
            year: 2026,
            genres: ['Dark Fantasy', 'Action'],
          },
          {
            id: 'movie-solstice-zero',
            title: 'Solstice Zero: The Violet Ark',
            type: 'movie',
            posterUrl: 'local://poster-movie-zero',
            synopsis: 'Two estranged pilots race to synchronize an orbital ark.',
            score: 9.4,
            year: 2026,
            genres: ['Sci-Fi', 'Action'],
          },
        ],
      },
    },
    animeDetailsResponse: {
      data: {
        id: 'kurotsuki-eclipse',
        title: 'Kurotsuki: Eclipse Protocol',
        studio: 'Studio Vesper',
        score: 9.2,
        year: 2026,
        synopsis: 'A disgraced blade-tuner inherits a forbidden obsidian core.',
      },
    },
    movieDetailsResponse: {
      data: {
        id: 'movie-solstice-zero',
        title: 'Solstice Zero: The Violet Ark',
        score: 9.4,
        year: 2026,
        synopsis: 'Two estranged pilots race to synchronize an orbital ark.',
      },
    },
    episodesResponse: {
      data: {
        episodes: [
          { id: 'kurotsuki-ep-1', seasonNumber: 1, episodeNumber: 1, title: 'Ashen Meridian', durationLabel: '24m' },
          { id: 'kurotsuki-ep-2', seasonNumber: 1, episodeNumber: 2, title: 'The Obsidian Contract', durationLabel: '24m' },
        ],
      },
    },
    subtitlesResponse: {
      data: {
        subtitles: [
          { id: 'sub-en', language: 'English', label: 'English (Official)' },
          { id: 'sub-jp', language: 'Japanese', label: 'Japanese CC' },
        ],
      },
    },
    playbackResponse: {
      data: {
        sources: [
          {
            url: 'https://fixture-cdn.anicore.mock/hls/kurotsuki-ep-1/master.m3u8',
            qualityLabel: '1080p',
            isDub: false,
          },
        ],
      },
    },
  },

  'graphql.metadata-fixture.mock': {
    fixtureHost: 'graphql.metadata-fixture.mock',
    requiresAuth: false,
    simulatedStatusCode: 200,
    contentType: 'application/graphql-response+json',
    simulatedLatencyMs: 62,
    searchResponse: {
      data: {
        Page: {
          media: [
            {
              id: 10101,
              title: { romaji: 'Kurotsuki: Eclipse Protocol' },
              format: 'TV',
              coverImage: { large: 'local://poster-eclipse' },
              description: 'Mock GraphQL metadata response.',
              averageScore: 92,
              seasonYear: 2026,
            },
          ],
        },
      },
    },
    animeDetailsResponse: {
      data: {
        Media: {
          id: 10101,
          title: { romaji: 'Kurotsuki: Eclipse Protocol' },
          description: 'Mock GraphQL metadata detail.',
          averageScore: 92,
          seasonYear: 2026,
        },
      },
    },
    movieDetailsResponse: { data: {} },
    episodesResponse: {
      data: {
        Media: {
          streamingEpisodes: [
            { id: 'gql-ep-1', title: 'Episode 1 - Ashen Meridian' },
          ],
        },
      },
    },
    subtitlesResponse: { data: {} },
    playbackResponse: { data: {} },
  },

  'relay.kurostream-fixture.mock': {
    fixtureHost: 'relay.kurostream-fixture.mock',
    requiresAuth: true,
    simulatedStatusCode: 200,
    contentType: 'application/json',
    simulatedLatencyMs: 68,
    searchResponse: {
      payload: {
        catalog: [
          {
            slug: 'neon-shinjuku-2099',
            name: 'Neon Shinjuku 2099',
            kind: 'anime',
            artwork: { poster: 'local://poster-cyber' },
            overview: 'A neural courier uncovers a synthetic afterlife in Shinjuku.',
            rating_10: 8.9,
            released_year: 2026,
          },
        ],
      },
    },
    animeDetailsResponse: {
      payload: {
        slug: 'neon-shinjuku-2099',
        name: 'Neon Shinjuku 2099',
        overview: 'A neural courier uncovers a synthetic afterlife in Shinjuku.',
        rating_10: 8.9,
        released_year: 2026,
      },
    },
    movieDetailsResponse: { payload: {} },
    episodesResponse: {
      payload: {
        chapters: [
          { id: 'shinjuku-ep-1', seasonNumber: 1, episodeNumber: 1, title: 'Signal in the Fog', durationLabel: '24m' },
        ],
      },
    },
    subtitlesResponse: { payload: {} },
    playbackResponse: {
      payload: {
        sources: [
          {
            manifest_url: 'https://fixture-cdn.kurostream.mock/hls/shinjuku-1.m3u8',
            qualityLabel: '1080p',
            isDub: true,
          },
        ],
      },
    },
  },

  'broken.schema-fixture.mock': {
    fixtureHost: 'broken.schema-fixture.mock',
    requiresAuth: false,
    simulatedStatusCode: 200,
    contentType: 'application/json',
    simulatedLatencyMs: 52,
    searchResponse: { unexpected_root: { wrong_key: [{ missing_fields: true }] } },
    animeDetailsResponse: {},
    movieDetailsResponse: {},
    episodesResponse: {},
    subtitlesResponse: {},
    playbackResponse: {},
  },

  'limited.node-fixture.mock': {
    fixtureHost: 'limited.node-fixture.mock',
    requiresAuth: false,
    simulatedStatusCode: 429,
    contentType: 'application/json',
    simulatedLatencyMs: 91,
    searchResponse: { error: 'Rate limit exceeded.' },
    animeDetailsResponse: {},
    movieDetailsResponse: {},
    episodesResponse: {},
    subtitlesResponse: {},
    playbackResponse: {},
  },
};

export interface QuickFixturePreset {
  id: string;
  name: string;
  category: ProviderCategory;
  protocolType: ProviderProtocolType;
  baseUrl: string;
  authType: ProviderAuthType;
  headerName: string;
  queryParamName: string;
  responseSchema: ResponseSchemaPreset;
  requestBodyTemplate: string;
  region: string;
  description: string;
  demoApiKey: string;
}

export const QUICK_FIXTURE_PRESETS: QuickFixturePreset[] = [
  {
    id: 'fixture-anicore',
    name: 'AniCore REST Fixture',
    category: 'anime_metadata',
    protocolType: 'REST',
    baseUrl: 'https://api.anicore-fixture.mock/v2',
    authType: 'bearer',
    headerName: 'Authorization',
    queryParamName: 'api_key',
    responseSchema: 'aniflix-normalized-v1',
    requestBodyTemplate: '',
    region: 'Tokyo · Mock Fixture',
    description: 'Valid REST metadata fixture with Bearer auth (Connected).',
    demoApiKey: 'ani_demo_token_94a2',
  },
  {
    id: 'fixture-graphql',
    name: 'GraphQL Metadata Fixture',
    category: 'anime_metadata',
    protocolType: 'GRAPHQL',
    baseUrl: 'https://graphql.metadata-fixture.mock/graphql',
    authType: 'none',
    headerName: 'Authorization',
    queryParamName: 'api_key',
    responseSchema: 'graphql-media-page',
    requestBodyTemplate:
      'query ($search: String) { Page(perPage: 10) { media(search: $search, type: ANIME) { id title { romaji } } } }',
    region: 'Global · GraphQL Fixture',
    description: 'Valid GraphQL Page.media fixture demonstrating dot-path mapping.',
    demoApiKey: '',
  },
  {
    id: 'fixture-broken',
    name: 'Broken Schema Fixture',
    category: 'search',
    protocolType: 'REST',
    baseUrl: 'https://broken.schema-fixture.mock/v1',
    authType: 'none',
    headerName: 'Authorization',
    queryParamName: 'api_key',
    responseSchema: 'aniflix-normalized-v1',
    requestBodyTemplate: '',
    region: 'Test · Malformed',
    description: 'Mismatched JSON payload to verify Invalid Response status.',
    demoApiKey: '',
  },
  {
    id: 'fixture-ratelimit',
    name: 'Rate-Limited Fixture',
    category: 'release_schedule',
    protocolType: 'REST',
    baseUrl: 'https://limited.node-fixture.mock/v1',
    authType: 'none',
    headerName: 'Authorization',
    queryParamName: 'api_key',
    responseSchema: 'aniflix-normalized-v1',
    requestBodyTemplate: '',
    region: 'Test · 429',
    description: 'Simulates HTTP 429 to verify Rate Limited status.',
    demoApiKey: '',
  },
];

export function createSeededProvidersForUser(ownerUserId: string): ProviderRecord[] {
  const now = '2026-12-10T10:00:00.000Z';
  return [
    {
      id: `prov-${ownerUserId}-fixture-meta`,
      ownerUserId,
      presetId: null,
      isBuiltInPreset: false,
      isInformationalOnly: false,
      name: 'AniCore Metadata Fixture',
      shortCode: 'AM',
      category: 'anime_metadata',
      protocolType: 'REST',
      streamProtocol: 'NONE',
      baseUrl: 'https://api.anicore-fixture.mock/v2',
      region: 'Tokyo · Mock Fixture',
      priority: 1,
      enabled: true,
      setupMode: 'quick',
      auth: {
        type: 'bearer',
        headerName: 'Authorization',
        queryParamName: 'api_key',
        secretHint: '••••94a2',
        credentialRefId: `vref-${ownerUserId}-anicore`,
        hasStoredSecret: true,
      },
      endpoints: DEFAULT_PROVIDER_ENDPOINTS,
      headers: [{ key: 'Accept', value: 'application/json' }],
      queryParams: [{ key: 'lang', value: 'en' }],
      requestBodyTemplate: '',
      timeoutMs: 8000,
      retryPolicy: { maxRetries: 1, backoffMs: 300 },
      responseSchema: 'aniflix-normalized-v1',
      fieldMapping: SCHEMA_DEFAULT_MAPPINGS['aniflix-normalized-v1'],
      capabilities: {
        ...EMPTY_CAPABILITIES,
        animeMetadata: true,
        movieMetadata: true,
        search: true,
        animeDetails: true,
        seasonsAndEpisodes: true,
      },
      health: {
        status: 'not_connected',
        lastStatusMessage: 'Not connected yet. Run Test Connection to validate fixture & schema.',
        lastTestedAt: null,
        lastLatencyMs: null,
        consecutiveFailures: 0,
        validatedSampleCount: 0,
      },
      createdAt: now,
      updatedAt: now,
    },
  ];
}
