import { providerAdapter } from '@/services/providerAdapter';
import type {
  MockFixtureScenario,
  ProviderConnectionResult,
  ProviderHealthSnapshot,
  ProviderRecord,
} from '@/types/providerEngine';

export const ProviderHealthService = {
  async checkProviderHealth(
    provider: ProviderRecord,
    scenario: MockFixtureScenario = 'auto'
  ): Promise<{ result: ProviderConnectionResult; nextHealth: ProviderHealthSnapshot }> {
    const result = await providerAdapter.testConnection(provider, scenario);

    const prevFailures = provider.health.consecutiveFailures;
    const isHealthy = result.status === 'connected';

    const nextHealth: ProviderHealthSnapshot = {
      status: result.status,
      lastStatusMessage: result.message,
      lastTestedAt: result.checkedAt,
      lastLatencyMs: result.latencyMs,
      consecutiveFailures: isHealthy ? 0 : prevFailures + 1,
      validatedSampleCount: result.validatedSampleCount,
    };

    return { result, nextHealth };
  },
};
