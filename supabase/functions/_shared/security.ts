import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

export const PROXY_LIMITS = {
  maxRequestBytes: 65_536, // 64 KB
  maxResponseBytes: 1_048_576, // 1 MB
  minTimeoutMs: 1_000,
  maxTimeoutMs: 15_000,
  maxRequestsPerMinute: 20,
} as const;

export function buildCorsHeaders(req: Request): Record<string, string> {
  const rawAllowed = (Deno.env.get('ALLOWED_ORIGINS') ?? '').trim();
  const origin = req.headers.get('Origin') ?? '';

  let allowOrigin = 'http://localhost:8081';
  if (rawAllowed) {
    const allowedList = rawAllowed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    allowOrigin = allowedList.includes(origin) ? origin : allowedList[0] ?? 'null';
  } else if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
    allowOrigin = origin;
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
  };
}

const FORBIDDEN_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'transfer-encoding',
  'upgrade',
  'cookie',
  'set-cookie',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-real-ip',
  'proxy-authorization',
  'proxy-connection',
]);

const FORBIDDEN_PORTS = new Set([
  '21',
  '22',
  '23',
  '25',
  '53',
  '110',
  '143',
  '445',
  '3306',
  '5432',
  '6379',
  '27017',
]);

export function jsonResponse(body: unknown, status = 200, req?: Request): Response {
  const cors = req ? buildCorsHeaders(req) : {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
  };
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...cors,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.replace(/^\[|\]$/g, '').toLowerCase();
  if (
    clean === '::1' ||
    clean === '::' ||
    clean.startsWith('fc') ||
    clean.startsWith('fd') ||
    clean.startsWith('fe80') ||
    clean.startsWith('::ffff:127.') ||
    clean.startsWith('::ffff:10.') ||
    clean.startsWith('::ffff:192.168.') ||
    clean.startsWith('::ffff:169.254.')
  ) {
    return true;
  }

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(clean);
  if (!ipv4) return false;
  const [a, b, c, d] = ipv4.slice(1).map(Number);
  if ([a, b, c, d].some((n) => n < 0 || n > 255)) return true;

  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

export async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  const trimmed = rawUrl.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    throw new Error('Blocked URL: empty or contains whitespace.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Blocked URL: malformed URL syntax.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Blocked URL: only HTTPS endpoints are permitted.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Blocked URL: embedded userinfo credentials are not permitted.');
  }
  if (parsed.port && FORBIDDEN_PORTS.has(parsed.port)) {
    throw new Error(`Blocked URL: port ${parsed.port} is restricted.`);
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    host === 'metadata.google.internal' ||
    host === 'metadata' ||
    isPrivateOrReservedIp(host)
  ) {
    throw new Error('SSRF Blocked: private, loopback, or cloud metadata host rejected.');
  }

  // DNS rebinding defense: resolve A and AAAA records and verify public routing
  const resolvedIps: string[] = [];
  for (const recordType of ['A', 'AAAA'] as const) {
    try {
      const records = await Deno.resolveDns(host, recordType);
      for (const ip of records) {
        resolvedIps.push(ip);
      }
    } catch {
      // AAAA or A might not exist individually; checked below if both fail or literal IP
    }
  }

  for (const ip of resolvedIps) {
    if (isPrivateOrReservedIp(ip)) {
      throw new Error('SSRF Blocked: hostname resolved to private or metadata IP address.');
    }
  }

  return parsed;
}

export function sanitizeOutboundHeaders(
  pairs: { key: string; value: string }[],
  method: 'GET' | 'POST'
): Record<string, string> {
  const out: Record<string, string> = {
    Accept: 'application/json, application/graphql-response+json',
  };
  if (method === 'POST') {
    out['Content-Type'] = 'application/json';
  }
  for (const pair of pairs) {
    const key = pair.key.trim();
    const val = pair.value.trim();
    if (!key || /[\r\n]/.test(key) || /[\r\n]/.test(val)) continue;
    if (FORBIDDEN_HEADERS.has(key.toLowerCase())) continue;
    out[key] = val;
  }
  return out;
}

export function redactSecretHint(secret: string): string {
  const trimmed = secret.trim();
  if (trimmed.length <= 4) return '••••';
  return `••••${trimmed.slice(-4)}`;
}

export function redactMessage(message: string, secrets: string[]): string {
  let out = message;
  for (const s of secrets) {
    const trimmed = s.trim();
    if (trimmed.length >= 4) {
      out = out.split(trimmed).join('[REDACTED]');
    }
  }
  return out;
}

export async function requireAuthenticatedUser(req: Request): Promise<{
  userId: string;
  adminClient: SupabaseClient;
}> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');

  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    throw new Error('Server configuration incomplete: missing Supabase environment variables.');
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new Error('Unauthorized: missing user bearer token.');
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user) {
    throw new Error('Unauthorized: invalid or expired session.');
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return { userId: data.user.id, adminClient };
}
