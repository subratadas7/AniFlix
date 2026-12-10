export type ProviderProtocolType = 'REST' | 'GRAPHQL';

export type ProviderCategory =
  | 'anime_metadata'
  | 'movie_metadata'
  | 'search'
  | 'release_schedule'
  | 'subtitle_provider'
  | 'official_video_provider'
  | 'authorized_playback_provider';

export type ProviderAuthType =
  | 'none'
  | 'bearer'
  | 'api_key_header'
  | 'query_param'
  | 'basic';

export type AllowedHttpMethod = 'GET' | 'POST';

export type ProviderConnectionStatus =
  | 'not_configured'
  | 'not_connected'
  | 'connected'
  | 'auth_failed'
  | 'invalid_response'
  | 'rate_limited'
  | 'unavailable';

export type ResponseSchemaPreset =
  | 'aniflix-normalized-v1'
  | 'graphql-media-page'
  | 'nested-data-envelope'
  | 'custom-json-map';

export interface ProviderCapabilities {
  animeMetadata: boolean;
  movieMetadata: boolean;
  search: boolean;
  animeDetails: boolean;
  seasonsAndEpisodes: boolean;
  releaseSchedule: boolean;
  subtitleIntegration: boolean;
  officialVideoEmbed: boolean;
  playbackSourceMetadata: boolean;
}

export interface ProviderEndpointConfig {
  path: string;
  method: AllowedHttpMethod;
}

export interface ProviderEndpoints {
  search: ProviderEndpointConfig;
  animeDetails: ProviderEndpointConfig;
  movieDetails: ProviderEndpointConfig;
  episodes: ProviderEndpointConfig;
  schedule: ProviderEndpointConfig;
  subtitles: ProviderEndpointConfig;
  playbackSources: ProviderEndpointConfig;
}

export interface KeyValuePair {
  key: string;
  value: string;
}

export interface ProviderAuthConfig {
  type: ProviderAuthType;
  headerName: string;
  queryParamName: string;
  /** Non-reversible masked preview only; raw secret lives in volatile/server vault. */
  secretHint: string | null;
  /** Opaque reference ID pointing to CredentialVault (never plaintext secret). */
  credentialRefId: string | null;
  hasStoredSecret: boolean;
}

export interface ProviderFieldMapping {
  itemsPath: string;
  idField: string;
  titleField: string;
  typeField: string;
  posterField: string;
  synopsisField: string;
  scoreField: string;
  yearField: string;
  episodesPath: string;
  streamUrlField: string;
}

export interface ProviderRetryPolicy {
  maxRetries: number;
  backoffMs: number;
}

export interface ProviderHealthSnapshot {
  status: ProviderConnectionStatus;
  lastStatusMessage: string;
  lastTestedAt: string | null;
  lastLatencyMs: number | null;
  consecutiveFailures: number;
  validatedSampleCount: number;
}

export interface ProviderRecord {
  id: string;
  ownerUserId: string;
  presetId: string | null;
  isBuiltInPreset: boolean;
  isInformationalOnly: boolean;
  name: string;
  shortCode: string;
  category: ProviderCategory;
  protocolType: ProviderProtocolType;
  streamProtocol: 'HLS' | 'DASH' | 'MP4' | 'EMBED' | 'NONE';
  baseUrl: string;
  documentationUrl?: string;
  complianceNote?: string;
  officialChannels?: string[];
  region: string;
  priority: number;
  enabled: boolean;
  setupMode: 'quick' | 'advanced';
  auth: ProviderAuthConfig;
  endpoints: ProviderEndpoints;
  headers: KeyValuePair[];
  queryParams: KeyValuePair[];
  requestBodyTemplate: string;
  timeoutMs: number;
  retryPolicy: ProviderRetryPolicy;
  responseSchema: ResponseSchemaPreset;
  fieldMapping: ProviderFieldMapping;
  capabilities: ProviderCapabilities;
  health: ProviderHealthSnapshot;
  createdAt: string;
  updatedAt: string;
}

export interface BuiltInProviderPreset {
  id: string;
  name: string;
  shortCode: string;
  category: ProviderCategory;
  protocolType: ProviderProtocolType;
  streamProtocol: ProviderRecord['streamProtocol'];
  defaultBaseUrl: string;
  documentationUrl: string;
  summary: string;
  complianceNote: string;
  isInformationalOnly: boolean;
  requiresCredentialsToConnect: boolean;
  defaultAuthType: ProviderAuthType;
  defaultHeaderName: string;
  defaultQueryParamName: string;
  defaultResponseSchema: ResponseSchemaPreset;
  defaultRequestBodyTemplate: string;
  defaultEndpoints: ProviderEndpoints;
  capabilities: ProviderCapabilities;
}

/**
 * Normalized AniFlix catalog, subtitle, schedule & playback models.
 */
export type NormalizedAnimeFormat = 'anime' | 'movie' | 'ova' | 'ona' | 'special';

export interface NormalizedMediaSummary {
  externalId: string;
  providerId: string;
  title: string;
  originalTitle?: string;
  mediaType: NormalizedAnimeFormat;
  posterUrl?: string;
  backdropUrl?: string;
  synopsis?: string;
  score?: number;
  year?: number;
  genres: string[];
  status?: string;
  episodeCount?: number;
}

export interface NormalizedAnimeDetails extends NormalizedMediaSummary {
  studio?: string;
  seasonsCount?: number;
  rating?: string;
}

export interface NormalizedEpisode {
  externalId: string;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  durationLabel?: string;
  synopsis?: string;
  thumbnailUrl?: string;
}

export interface NormalizedSubtitleTrack {
  id: string;
  language: string;
  format: 'VTT' | 'SRT' | 'ASS';
  label: string;
}

export interface NormalizedPlaybackSource {
  streamUrl: string;
  protocol: 'HLS' | 'DASH' | 'MP4' | 'EMBED';
  qualityLabel: string;
  isDub: boolean;
  subtitleLanguages: string[];
  audioLanguages: string[];
}

export interface ProviderConnectionResult {
  status: ProviderConnectionStatus;
  latencyMs: number;
  contentType: string;
  httpStatus: number | null;
  message: string;
  validatedSampleCount: number;
  sampleTitles: string[];
  missingFields: string[];
  checkedAt: string;
}

export interface AdapterResponse<T> {
  ok: boolean;
  status: ProviderConnectionStatus;
  data?: T;
  error?: string;
  latencyMs: number;
}

export type MockFixtureScenario =
  | 'auto'
  | 'valid'
  | 'auth_failed'
  | 'invalid_response'
  | 'rate_limited'
  | 'unavailable';

export interface ProviderAdapter {
  readonly id: string;
  validateConfig(provider: ProviderRecord): { valid: boolean; errors: string[] };
  testConnection(
    provider: ProviderRecord,
    scenario?: MockFixtureScenario
  ): Promise<ProviderConnectionResult>;
  search(
    provider: ProviderRecord,
    query: string
  ): Promise<AdapterResponse<NormalizedMediaSummary[]>>;
  getAnimeDetails(
    provider: ProviderRecord,
    externalId: string
  ): Promise<AdapterResponse<NormalizedAnimeDetails>>;
  getMovieDetails(
    provider: ProviderRecord,
    externalId: string
  ): Promise<AdapterResponse<NormalizedMediaSummary>>;
  getSeasonsAndEpisodes(
    provider: ProviderRecord,
    externalId: string,
    season?: number
  ): Promise<AdapterResponse<NormalizedEpisode[]>>;
  getSubtitles(
    provider: ProviderRecord,
    externalId: string
  ): Promise<AdapterResponse<NormalizedSubtitleTrack[]>>;
  getPlaybackSources(
    provider: ProviderRecord,
    episodeExternalId: string
  ): Promise<AdapterResponse<NormalizedPlaybackSource[]>>;
}

export type AnimeProviderAdapter = ProviderAdapter;

/**
 * Secret-free exportable provider payload for safe Import/Export JSON.
 */
export interface ExportedProviderBundle {
  schemaVersion: 'aniflix-provider-export-v1';
  exportedAt: string;
  providers: Omit<ProviderRecord, 'id' | 'ownerUserId' | 'auth' | 'health'>[];
  authHints: {
    providerName: string;
    authType: ProviderAuthType;
    headerName: string;
    queryParamName: string;
  }[];
}

/**
 * Future Supabase Postgres + Vault schema reference (Phase 5 integration).
 */
export interface SupabaseUserProviderRow {
  id: string;
  owner_user_id: string;
  name: string;
  category: ProviderCategory;
  protocol_type: ProviderProtocolType;
  base_url: string;
  auth_type: ProviderAuthType;
  vault_secret_id: string | null;
  priority: number;
  enabled: boolean;
  config_json: Omit<ProviderRecord, 'id' | 'ownerUserId' | 'auth' | 'health'>;
  created_at: string;
  updated_at: string;
}
