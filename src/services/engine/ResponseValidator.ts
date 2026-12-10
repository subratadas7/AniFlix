import { ENGINE_SECURITY_LIMITS } from '@/services/engine/RequestValidator';
import type { ProviderConnectionStatus, ProviderRecord } from '@/types/providerEngine';
import { safeGetByPath } from '@/utils/providerSecurity';

export interface RawTransportResponse {
  httpStatus: number;
  contentType: string;
  payload: unknown;
  payloadBytes: number;
  latencyMs: number;
}

export interface ResponseValidationResult {
  valid: boolean;
  status: ProviderConnectionStatus;
  missingFields: string[];
  error?: string;
}

export const ResponseValidator = {
  validateContentType(contentType: string): boolean {
    const clean = contentType.split(';')[0]?.trim().toLowerCase() ?? '';
    return ENGINE_SECURITY_LIMITS.allowedContentTypes.some((allowed) => clean === allowed);
  },

  validatePayloadSize(bytes: number): boolean {
    return bytes <= ENGINE_SECURITY_LIMITS.maxResponseBytes;
  },

  validateHttpAndSchema(
    provider: ProviderRecord,
    res: RawTransportResponse
  ): ResponseValidationResult {
    if (res.httpStatus === 401 || res.httpStatus === 403) {
      return {
        valid: false,
        status: 'auth_failed',
        missingFields: [],
        error: `HTTP ${res.httpStatus}: Authentication failed.`,
      };
    }

    if (res.httpStatus === 429) {
      return {
        valid: false,
        status: 'rate_limited',
        missingFields: [],
        error: 'HTTP 429: Rate limited by upstream provider.',
      };
    }

    if (res.httpStatus >= 500 || res.httpStatus === 0) {
      return {
        valid: false,
        status: 'unavailable',
        missingFields: [],
        error: `HTTP ${res.httpStatus || 503}: Provider unavailable.`,
      };
    }

    if (!this.validateContentType(res.contentType)) {
      return {
        valid: false,
        status: 'invalid_response',
        missingFields: ['content-type: application/json'],
        error: `Unsupported content type "${res.contentType}". Expected JSON.`,
      };
    }

    if (!this.validatePayloadSize(res.payloadBytes)) {
      return {
        valid: false,
        status: 'invalid_response',
        missingFields: [],
        error: `Response size (${res.payloadBytes} B) exceeded 1 MB cap.`,
      };
    }

    if (!res.payload || typeof res.payload !== 'object') {
      return {
        valid: false,
        status: 'invalid_response',
        missingFields: [provider.fieldMapping.itemsPath],
        error: 'Response body is not a JSON object.',
      };
    }

    // GraphQL explicit errors array check
    if (provider.protocolType === 'GRAPHQL') {
      const gqlErrors = safeGetByPath(res.payload, 'errors');
      if (Array.isArray(gqlErrors) && gqlErrors.length > 0) {
        return {
          valid: false,
          status: 'invalid_response',
          missingFields: [],
          error: 'GraphQL response returned errors.',
        };
      }
    }

    const items = safeGetByPath(res.payload, provider.fieldMapping.itemsPath);
    if (!Array.isArray(items) || items.length === 0) {
      return {
        valid: false,
        status: 'invalid_response',
        missingFields: [provider.fieldMapping.itemsPath],
        error: `Missing or empty items array at "${provider.fieldMapping.itemsPath}".`,
      };
    }

    const first = items[0];
    const missing: string[] = [];
    const extId = safeGetByPath(first, provider.fieldMapping.idField);
    const title = safeGetByPath(first, provider.fieldMapping.titleField);

    if (extId === undefined || extId === null || String(extId).trim() === '') {
      missing.push(provider.fieldMapping.idField);
    }
    if (title === undefined || title === null || String(title).trim() === '') {
      missing.push(provider.fieldMapping.titleField);
    }

    if (missing.length > 0) {
      return {
        valid: false,
        status: 'invalid_response',
        missingFields: missing,
        error: `Mapped item missing required field(s): ${missing.join(', ')}.`,
      };
    }

    return { valid: true, status: 'connected', missingFields: [] };
  },
};
