import { isSupabaseConfigured } from '@/services/supabase/supabaseConfig';
import { invokeEdgeFunction, supabaseFetch } from '@/services/supabase/supabaseHttpClient';
import type {
  ProviderAuthType,
  ProviderCapabilities,
  ProviderCategory,
  ProviderConnectionStatus,
  ProviderEndpoints,
  ProviderFieldMapping,
  ProviderProtocolType,
  ProviderRecord,
  ResponseSchemaPreset,
} from '@/types/providerEngine';

interface DbProviderRow {
  id: string;
  owner_user_id: string;
  preset_id: string | null;
  is_built_in_preset: boolean;
  is_informational_only: boolean;
  name: string;
  short_code: string;
  category: ProviderCategory;
  protocol_type: ProviderProtocolType;
  stream_protocol: ProviderRecord['streamProtocol'];
  base_url: string;
  documentation_url: string | null;
  compliance_note: string | null;
  official_channels: string[];
  region: string;
  priority: number;
  enabled: boolean;
  setup_mode: 'quick' | 'advanced';
  auth_type: ProviderAuthType;
  auth_header_name: string;
  auth_query_param_name: string;
  secret_hint: string | null;
  has_stored_secret: boolean;
  endpoints: ProviderEndpoints;
  headers: { key: string; value: string }[];
  query_params: { key: string; value: string }[];
  request_body_template: string;
  timeout_ms: number;
  retry_policy: { maxRetries: number; backoffMs: number };
  response_schema: ResponseSchemaPreset;
  field_mapping: ProviderFieldMapping;
  capabilities: ProviderCapabilities;
  created_at: string;
  updated_at: string;
  provider_health_status?: {
    status: ProviderConnectionStatus;
    last_status_message: string;
    last_tested_at: string | null;
    last_latency_ms: number | null;
    consecutive_failures: number;
    validated_sample_count: number;
  } | null;
}

interface ProxyExecutionResponse {
  status: ProviderConnectionStatus;
  httpStatus: number | null;
  latencyMs: number;
  contentType: string;
  message: string;
  payload?: unknown;
  checkedAt?: string;
  error?: string;
}

function mapDbRowToProvider(row: DbProviderRow): ProviderRecord {
  const healthRow = row.provider_health_status;
  return {
    id: row.id,
    ownerUserId: row.owner_user_id,
    presetId: row.preset_id,
    isBuiltInPreset: row.is_built_in_preset,
    isInformationalOnly: row.is_informational_only,
    name: row.name,
    shortCode: row.short_code,
    category: row.category,
    protocolType: row.protocol_type,
    streamProtocol: row.stream_protocol,
    baseUrl: row.base_url,
    documentationUrl: row.documentation_url ?? undefined,
    complianceNote: row.compliance_note ?? undefined,
    officialChannels: row.official_channels ?? [],
    region: row.region,
    priority: row.priority,
    enabled: row.enabled,
    setupMode: row.setup_mode,
    auth: {
      type: row.auth_type,
      headerName: row.auth_header_name,
      queryParamName: row.auth_query_param_name,
      secretHint: row.secret_hint,
      credentialRefId: row.has_stored_secret ? `vault:${row.id}` : null,
      hasStoredSecret: row.has_stored_secret,
    },
    endpoints: row.endpoints,
    headers: row.headers ?? [],
    queryParams: row.query_params ?? [],
    requestBodyTemplate: row.request_body_template ?? '',
    timeoutMs: row.timeout_ms,
    retryPolicy: row.retry_policy ?? { maxRetries: 1, backoffMs: 300 },
    responseSchema: row.response_schema,
    fieldMapping: row.field_mapping,
    capabilities: row.capabilities,
    health: {
      status: healthRow?.status ?? (row.base_url ? 'not_connected' : 'not_configured'),
      lastStatusMessage:
        healthRow?.last_status_message ?? 'Stored in Supabase. Run Edge Proxy test to verify.',
      lastTestedAt: healthRow?.last_tested_at ?? null,
      lastLatencyMs: healthRow?.last_latency_ms ?? null,
      consecutiveFailures: healthRow?.consecutive_failures ?? 0,
      validatedSampleCount: healthRow?.validated_sample_count ?? 0,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const supabaseProviderSyncService = {
  async listProviders(userId: string, accessToken: string): Promise<ProviderRecord[] | null> {
    if (!isSupabaseConfigured()) return null;
    const res = await supabaseFetch<DbProviderRow[]>(
      `/rest/v1/user_providers?owner_user_id=eq.${encodeURIComponent(userId)}&select=*,provider_health_status(*)&order=priority.asc`,
      { accessToken }
    );
    if (!res.ok || !Array.isArray(res.data)) return null;
    return res.data.map(mapDbRowToProvider);
  },

  async upsertProviderConfig(
    provider: ProviderRecord,
    accessToken: string,
    plaintextSecret?: string
  ): Promise<{ ok: boolean; savedId?: string; secretHint?: string | null; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { ok: false, error: 'Supabase not configured.' };
    }

    const body = {
      owner_user_id: provider.ownerUserId,
      preset_id: provider.presetId,
      is_built_in_preset: provider.isBuiltInPreset,
      is_informational_only: provider.isInformationalOnly,
      name: provider.name,
      short_code: provider.shortCode,
      category: provider.category,
      protocol_type: provider.protocolType,
      stream_protocol: provider.streamProtocol,
      base_url: provider.baseUrl,
      documentation_url: provider.documentationUrl ?? null,
      compliance_note: provider.complianceNote ?? null,
      official_channels: provider.officialChannels ?? [],
      region: provider.region,
      priority: provider.priority,
      enabled: provider.enabled,
      setup_mode: provider.setupMode,
      auth_type: provider.auth.type,
      auth_header_name: provider.auth.headerName,
      auth_query_param_name: provider.auth.queryParamName,
      endpoints: provider.endpoints,
      headers: provider.headers,
      query_params: provider.queryParams,
      request_body_template: provider.requestBodyTemplate,
      timeout_ms: provider.timeoutMs,
      retry_policy: provider.retryPolicy,
      response_schema: provider.responseSchema,
      field_mapping: provider.fieldMapping,
      capabilities: provider.capabilities,
    };

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      provider.id
    );

    const res = await supabaseFetch<DbProviderRow[]>(
      isUuid
        ? `/rest/v1/user_providers?id=eq.${encodeURIComponent(provider.id)}&select=id`
        : '/rest/v1/user_providers?select=id',
      {
        method: isUuid ? 'PATCH' : 'POST',
        accessToken,
        headers: { Prefer: 'return=representation' },
        body,
      }
    );

    if (!res.ok || !res.data?.[0]?.id) {
      return { ok: false, error: res.error ?? 'Failed to save provider config to Supabase.' };
    }

    const savedId = res.data[0].id;
    let secretHint = provider.auth.secretHint;

    // Never persist secret in Postgres public columns; send strictly to Edge Function -> Vault
    if (provider.auth.type === 'none') {
      await invokeEdgeFunction('provider-secrets', accessToken, {
        action: 'revoke',
        providerId: savedId,
      });
      secretHint = null;
    } else if (plaintextSecret?.trim()) {
      const secRes = await invokeEdgeFunction<{
        ok: boolean;
        secretHint: string | null;
        error?: string;
      }>('provider-secrets', accessToken, {
        action: 'upsert',
        providerId: savedId,
        plaintextSecret: plaintextSecret.trim(),
      });
      if (!secRes.ok) {
        return {
          ok: false,
          savedId,
          error: secRes.error ?? 'Saved provider config, but failed to store secret in Vault.',
        };
      }
      secretHint = secRes.data?.secretHint ?? secretHint;
    }

    return { ok: true, savedId, secretHint };
  },

  async deleteProvider(providerId: string, accessToken: string): Promise<void> {
    if (!isSupabaseConfigured()) return;
    await supabaseFetch(`/rest/v1/user_providers?id=eq.${encodeURIComponent(providerId)}`, {
      method: 'DELETE',
      accessToken,
    });
  },

  async testConnectionViaEdgeProxy(
    providerId: string,
    accessToken: string,
    variables: Record<string, string> = { query: 'kurotsuki' }
  ): Promise<ProxyExecutionResponse | null> {
    if (!isSupabaseConfigured()) return null;
    const res = await invokeEdgeFunction<ProxyExecutionResponse>('provider-proxy', accessToken, {
      providerId,
      endpointKey: 'search',
      variables,
      recordHealthCheck: true,
    });
    if (!res.ok || !res.data) {
      return {
        status: 'unavailable',
        httpStatus: res.status || null,
        latencyMs: 0,
        contentType: 'application/json',
        message: res.error ?? 'Edge Proxy request failed.',
      };
    }
    return res.data;
  },
};
