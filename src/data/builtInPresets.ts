import type {
  BuiltInProviderPreset,
  ProviderCapabilities,
  ProviderCategory,
  ProviderEndpoints,
  ProviderFieldMapping,
  ResponseSchemaPreset,
} from '@/types/providerEngine';

export const PROVIDER_CATEGORY_LABELS: Record<
  ProviderCategory,
  { label: string; description: string; grantsStreaming: boolean }
> = {
  anime_metadata: {
    label: 'Anime Metadata',
    description: 'Titles, synopses, ratings, staff, characters & artwork only.',
    grantsStreaming: false,
  },
  movie_metadata: {
    label: 'Movie Metadata',
    description: 'Theatrical anime film metadata & cast only.',
    grantsStreaming: false,
  },
  search: {
    label: 'Search',
    description: 'Catalog search indexing without playback rights.',
    grantsStreaming: false,
  },
  release_schedule: {
    label: 'Release Schedule',
    description: 'Airing calendars & release metadata references only.',
    grantsStreaming: false,
  },
  subtitle_provider: {
    label: 'Subtitle Provider',
    description: 'Subtitle search & VTT/SRT/ASS track integration.',
    grantsStreaming: false,
  },
  official_video_provider: {
    label: 'Official Video Provider',
    description: 'Official channel metadata & permitted embed/playback workflows.',
    grantsStreaming: true,
  },
  authorized_playback_provider: {
    label: 'Authorized Playback Provider',
    description: 'Licensed or user-authorized playback stream metadata.',
    grantsStreaming: true,
  },
};

export const DEFAULT_PROVIDER_ENDPOINTS: ProviderEndpoints = {
  search: { path: '/search?q={{query}}', method: 'GET' },
  animeDetails: { path: '/anime/{{id}}', method: 'GET' },
  movieDetails: { path: '/movies/{{id}}', method: 'GET' },
  episodes: { path: '/anime/{{id}}/episodes?season={{season}}', method: 'GET' },
  schedule: { path: '/schedule', method: 'GET' },
  subtitles: { path: '/subtitles?anime={{id}}', method: 'GET' },
  playbackSources: { path: '/sources/{{episodeId}}', method: 'GET' },
};

export const SCHEMA_DEFAULT_MAPPINGS: Record<ResponseSchemaPreset, ProviderFieldMapping> = {
  'aniflix-normalized-v1': {
    itemsPath: 'data.results',
    idField: 'id',
    titleField: 'title',
    typeField: 'type',
    posterField: 'posterUrl',
    synopsisField: 'synopsis',
    scoreField: 'score',
    yearField: 'year',
    episodesPath: 'data.episodes',
    streamUrlField: 'url',
  },
  'graphql-media-page': {
    itemsPath: 'data.Page.media',
    idField: 'id',
    titleField: 'title.romaji',
    typeField: 'format',
    posterField: 'coverImage.large',
    synopsisField: 'description',
    scoreField: 'averageScore',
    yearField: 'seasonYear',
    episodesPath: 'data.Media.streamingEpisodes',
    streamUrlField: 'url',
  },
  'nested-data-envelope': {
    itemsPath: 'payload.catalog',
    idField: 'slug',
    titleField: 'name',
    typeField: 'kind',
    posterField: 'artwork.poster',
    synopsisField: 'overview',
    scoreField: 'rating_10',
    yearField: 'released_year',
    episodesPath: 'payload.chapters',
    streamUrlField: 'manifest_url',
  },
  'custom-json-map': {
    itemsPath: 'items',
    idField: 'id',
    titleField: 'title',
    typeField: 'format',
    posterField: 'cover',
    synopsisField: 'description',
    scoreField: 'score',
    yearField: 'year',
    episodesPath: 'episodes',
    streamUrlField: 'stream',
  },
};

export const EMPTY_CAPABILITIES: ProviderCapabilities = {
  animeMetadata: false,
  movieMetadata: false,
  search: false,
  animeDetails: false,
  seasonsAndEpisodes: false,
  releaseSchedule: false,
  subtitleIntegration: false,
  officialVideoEmbed: false,
  playbackSourceMetadata: false,
};

/**
 * Built-in Provider Presets.
 * IMPORTANT: Presets never pretend to be connected and do not invent unauthorized schemas or keys.
 */
export const BUILT_IN_PROVIDER_PRESETS: BuiltInProviderPreset[] = [
  {
    id: 'preset-anilist',
    name: 'AniList',
    shortCode: 'AL',
    category: 'anime_metadata',
    protocolType: 'GRAPHQL',
    streamProtocol: 'NONE',
    defaultBaseUrl: '',
    documentationUrl: 'https://github.com/AniList/docs',
    summary:
      'GraphQL anime metadata source for search, titles, descriptions, artwork, staff, characters, and airing schedules.',
    complianceNote:
      'Verify official GraphQL endpoint & rate-limit policy in https://github.com/AniList/docs before enabling live calls. Metadata access does not grant video streaming rights.',
    isInformationalOnly: false,
    requiresCredentialsToConnect: false,
    defaultAuthType: 'none',
    defaultHeaderName: 'Authorization',
    defaultQueryParamName: 'api_key',
    defaultResponseSchema: 'graphql-media-page',
    defaultRequestBodyTemplate:
      'query ($search: String) { Page(perPage: 10) { media(search: $search, type: ANIME) { id title { romaji } } } }',
    defaultEndpoints: {
      ...DEFAULT_PROVIDER_ENDPOINTS,
      search: { path: '/graphql', method: 'POST' },
      animeDetails: { path: '/graphql', method: 'POST' },
      schedule: { path: '/graphql', method: 'POST' },
    },
    capabilities: {
      ...EMPTY_CAPABILITIES,
      animeMetadata: true,
      search: true,
      animeDetails: true,
      releaseSchedule: true,
    },
  },
  {
    id: 'preset-opensubtitles',
    name: 'OpenSubtitles',
    shortCode: 'OS',
    category: 'subtitle_provider',
    protocolType: 'REST',
    streamProtocol: 'NONE',
    defaultBaseUrl: '',
    documentationUrl: 'https://www.opensubtitles.com/',
    summary: 'Subtitle search and multi-language subtitle file integration.',
    complianceNote:
      'Requires your own OpenSubtitles API key & documented endpoint/headers per https://www.opensubtitles.com/ terms. Provides subtitle tracks only.',
    isInformationalOnly: false,
    requiresCredentialsToConnect: true,
    defaultAuthType: 'api_key_header',
    defaultHeaderName: 'Api-Key',
    defaultQueryParamName: 'api_key',
    defaultResponseSchema: 'custom-json-map',
    defaultRequestBodyTemplate: '',
    defaultEndpoints: {
      ...DEFAULT_PROVIDER_ENDPOINTS,
      subtitles: { path: '/subtitles?query={{query}}', method: 'GET' },
    },
    capabilities: {
      ...EMPTY_CAPABILITIES,
      search: true,
      subtitleIntegration: true,
    },
  },
  {
    id: 'preset-youtube-official',
    name: 'YouTube Official',
    shortCode: 'YT',
    category: 'official_video_provider',
    protocolType: 'REST',
    streamProtocol: 'EMBED',
    defaultBaseUrl: '',
    documentationUrl: 'https://developers.google.com/youtube/v3',
    summary:
      'Official channel/video metadata and permitted embed workflows for manually configured official anime channels.',
    complianceNote:
      'Use only official API/embed workflows and manually configured official channel IDs. Never scrape YouTube or bypass playback restrictions.',
    isInformationalOnly: false,
    requiresCredentialsToConnect: true,
    defaultAuthType: 'query_param',
    defaultHeaderName: 'Authorization',
    defaultQueryParamName: 'key',
    defaultResponseSchema: 'custom-json-map',
    defaultRequestBodyTemplate: '',
    defaultEndpoints: DEFAULT_PROVIDER_ENDPOINTS,
    capabilities: {
      ...EMPTY_CAPABILITIES,
      animeMetadata: true,
      search: true,
      officialVideoEmbed: true,
    },
  },
  {
    id: 'preset-anime-tosho',
    name: 'Anime Tosho',
    shortCode: 'AT',
    category: 'release_schedule',
    protocolType: 'REST',
    streamProtocol: 'NONE',
    defaultBaseUrl: '',
    documentationUrl: 'https://animetosho.org/',
    summary:
      'Release Metadata Reference only. Documents public JSON/RSS and Newznab/Torznab feed capabilities for informational tracking.',
    complianceNote:
      'Informational reference only: torrent searching, unauthorized download links, stream extraction, and playback integration are intentionally disabled.',
    isInformationalOnly: true,
    requiresCredentialsToConnect: false,
    defaultAuthType: 'none',
    defaultHeaderName: 'Authorization',
    defaultQueryParamName: 'api_key',
    defaultResponseSchema: 'custom-json-map',
    defaultRequestBodyTemplate: '',
    defaultEndpoints: DEFAULT_PROVIDER_ENDPOINTS,
    capabilities: {
      ...EMPTY_CAPABILITIES,
      releaseSchedule: true,
    },
  },
];
