import { getSupabaseConfigStatus } from '@/services/supabase/supabaseConfig';

export interface SupabaseHttpResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

const REQUEST_TIMEOUT_MS = 10_000;

export async function supabaseFetch<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    accessToken?: string | null;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
): Promise<SupabaseHttpResult<T>> {
  const cfg = getSupabaseConfigStatus();
  if (!cfg.configured || !cfg.url || !cfg.anonKey) {
    return {
      ok: false,
      status: 0,
      error: cfg.reason,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = {
      apikey: cfg.anonKey,
      Accept: 'application/json',
      ...options.headers,
    };

    if (options.accessToken) {
      headers.Authorization = `Bearer ${options.accessToken}`;
    } else {
      headers.Authorization = `Bearer ${cfg.anonKey}`;
    }

    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(`${cfg.url}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const text = await res.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      const errObj = (parsed ?? {}) as { msg?: string; message?: string; error_description?: string; error?: string };
      return {
        ok: false,
        status: res.status,
        error:
          errObj.error_description ||
          errObj.msg ||
          errObj.message ||
          errObj.error ||
          `Request failed with HTTP ${res.status}.`,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: parsed as T,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network error calling Supabase.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function invokeEdgeFunction<T>(
  functionName: 'provider-secrets' | 'provider-proxy',
  accessToken: string,
  payload: unknown
): Promise<SupabaseHttpResult<T>> {
  return supabaseFetch<T>(`/functions/v1/${functionName}`, {
    method: 'POST',
    accessToken,
    body: payload,
  });
}
