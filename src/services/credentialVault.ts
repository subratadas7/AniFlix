import { redactSecretHint } from '@/utils/providerSecurity';

/**
 * Volatile in-memory credential store for Phase 4.
 * SECURITY: Never writes raw API keys/secrets to AsyncStorage, browser localStorage, or logs.
 * In Phase 5, swap this implementation for Supabase Vault + Edge Function secret proxy.
 */
const volatileSecrets = new Map<string, string>();

function makeKey(ownerUserId: string, credentialRefId: string): string {
  return `${ownerUserId}::${credentialRefId}`;
}

export const credentialVault = {
  storeSecret(
    ownerUserId: string,
    rawSecret: string,
    existingRefId?: string | null
  ): { credentialRefId: string; secretHint: string } {
    const refId = existingRefId ?? `vref_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const trimmed = rawSecret.trim();
    volatileSecrets.set(makeKey(ownerUserId, refId), trimmed);
    return {
      credentialRefId: refId,
      secretHint: redactSecretHint(trimmed),
    };
  },

  hasSecret(ownerUserId: string, credentialRefId: string | null): boolean {
    if (!credentialRefId) return false;
    const val = volatileSecrets.get(makeKey(ownerUserId, credentialRefId));
    return Boolean(val && val.length > 0);
  },

  /**
   * Internal check used only by the adapter/mock auth validator — never returns raw secret to UI.
   */
  validateSecretForMockAuth(ownerUserId: string, credentialRefId: string | null): {
    present: boolean;
    looksInvalid: boolean;
  } {
    if (!credentialRefId) {
      return { present: false, looksInvalid: false };
    }
    const val = volatileSecrets.get(makeKey(ownerUserId, credentialRefId));
    if (!val) {
      return { present: false, looksInvalid: false };
    }
    const lower = val.toLowerCase();
    return {
      present: true,
      looksInvalid: lower === 'invalid' || lower === 'bad_key' || lower.startsWith('expired_'),
    };
  },

  revokeSecret(ownerUserId: string, credentialRefId: string | null): void {
    if (!credentialRefId) return;
    volatileSecrets.delete(makeKey(ownerUserId, credentialRefId));
  },

  /**
   * Pre-seed volatile demo credentials for seeded fixtures (in-memory only, never persisted).
   */
  seedDemoSecret(ownerUserId: string, credentialRefId: string, demoToken: string): void {
    const key = makeKey(ownerUserId, credentialRefId);
    if (!volatileSecrets.has(key)) {
      volatileSecrets.set(key, demoToken);
    }
  },
};

/**
 * Contract for future Phase 5 server-side Supabase Edge Function proxy + Vault storage.
 */
export interface ServerVaultProxyContract {
  upsertEncryptedSecret(params: {
    userId: string;
    providerId: string;
    plaintextSecret: string;
  }): Promise<{ vaultSecretId: string; maskedHint: string }>;
  executeProxiedProviderRequest(params: {
    userId: string;
    providerId: string;
    endpointKey: string;
    variables: Record<string, string>;
  }): Promise<{ statusCode: number; payload: unknown; latencyMs: number }>;
}
