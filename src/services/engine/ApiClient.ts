import { MOCK_PROVIDER_FIXTURES, type MockFixtureBundle } from '@/data/mockProviderFixtures';
import { AuthenticationManager } from '@/services/engine/AuthenticationManager';
import { RequestValidator } from '@/services/engine/RequestValidator';
import type { RawTransportResponse } from '@/services/engine/ResponseValidator';
import type {
  AllowedHttpMethod,
  MockFixtureScenario,
  ProviderEndpoints,
  ProviderRecord,
} from '@/types/providerEngine';

export interface ApiClientRequest {
  provider: ProviderRecord;
  endpointKey: keyof ProviderEndpoints;
  variables?: Record<string, string>;
  scenario?: MockFixtureScenario;
}

export interface ApiClientExecutionResult {
  ok: boolean;
  response?: RawTransportResponse;
  errorStatus?: 'not_configured' | 'auth_failed' | 'invalid_response' | 'rate_limited' | 'unavailable';
  errorMessage?: string;
}

const providerCallTimestamps = new Map<string, number[]>();
const CLIENT_RATE_WINDOW_MS = 30_000;
const CLIENT_MAX_CALLS_PER_WINDOW = 20;

function checkClientRateLimit(providerId: string): boolean {
  const now = Date.now();
  const recent = (providerCallTimestamps.get(providerId) ?? []).filter(
    (ts) => now - ts < CLIENT_RATE_WINDOW_MS
  );
  if (recent.length >= CLIENT_MAX_CALLS_PER_WINDOW) {
    return false;
  }
  recent.push(now);
  providerCallTimestamps.set(providerId, recent);
  return true;
}

function interpolateTemplate(template: string, variables: Record<string, string> = {}): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    encodeURIComponent(variables[key] ?? '')
  );
}

function resolveFixture(
  provider: ProviderRecord,
  scenario: MockFixtureScenario = 'auto'
): { fixture: MockFixtureBundle | null; forcedStatus?: number } {
  if (scenario === 'valid') {
    return {
      fixture:
        provider.protocolType === 'GRAPHQL'
          ? MOCK_PROVIDER_FIXTURES['graphql.metadata-fixture.mock']
          : MOCK_PROVIDER_FIXTURES['api.anicore-fixture.mock'],
    };
  }
  if (scenario === 'auth_failed') {
    return { fixture: MOCK_PROVIDER_FIXTURES['api.anicore-fixture.mock'], forcedStatus: 401 };
  }
  if (scenario === 'invalid_response') {
    return { fixture: MOCK_PROVIDER_FIXTURES['broken.schema-fixture.mock'] };
  }
  if (scenario === 'rate_limited') {
    return { fixture: MOCK_PROVIDER_FIXTURES['limited.node-fixture.mock'] };
  }
  if (scenario === 'unavailable') {
    return { fixture: null, forcedStatus: 503 };
  }

  try {
    const parsed = new URL(provider.baseUrl);
    return { fixture: MOCK_PROVIDER_FIXTURES[parsed.hostname.toLowerCase()] ?? null };
  } catch {
    return { fixture: null };
  }
}

function selectFixturePayload(
  fixture: MockFixtureBundle,
  endpointKey: keyof ProviderEndpoints
): unknown {
  switch (endpointKey) {
    case 'search':
      return fixture.searchResponse;
    case 'animeDetails':
      return fixture.animeDetailsResponse;
    case 'movieDetails':
      return fixture.movieDetailsResponse;
    case 'episodes':
      return fixture.episodesResponse;
    case 'subtitles':
      return fixture.subtitlesResponse;
    case 'playbackSources':
      return fixture.playbackResponse;
    case 'schedule':
      return fixture.searchResponse;
  }
}

/**
 * Central API Client supporting REST & GraphQL, timeout clamping, retry policy,
 * rate-limit protection, SSRF validation, and mock fixture execution in Phase 4.
 * Never executes arbitrary user code or issues unrestricted live requests to arbitrary hosts.
 */
export const ApiClient = {
  async execute(req: ApiClientRequest): Promise<ApiClientExecutionResult> {
    const { provider, endpointKey, variables = {}, scenario = 'auto' } = req;

    if (provider.isInformationalOnly) {
      return {
        ok: false,
        errorStatus: 'not_configured',
        errorMessage: 'Informational reference preset only — live fetching is intentionally disabled.',
      };
    }

    if (!provider.baseUrl.trim()) {
      return {
        ok: false,
        errorStatus: 'not_configured',
        errorMessage: 'Provider base URL is not configured yet.',
      };
    }

    const configCheck = RequestValidator.validateProviderConfig(provider);
    if (!configCheck.valid) {
      return {
        ok: false,
        errorStatus: 'invalid_response',
        errorMessage: configCheck.errors[0] ?? 'Invalid request configuration.',
      };
    }

    if (!checkClientRateLimit(provider.id)) {
      return {
        ok: false,
        errorStatus: 'rate_limited',
        errorMessage: 'Client-side rate limit reached for this provider. Please wait briefly.',
      };
    }

    const endpoint = provider.endpoints[endpointKey];
    const method: AllowedHttpMethod = endpoint.method;
    // Safe template interpolation only (never eval)
    void interpolateTemplate(endpoint.path, variables);
    if (method === 'POST' && provider.requestBodyTemplate) {
      void interpolateTemplate(provider.requestBodyTemplate, variables);
    }

    const { fixture, forcedStatus } = resolveFixture(provider, scenario);
    if (forcedStatus === 503 || !fixture) {
      return {
        ok: false,
        errorStatus: 'unavailable',
        errorMessage:
          'Unavailable: No mock fixture registered for this endpoint (unrestricted live requests disabled until Phase 5 Edge Proxy).',
      };
    }

    const authResolution = AuthenticationManager.resolveForExecution(
      provider,
      fixture.requiresAuth
    );
    if (!authResolution.authorized) {
      const isMissingSecret =
        provider.auth.type !== 'none' &&
        !AuthenticationManager.hasStoredCredential(provider.ownerUserId, provider.auth);
      return {
        ok: false,
        errorStatus: isMissingSecret ? 'not_configured' : 'auth_failed',
        errorMessage: authResolution.reason ?? 'Authentication failed.',
      };
    }

    if (forcedStatus === 401 || fixture.simulatedStatusCode === 401) {
      return {
        ok: false,
        errorStatus: 'auth_failed',
        errorMessage: 'HTTP 401: Authentication failed.',
      };
    }

    // Retry simulation loop honoring provider.retryPolicy for transient 503s only
    const maxAttempts = 1 + Math.max(0, Math.min(3, provider.retryPolicy.maxRetries));
    let attempt = 0;
    while (attempt < maxAttempts) {
      attempt += 1;
      if (fixture.simulatedStatusCode === 503 && attempt < maxAttempts) {
        continue;
      }
      const payload = selectFixturePayload(fixture, endpointKey);
      const serialized = JSON.stringify(payload ?? {});
      const timeoutCheck = RequestValidator.validateTimeout(provider.timeoutMs);
      if (fixture.simulatedLatencyMs > timeoutCheck.clampedMs) {
        return {
          ok: false,
          errorStatus: 'unavailable',
          errorMessage: `Request timed out after ${timeoutCheck.clampedMs} ms.`,
        };
      }

      return {
        ok: true,
        response: {
          httpStatus: fixture.simulatedStatusCode,
          contentType: fixture.contentType,
          payload,
          payloadBytes: serialized.length,
          latencyMs: fixture.simulatedLatencyMs,
        },
      };
    }

    return {
      ok: false,
      errorStatus: 'unavailable',
      errorMessage: 'Unavailable after retry attempts.',
    };
  },
};
