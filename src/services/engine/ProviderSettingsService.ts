import { RequestValidator } from '@/services/engine/RequestValidator';
import type { CommunityUser } from '@/types/community';
import type { ExportedProviderBundle, ProviderRecord } from '@/types/providerEngine';
import { readStoredJson, writeStoredJson } from '@/utils/storage';

const PROVIDER_CONFIG_STORAGE_KEY = 'aniflix:v3:providerConfigs';

/**
 * Persists ONLY non-secret provider configurations locally.
 * API keys and tokens are stripped before serialization and NEVER written to AsyncStorage/localStorage.
 */
export const ProviderSettingsService = {
  stripSecretsForPersistence(providers: ProviderRecord[]): ProviderRecord[] {
    return providers.map((p) => ({
      ...p,
      auth: {
        type: p.auth.type,
        headerName: p.auth.headerName,
        queryParamName: p.auth.queryParamName,
        secretHint: p.auth.secretHint,
        credentialRefId: p.auth.credentialRefId,
        hasStoredSecret: false,
      },
    }));
  },

  async loadNonSecretConfigs(): Promise<ProviderRecord[] | null> {
    return readStoredJson<ProviderRecord[]>(PROVIDER_CONFIG_STORAGE_KEY);
  },

  async saveNonSecretConfigs(providers: ProviderRecord[]): Promise<void> {
    await writeStoredJson(
      PROVIDER_CONFIG_STORAGE_KEY,
      this.stripSecretsForPersistence(providers)
    );
  },

  exportProvidersWithoutSecrets(providers: ProviderRecord[]): string {
    const bundle: ExportedProviderBundle = {
      schemaVersion: 'aniflix-provider-export-v1',
      exportedAt: new Date().toISOString(),
      providers: providers.map((p) => {
        const {
          id: _id,
          ownerUserId: _owner,
          auth: _auth,
          health: _health,
          ...rest
        } = p;
        return rest;
      }),
      authHints: providers.map((p) => ({
        providerName: p.name,
        authType: p.auth.type,
        headerName: p.auth.headerName,
        queryParamName: p.auth.queryParamName,
      })),
    };
    return JSON.stringify(bundle, null, 2);
  },

  parseAndValidateImport(
    rawJson: string,
    user: CommunityUser,
    startingPriority: number
  ): { ok: boolean; imported?: ProviderRecord[]; error?: string } {
    if (rawJson.length > 131_072) {
      return { ok: false, error: 'Import payload exceeds 128 KB limit.' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      return { ok: false, error: 'Invalid JSON syntax in import payload.' };
    }

    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Import root must be an object.' };
    }

    const bundle = parsed as Partial<ExportedProviderBundle>;
    if (bundle.schemaVersion !== 'aniflix-provider-export-v1' || !Array.isArray(bundle.providers)) {
      return {
        ok: false,
        error: 'Unsupported export format. Expected schemaVersion "aniflix-provider-export-v1".',
      };
    }

    const now = new Date().toISOString();
    const imported: ProviderRecord[] = [];

    for (let i = 0; i < bundle.providers.length; i++) {
      const item = bundle.providers[i];
      const hint = bundle.authHints?.[i];
      const authType = hint?.authType ?? 'none';

      // Guests can import public (non-secret) configs locally
      if (user.role === 'guest' && authType !== 'none') {
        return {
          ok: false,
          error: `Provider "${item.name}" requires authentication. Sign in to import authenticated providers.`,
        };
      }

      const candidate: ProviderRecord = {
        ...item,
        id: `prov-imp-${Date.now()}-${i}`,
        ownerUserId: user.id,
        priority: startingPriority + i,
        auth: {
          type: authType,
          headerName: hint?.headerName ?? 'Authorization',
          queryParamName: hint?.queryParamName ?? 'api_key',
          secretHint: null,
          credentialRefId: null,
          hasStoredSecret: false,
        },
        health: {
          status: authType !== 'none' ? 'not_configured' : 'not_connected',
          lastStatusMessage:
            authType !== 'none'
              ? 'Imported without secret. Enter API key to test connection.'
              : 'Imported cleanly. Run Test Connection to verify.',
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
        return {
          ok: false,
          error: `Imported provider "${candidate.name}" failed security check: ${validation.errors[0]}`,
        };
      }

      imported.push(candidate);
    }

    return { ok: true, imported };
  },
};
