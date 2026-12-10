export interface SupabaseRuntimeConfig {
  configured: boolean;
  url: string | null;
  anonKey: string | null;
  mode: 'supabase' | 'mock';
  reason: string;
}

/**
 * Reads optional public client configuration from Expo public env variables.
 * Never embeds hardcoded credentials or service_role keys.
 */
export function getSupabaseConfigStatus(): SupabaseRuntimeConfig {
  const rawUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const rawAnon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

  if (!rawUrl || !rawAnon) {
    return {
      configured: false,
      url: null,
      anonKey: null,
      mode: 'mock',
      reason: 'Supabase credentials not set (running in local mock & fixture mode).',
    };
  }

  try {
    const parsed = new URL(rawUrl);
    const isLocalDev =
      __DEV__ &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') &&
      parsed.protocol === 'http:';

    if (parsed.protocol !== 'https:' && !isLocalDev) {
      return {
        configured: false,
        url: null,
        anonKey: null,
        mode: 'mock',
        reason: 'EXPO_PUBLIC_SUPABASE_URL must use HTTPS in non-dev environments.',
      };
    }

    return {
      configured: true,
      url: parsed.origin,
      anonKey: rawAnon,
      mode: 'supabase',
      reason: 'Supabase project connected.',
    };
  } catch {
    return {
      configured: false,
      url: null,
      anonKey: null,
      mode: 'mock',
      reason: 'EXPO_PUBLIC_SUPABASE_URL is malformed (falling back to mock mode).',
    };
  }
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfigStatus().configured;
}
