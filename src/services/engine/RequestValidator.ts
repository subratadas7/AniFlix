import type {
  AllowedHttpMethod,
  KeyValuePair,
  ProviderRecord,
} from '@/types/providerEngine';

export const ENGINE_SECURITY_LIMITS = {
  allowedProtocols: ['https:'] as const,
  allowedMethods: ['GET', 'POST'] as AllowedHttpMethod[],
  minTimeoutMs: 1_000,
  maxTimeoutMs: 15_000,
  defaultTimeoutMs: 8_000,
  maxRequestBytes: 65_536, // 64 KB
  maxResponseBytes: 1_048_576, // 1 MB
  allowedContentTypes: ['application/json', 'application/graphql-response+json'] as const,
  redirectPolicy: 'error' as const,
} as const;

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

const CODE_EXECUTION_PATTERNS: RegExp[] = [
  /<\s*script/i,
  /\b(?:eval|Function|require|import|process|child_process)\s*\(/i,
  /\$\{[^}]+\}/,
  /__proto__|constructor|prototype/,
];

function isPrivateOrMetadataHost(hostname: string): boolean {
  const clean = hostname.replace(/^\[|\]$/g, '').toLowerCase();

  if (
    clean === 'localhost' ||
    clean === '::1' ||
    clean === '::' ||
    clean.endsWith('.local') ||
    clean.endsWith('.internal') ||
    clean.endsWith('.localhost') ||
    clean === 'metadata.google.internal' ||
    clean === 'metadata'
  ) {
    return true;
  }

  if (clean.includes(':')) {
    return clean.startsWith('fc') || clean.startsWith('fd') || clean.startsWith('fe80');
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(clean);
  if (!ipv4Match) return false;

  const [a, b, c, d] = ipv4Match.slice(1).map(Number);
  if ([a, b, c, d].some((n) => n < 0 || n > 255)) return true;

  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export const RequestValidator = {
  validateUrl(rawUrl: string): { valid: boolean; error?: string; normalizedUrl?: string } {
    const trimmed = rawUrl.trim();
    if (!trimmed) {
      return { valid: false, error: 'Base API URL is required.' };
    }
    if (/\s/.test(trimmed)) {
      return { valid: false, error: 'URL cannot contain whitespace.' };
    }

    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return { valid: false, error: 'Invalid URL syntax. Provide a valid https:// endpoint.' };
    }

    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        error: 'Security policy: Only HTTPS URLs are allowed.',
      };
    }

    if (parsed.username || parsed.password) {
      return {
        valid: false,
        error: 'Embedded URL credentials are forbidden. Use AuthenticationManager instead.',
      };
    }

    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        error: 'Host must be a valid public domain name.',
      };
    }

    if (isPrivateOrMetadataHost(parsed.hostname)) {
      return {
        valid: false,
        error: 'SSRF protection: localhost, private, link-local, and cloud metadata IPs are blocked.',
      };
    }

    if (parsed.port && FORBIDDEN_PORTS.has(parsed.port)) {
      return { valid: false, error: `Port ${parsed.port} is blocked by security policy.` };
    }

    return { valid: true, normalizedUrl: parsed.toString().replace(/\/+$/, '') };
  },

  validateMethod(method: string): method is AllowedHttpMethod {
    return method === 'GET' || method === 'POST';
  },

  validateEndpointPath(path: string): { valid: boolean; error?: string } {
    const clean = path.trim();
    if (!clean.startsWith('/')) {
      return { valid: false, error: 'Endpoint path must start with "/".' };
    }
    if (/https?:\/\//i.test(clean) || clean.startsWith('//')) {
      return {
        valid: false,
        error: 'Cross-host redirects inside endpoint paths are blocked.',
      };
    }
    if (/[\r\n]/.test(clean)) {
      return { valid: false, error: 'Endpoint path contains illegal newline characters.' };
    }
    return { valid: true };
  },

  validateHeadersAndParams(
    headers: KeyValuePair[],
    queryParams: KeyValuePair[]
  ): { valid: boolean; error?: string } {
    for (const h of headers) {
      const k = h.key.trim().toLowerCase();
      if (!k) continue;
      if (/[\r\n:]/.test(k) || /[\r\n]/.test(h.value)) {
        return { valid: false, error: `Header "${h.key}" contains illegal characters.` };
      }
      if (FORBIDDEN_HEADERS.has(k) || k.startsWith('proxy-')) {
        return { valid: false, error: `Header "${h.key}" is restricted by security policy.` };
      }
    }

    for (const q of queryParams) {
      if (!q.key.trim()) continue;
      if (/[\r\n]/.test(q.key) || /[\r\n]/.test(q.value)) {
        return { valid: false, error: `Query parameter "${q.key}" contains illegal characters.` };
      }
    }

    return { valid: true };
  },

  validateBodyTemplate(template: string, protocolType: 'REST' | 'GRAPHQL'): {
    valid: boolean;
    error?: string;
  } {
    if (!template.trim()) return { valid: true };
    if (template.length > ENGINE_SECURITY_LIMITS.maxRequestBytes) {
      return {
        valid: false,
        error: `Request body template exceeds ${ENGINE_SECURITY_LIMITS.maxRequestBytes} bytes.`,
      };
    }
    for (const pat of CODE_EXECUTION_PATTERNS) {
      if (pat.test(template)) {
        return {
          valid: false,
          error: 'Executable code or prototype-key patterns are forbidden in templates.',
        };
      }
    }
    if (protocolType === 'GRAPHQL' && !/(query|mutation|\{)/i.test(template)) {
      return { valid: false, error: 'GraphQL request template must contain a query body.' };
    }
    return { valid: true };
  },

  validateTimeout(timeoutMs: number): { valid: boolean; clampedMs: number; error?: string } {
    if (!Number.isFinite(timeoutMs)) {
      return {
        valid: false,
        clampedMs: ENGINE_SECURITY_LIMITS.defaultTimeoutMs,
        error: 'Timeout must be a valid number in milliseconds.',
      };
    }
    if (
      timeoutMs < ENGINE_SECURITY_LIMITS.minTimeoutMs ||
      timeoutMs > ENGINE_SECURITY_LIMITS.maxTimeoutMs
    ) {
      return {
        valid: false,
        clampedMs: Math.max(
          ENGINE_SECURITY_LIMITS.minTimeoutMs,
          Math.min(ENGINE_SECURITY_LIMITS.maxTimeoutMs, timeoutMs)
        ),
        error: `Timeout must be between ${ENGINE_SECURITY_LIMITS.minTimeoutMs}ms and ${ENGINE_SECURITY_LIMITS.maxTimeoutMs}ms.`,
      };
    }
    return { valid: true, clampedMs: timeoutMs };
  },

  validateProviderConfig(provider: ProviderRecord): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!provider.name.trim()) {
      errors.push('Provider name is required.');
    }

    if (provider.isInformationalOnly) {
      return { valid: true, errors: [] };
    }

    const urlRes = this.validateUrl(provider.baseUrl);
    if (!urlRes.valid && urlRes.error) {
      errors.push(urlRes.error);
    }

    const endpointEntries = Object.entries(provider.endpoints) as [
      keyof ProviderRecord['endpoints'],
      ProviderRecord['endpoints'][keyof ProviderRecord['endpoints']],
    ][];
    for (const [epKey, ep] of endpointEntries) {
      if (!this.validateMethod(ep.method)) {
        errors.push(`Endpoint "${epKey}" uses unsupported HTTP method.`);
      }
      const pRes = this.validateEndpointPath(ep.path);
      if (!pRes.valid && pRes.error) {
        errors.push(`Endpoint "${epKey}": ${pRes.error}`);
      }
    }

    const hpRes = this.validateHeadersAndParams(provider.headers, provider.queryParams);
    if (!hpRes.valid && hpRes.error) {
      errors.push(hpRes.error);
    }

    const bodyRes = this.validateBodyTemplate(
      provider.requestBodyTemplate,
      provider.protocolType
    );
    if (!bodyRes.valid && bodyRes.error) {
      errors.push(bodyRes.error);
    }

    const timeoutRes = this.validateTimeout(provider.timeoutMs);
    if (!timeoutRes.valid && timeoutRes.error) {
      errors.push(timeoutRes.error);
    }

    if (!provider.fieldMapping.idField.trim() || !provider.fieldMapping.titleField.trim()) {
      errors.push('JSON field mapping must define idField and titleField.');
    }

    return { valid: errors.length === 0, errors };
  },
};
