import {
  DEFAULT_PROVIDER_ENDPOINTS,
  EMPTY_CAPABILITIES,
  PROVIDER_CATEGORY_LABELS,
  SCHEMA_DEFAULT_MAPPINGS,
} from '@/data/builtInPresets';
import { createSeededProvidersForUser } from '@/data/mockProviderFixtures';
import { AuthenticationManager } from '@/services/engine/AuthenticationManager';
import { ProviderHealthService } from '@/services/engine/ProviderHealthService';
import { ENGINE_SECURITY_LIMITS, RequestValidator } from '@/services/engine/RequestValidator';
import type { CommunityUser } from '@/types/community';
import type {
  BuiltInProviderPreset,
  KeyValuePair,
  MockFixtureScenario,
  ProviderAuthType,
  ProviderCapabilities,
  ProviderCategory,
  ProviderConnectionResult,
  ProviderEndpoints,
  ProviderFieldMapping,
  ProviderProtocolType,
  ProviderRecord,
  ProviderRetryPolicy,
  ResponseSchemaPreset,
} from '@/types/providerEngine';

export interface SaveProviderInput {
  name: string;
  baseUrl: string;
  category: ProviderCategory;
  protocolType: ProviderProtocolType;
  streamProtocol?: ProviderRecord['streamProtocol'];
  presetId?: string | null;
  isBuiltInPreset?: boolean;
  isInformationalOnly?: boolean;
  documentationUrl?: string;
  complianceNote?: string;
  officialChannels?: string[];
  region?: string;
  setupMode: 'quick' | 'advanced';
  authType: ProviderAuthType;
  headerName?: string;
  queryParamName?: string;
  /** Raw secret entered by user; stored only in volatile memory vault, never persisted in storage. */
  apiKey?: string;
  endpoints?: ProviderEndpoints;
  headers?: KeyValuePair[];
  queryParams?: KeyValuePair[];
  requestBodyTemplate?: string;
  timeoutMs?: number;
  retryPolicy?: ProviderRetryPolicy;
  responseSchema?: ResponseSchemaPreset;
  fieldMapping?: ProviderFieldMapping;
  capabilities?: ProviderCapabilities;
}

export interface RegistryActionResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

function makeShortCode(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || 'PR';
}

function defaultStreamProtocolForCategory(
  category: ProviderCategory,
  requested?: ProviderRecord['streamProtocol']
): ProviderRecord['streamProtocol'] {
  if (!PROVIDER_CATEGORY_LABELS[category].grantsStreaming) {
    return 'NONE';
  }
  if (requested && requested !== 'NONE') return requested;
  return category === 'official_video_provider' ? 'EMBED' : 'HLS';
}

function normalizePriorityOrder(allProviders: ProviderRecord[], ownerUserId: string): ProviderRecord[] {
  const owned = allProviders
    .filter((p) => p.ownerUserId === ownerUserId)
    .sort((a, b) => a.priority - b.priority);
  const priorityMap = new Map<string, number>();
  owned.forEach((p, idx) => priorityMap.set(p.id, idx + 1));
  return allProviders.map((p) =>
    p.ownerUserId === ownerUserId ? { ...p, priority: priorityMap.get(p.id) ?? p.priority } : p
  );
}

export function ensureUserProvidersInitialized(
  allProviders: ProviderRecord[],
  user: CommunityUser
): ProviderRecord[] {
  if (user.role === 'guest') return allProviders;
  const hasAny = allProviders.some((p) => p.ownerUserId === user.id);
  if (hasAny) return allProviders;

  const seeded = createSeededProvidersForUser(user.id);
  AuthenticationManager.storeCredential(
    user.id,
    'ani_demo_token_94a2',
    `vref-${user.id}-anicore`
  );
  return [...allProviders, ...seeded];
}

export function listPrivateProvidersForUser(
  allProviders: ProviderRecord[],
  user: CommunityUser
): ProviderRecord[] {
  return allProviders
    .filter((p) => p.ownerUserId === user.id)
    .sort((a, b) => a.priority - b.priority);
}

export const listProvidersForUser = listPrivateProvidersForUser;

export function createProviderFromPreset(
  allProviders: ProviderRecord[],
  user: CommunityUser,
  preset: BuiltInProviderPreset
): RegistryActionResult<{ nextAll: ProviderRecord[]; created: ProviderRecord }> {
  const existing = allProviders.find(
    (p) => p.ownerUserId === user.id && p.presetId === preset.id
  );
  if (existing) {
    return { ok: true, data: { nextAll: allProviders, created: existing } };
  }

  if (user.role === 'guest' && preset.requiresCredentialsToConnect) {
    return {
      ok: false,
      error: `${preset.name} requires an API key. Sign in as Member or Admin to store credentials in your session vault, or add public non-secret providers as Guest.`,
    };
  }

  const ownedCount = allProviders.filter((p) => p.ownerUserId === user.id).length;
  const now = new Date().toISOString();

  const created: ProviderRecord = {
    id: `prov-${user.id}-${preset.id}-${Date.now()}`,
    ownerUserId: user.id,
    presetId: preset.id,
    isBuiltInPreset: true,
    isInformationalOnly: preset.isInformationalOnly,
    name: preset.name,
    shortCode: preset.shortCode,
    category: preset.category,
    protocolType: preset.protocolType,
    streamProtocol: preset.streamProtocol,
    baseUrl: preset.defaultBaseUrl,
    documentationUrl: preset.documentationUrl,
    complianceNote: preset.complianceNote,
    officialChannels: preset.id === 'preset-youtube-official' ? [] : undefined,
    region: 'Preset · Unconfigured',
    priority: ownedCount + 1,
    enabled: false,
    setupMode: 'advanced',
    auth: {
      type: user.role === 'guest' ? 'none' : preset.defaultAuthType,
      headerName: preset.defaultHeaderName,
      queryParamName: preset.defaultQueryParamName,
      secretHint: null,
      credentialRefId: null,
      hasStoredSecret: false,
    },
    endpoints: preset.defaultEndpoints,
    headers: [{ key: 'Accept', value: 'application/json' }],
    queryParams: [],
    requestBodyTemplate: preset.defaultRequestBodyTemplate,
    timeoutMs: ENGINE_SECURITY_LIMITS.defaultTimeoutMs,
    retryPolicy: { maxRetries: 1, backoffMs: 300 },
    responseSchema: preset.defaultResponseSchema,
    fieldMapping: SCHEMA_DEFAULT_MAPPINGS[preset.defaultResponseSchema],
    capabilities: preset.capabilities,
    health: {
      status: 'not_configured',
      lastStatusMessage: preset.isInformationalOnly
        ? 'Informational metadata reference only (not a streaming or torrent source).'
        : 'Not configured yet. Add your verified HTTPS Base URL and test connection.',
      lastTestedAt: null,
      lastLatencyMs: null,
      consecutiveFailures: 0,
      validatedSampleCount: 0,
    },
    createdAt: now,
    updatedAt: now,
  };

  return {
    ok: true,
    data: {
      created,
      nextAll: [created, ...allProviders],
    },
  };
}

export function createPrivateProvider(
  allProviders: ProviderRecord[],
  user: CommunityUser,
  input: SaveProviderInput
): RegistryActionResult<{ nextAll: ProviderRecord[]; created: ProviderRecord }> {
  if (user.role === 'guest' && (input.authType !== 'none' || Boolean(input.apiKey?.trim()))) {
    return {
      ok: false,
      error:
        'Guests can configure public non-secret providers locally. Sign in as Member or Admin to use authenticated providers.',
    };
  }

  const schema = input.responseSchema ?? 'aniflix-normalized-v1';
  const now = new Date().toISOString();

  let secretMeta = {
    credentialRefId: null as string | null,
    secretHint: null as string | null,
    hasStoredSecret: false,
  };

  if (input.authType !== 'none' && input.apiKey?.trim()) {
    secretMeta = AuthenticationManager.storeCredential(user.id, input.apiKey);
  }

  const ownedCount = allProviders.filter((p) => p.ownerUserId === user.id).length;
  const clampedTimeout = RequestValidator.validateTimeout(
    input.timeoutMs ?? ENGINE_SECURITY_LIMITS.defaultTimeoutMs
  ).clampedMs;

  const isInfoOnly = Boolean(input.isInformationalOnly);
  const candidate: ProviderRecord = {
    id: `prov-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    ownerUserId: user.id,
    presetId: input.presetId ?? null,
    isBuiltInPreset: Boolean(input.isBuiltInPreset),
    isInformationalOnly: isInfoOnly,
    name: input.name.trim(),
    shortCode: makeShortCode(input.name),
    category: input.category,
    protocolType: input.protocolType,
    streamProtocol: defaultStreamProtocolForCategory(input.category, input.streamProtocol),
    baseUrl: input.baseUrl.trim().replace(/\/+$/, ''),
    documentationUrl: input.documentationUrl,
    complianceNote: input.complianceNote,
    officialChannels: input.officialChannels,
    region: input.region?.trim() || 'Global',
    priority: ownedCount + 1,
    enabled: !isInfoOnly,
    setupMode: input.setupMode,
    auth: {
      type: input.authType,
      headerName: input.headerName?.trim() || 'Authorization',
      queryParamName: input.queryParamName?.trim() || 'api_key',
      ...secretMeta,
    },
    endpoints: input.endpoints ?? DEFAULT_PROVIDER_ENDPOINTS,
    headers: input.headers ?? [{ key: 'Accept', value: 'application/json' }],
    queryParams: input.queryParams ?? [],
    requestBodyTemplate: input.requestBodyTemplate ?? '',
    timeoutMs: clampedTimeout,
    retryPolicy: input.retryPolicy ?? { maxRetries: 1, backoffMs: 300 },
    responseSchema: schema,
    fieldMapping: input.fieldMapping ?? SCHEMA_DEFAULT_MAPPINGS[schema],
    capabilities: input.capabilities ?? {
      ...EMPTY_CAPABILITIES,
      animeMetadata: input.category === 'anime_metadata',
      movieMetadata: input.category === 'movie_metadata',
      search: input.category === 'search' || input.category === 'anime_metadata',
      releaseSchedule: input.category === 'release_schedule',
      subtitleIntegration: input.category === 'subtitle_provider',
      officialVideoEmbed: input.category === 'official_video_provider',
      playbackSourceMetadata: input.category === 'authorized_playback_provider',
    },
    health: {
      status:
        isInfoOnly || (input.authType !== 'none' && !secretMeta.hasStoredSecret)
          ? 'not_configured'
          : 'not_connected',
      lastStatusMessage: isInfoOnly
        ? 'Informational metadata reference only.'
        : input.authType !== 'none' && !secretMeta.hasStoredSecret
          ? 'Not Configured: Enter API key in volatile vault before testing.'
          : 'Not Connected: Run Test Connection to validate endpoint and schema.',
      lastTestedAt: null,
      lastLatencyMs: null,
      consecutiveFailures: 0,
      validatedSampleCount: 0,
    },
    createdAt: now,
    updatedAt: now,
  };

  const validation = RequestValidator.validateProviderConfig(candidate);
  if (!validation.valid) {
    if (secretMeta.credentialRefId) {
      AuthenticationManager.revokeCredential(user.id, secretMeta.credentialRefId);
    }
    return { ok: false, error: validation.errors[0] };
  }

  return {
    ok: true,
    data: {
      created: candidate,
      nextAll: normalizePriorityOrder([candidate, ...allProviders], user.id),
    },
  };
}

export function updatePrivateProvider(
  allProviders: ProviderRecord[],
  user: CommunityUser,
  providerId: string,
  input: SaveProviderInput
): RegistryActionResult<{ nextAll: ProviderRecord[]; updated: ProviderRecord }> {
  if (user.role === 'guest' && (input.authType !== 'none' || Boolean(input.apiKey?.trim()))) {
    return {
      ok: false,
      error:
        'Guests can only modify public non-secret providers. Sign in as Member or Admin for credentialed APIs.',
    };
  }

  const existing = allProviders.find((p) => p.id === providerId);
  if (!existing || existing.ownerUserId !== user.id) {
    return {
      ok: false,
      error: 'Permission denied: provider belongs to another user or does not exist.',
    };
  }

  const schema = input.responseSchema ?? existing.responseSchema;
  let auth = existing.auth;

  if (input.authType === 'none') {
    AuthenticationManager.revokeCredential(user.id, existing.auth.credentialRefId);
    auth = {
      type: 'none',
      headerName: input.headerName?.trim() || 'Authorization',
      queryParamName: input.queryParamName?.trim() || 'api_key',
      credentialRefId: null,
      secretHint: null,
      hasStoredSecret: false,
    };
  } else if (input.apiKey?.trim()) {
    const stored = AuthenticationManager.storeCredential(
      user.id,
      input.apiKey,
      existing.auth.credentialRefId
    );
    auth = {
      type: input.authType,
      headerName: input.headerName?.trim() || existing.auth.headerName,
      queryParamName: input.queryParamName?.trim() || existing.auth.queryParamName,
      ...stored,
    };
  } else {
    const hasSecret = AuthenticationManager.hasStoredCredential(user.id, existing.auth);
    auth = {
      ...existing.auth,
      type: input.authType,
      headerName: input.headerName?.trim() || existing.auth.headerName,
      queryParamName: input.queryParamName?.trim() || existing.auth.queryParamName,
      hasStoredSecret: hasSecret,
    };
  }

  const clampedTimeout = RequestValidator.validateTimeout(
    input.timeoutMs ?? existing.timeoutMs
  ).clampedMs;

  const isInfoOnly = existing.isInformationalOnly || Boolean(input.isInformationalOnly);
  const candidate: ProviderRecord = {
    ...existing,
    name: input.name.trim(),
    shortCode: makeShortCode(input.name),
    category: input.category,
    protocolType: input.protocolType,
    streamProtocol: defaultStreamProtocolForCategory(
      input.category,
      input.streamProtocol ?? existing.streamProtocol
    ),
    baseUrl: input.baseUrl.trim().replace(/\/+$/, ''),
    officialChannels: input.officialChannels ?? existing.officialChannels,
    region: input.region?.trim() || existing.region,
    setupMode: input.setupMode,
    auth,
    endpoints: input.endpoints ?? existing.endpoints,
    headers: input.headers ?? existing.headers,
    queryParams: input.queryParams ?? existing.queryParams,
    requestBodyTemplate: input.requestBodyTemplate ?? existing.requestBodyTemplate,
    timeoutMs: clampedTimeout,
    retryPolicy: input.retryPolicy ?? existing.retryPolicy,
    responseSchema: schema,
    fieldMapping: input.fieldMapping ?? existing.fieldMapping,
    capabilities: input.capabilities ?? existing.capabilities,
    health: {
      ...existing.health,
      status:
        isInfoOnly ||
        !input.baseUrl.trim() ||
        (auth.type !== 'none' && !auth.hasStoredSecret)
          ? 'not_configured'
          : 'not_connected',
      lastStatusMessage: isInfoOnly
        ? 'Informational metadata reference updated.'
        : 'Configuration updated. Run Test Connection to verify.',
    },
    updatedAt: new Date().toISOString(),
  };

  const validation = RequestValidator.validateProviderConfig(candidate);
  if (!validation.valid) {
    return { ok: false, error: validation.errors[0] };
  }

  return {
    ok: true,
    data: {
      updated: candidate,
      nextAll: allProviders.map((p) => (p.id === providerId ? candidate : p)),
    },
  };
}

export function deletePrivateProvider(
  allProviders: ProviderRecord[],
  user: CommunityUser,
  providerId: string
): RegistryActionResult<ProviderRecord[]> {
  const existing = allProviders.find((p) => p.id === providerId);
  if (!existing || existing.ownerUserId !== user.id) {
    return { ok: false, error: 'Permission denied: provider isolation enforced.' };
  }
  AuthenticationManager.revokeCredential(user.id, existing.auth.credentialRefId);
  const filtered = allProviders.filter((p) => p.id !== providerId);
  return {
    ok: true,
    data: normalizePriorityOrder(filtered, user.id),
  };
}

export function moveProviderPriority(
  allProviders: ProviderRecord[],
  user: CommunityUser,
  providerId: string,
  direction: 'up' | 'down'
): ProviderRecord[] {
  const owned = listPrivateProvidersForUser(allProviders, user);
  const idx = owned.findIndex((p) => p.id === providerId);
  if (idx === -1) return allProviders;

  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= owned.length) return allProviders;

  const current = owned[idx];
  const neighbor = owned[swapIdx];

  return allProviders.map((p) => {
    if (p.id === current.id) return { ...p, priority: neighbor.priority };
    if (p.id === neighbor.id) return { ...p, priority: current.priority };
    return p;
  });
}

export async function testPrivateProviderConnection(
  allProviders: ProviderRecord[],
  user: CommunityUser,
  providerId: string,
  scenario: MockFixtureScenario = 'auto'
): Promise<RegistryActionResult<{ result: ProviderConnectionResult; nextAll: ProviderRecord[] }>> {
  const target = allProviders.find((p) => p.id === providerId);
  if (!target || target.ownerUserId !== user.id) {
    return { ok: false, error: 'Permission denied: cannot test another user’s provider.' };
  }

  const { result, nextHealth } = await ProviderHealthService.checkProviderHealth(target, scenario);

  const nextAll = allProviders.map((p) =>
    p.id === providerId
      ? {
          ...p,
          health: nextHealth,
        }
      : p
  );

  return { ok: true, data: { result, nextAll } };
}
