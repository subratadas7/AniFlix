import { credentialVault } from '@/services/credentialVault';
import type { ProviderAuthConfig, ProviderRecord } from '@/types/providerEngine';
import { redactSecretHint } from '@/utils/providerSecurity';

export interface AuthResolutionResult {
  authorized: boolean;
  reason?: string;
  /** Redacted preview of injected headers/params for diagnostics — never contains raw secret. */
  redactedHeaderPreview: Record<string, string>;
}

export const AuthenticationManager = {
  storeCredential(
    ownerUserId: string,
    rawSecret: string,
    existingRefId?: string | null
  ): Pick<ProviderAuthConfig, 'credentialRefId' | 'secretHint' | 'hasStoredSecret'> {
    const trimmed = rawSecret.trim();
    if (!trimmed) {
      return {
        credentialRefId: existingRefId ?? null,
        secretHint: null,
        hasStoredSecret: Boolean(existingRefId && credentialVault.hasSecret(ownerUserId, existingRefId)),
      };
    }
    const stored = credentialVault.storeSecret(ownerUserId, trimmed, existingRefId);
    return {
      credentialRefId: stored.credentialRefId,
      secretHint: stored.secretHint,
      hasStoredSecret: true,
    };
  },

  revokeCredential(ownerUserId: string, credentialRefId: string | null): void {
    credentialVault.revokeSecret(ownerUserId, credentialRefId);
  },

  hasStoredCredential(ownerUserId: string, auth: ProviderAuthConfig): boolean {
    if (auth.type === 'none') return true;
    return credentialVault.hasSecret(ownerUserId, auth.credentialRefId);
  },

  /**
   * Evaluates auth readiness for a provider without exposing any raw secret to UI or logs.
   */
  resolveForExecution(
    provider: ProviderRecord,
    endpointRequiresAuth: boolean
  ): AuthResolutionResult {
    const preview: Record<string, string> = {};

    if (provider.auth.type === 'none') {
      if (endpointRequiresAuth) {
        return {
          authorized: false,
          reason: 'Endpoint requires authentication, but auth type is set to None.',
          redactedHeaderPreview: preview,
        };
      }
      return { authorized: true, redactedHeaderPreview: preview };
    }

    const secretCheck = credentialVault.validateSecretForMockAuth(
      provider.ownerUserId,
      provider.auth.credentialRefId
    );

    if (!secretCheck.present) {
      return {
        authorized: false,
        reason: 'Missing API credential in volatile session vault (Not Configured).',
        redactedHeaderPreview: preview,
      };
    }

    if (secretCheck.looksInvalid) {
      return {
        authorized: false,
        reason: 'HTTP 401: Credential rejected by provider.',
        redactedHeaderPreview: preview,
      };
    }

    const hint = provider.auth.secretHint ?? redactSecretHint('secret');
    if (provider.auth.type === 'bearer') {
      preview[provider.auth.headerName || 'Authorization'] = `Bearer [${hint}]`;
    } else if (provider.auth.type === 'basic') {
      preview[provider.auth.headerName || 'Authorization'] = `Basic [${hint}]`;
    } else if (provider.auth.type === 'api_key_header') {
      preview[provider.auth.headerName || 'x-api-key'] = `[${hint}]`;
    } else if (provider.auth.type === 'query_param') {
      preview[`query:${provider.auth.queryParamName || 'api_key'}`] = `[${hint}]`;
    }

    return { authorized: true, redactedHeaderPreview: preview };
  },
};
