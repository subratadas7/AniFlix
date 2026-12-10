import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

// Resolve TypeScript `@/*` path alias to `./src/*.ts` for Node v24 test execution
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const target = path.join(ROOT, 'src', `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(target).href, context);
    }
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      !path.extname(specifier) &&
      context.parentURL?.startsWith('file://')
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const candidateTs = path.resolve(parentDir, `${specifier}.ts`);
      if (fs.existsSync(candidateTs)) {
        return nextResolve(pathToFileURL(candidateTs).href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});

const { RequestValidator } = await import('../src/services/engine/RequestValidator.ts');
const { ResponseValidator } = await import('../src/services/engine/ResponseValidator.ts');
const { ResponseMapper } = await import('../src/services/engine/ResponseMapper.ts');
const { sanitizeAndValidateComment } = await import('../src/utils/moderation.ts');
const { LEGAL_POLICIES } = await import('../src/data/legalPolicies.ts');
const { DEFAULT_PROVIDER_ENDPOINTS, SCHEMA_DEFAULT_MAPPINGS, EMPTY_CAPABILITIES } = await import(
  '../src/data/builtInPresets.ts'
);

test('API Security: RequestValidator blocks SSRF, HTTP, localhost, metadata IPs, and bad ports', () => {
  const blockedUrls = [
    'http://example.com',
    'https://localhost:8080/v1',
    'https://127.0.0.1/api',
    'https://10.0.0.5/internal',
    'https://192.168.1.10/admin',
    'https://172.16.0.12/meta',
    'https://169.254.169.254/latest/meta-data',
    'https://metadata.google.internal/computeMetadata/v1',
    'https://[::1]/loopback',
    'https://[fe80::1]/link-local',
    'https://user:pass@api.example.com/v1',
    'https://api.example.com:22/ssh',
    'https://api.example.com:6379/redis',
  ];

  for (const url of blockedUrls) {
    const res = RequestValidator.validateUrl(url);
    assert.equal(res.valid, false, `Expected URL to be blocked: ${url}`);
  }

  assert.equal(RequestValidator.validateUrl('https://graphql.anilist.co').valid, true);
  assert.equal(RequestValidator.validateMethod('GET'), true);
  assert.equal(RequestValidator.validateMethod('POST'), true);
  assert.equal(RequestValidator.validateMethod('DELETE'), false);
  assert.equal(RequestValidator.validateMethod('TRACE'), false);
});

test('API Security: RequestValidator blocks code execution & forbidden headers', () => {
  assert.equal(
    RequestValidator.validateBodyTemplate('<script>alert(1)</script>', 'REST').valid,
    false
  );
  assert.equal(RequestValidator.validateBodyTemplate('eval("1+1")', 'REST').valid, false);
  assert.equal(
    RequestValidator.validateBodyTemplate('{"q":"${process.env.SECRET}"}', 'REST').valid,
    false
  );
  assert.equal(
    RequestValidator.validateBodyTemplate('{"query":"__proto__"}', 'GRAPHQL').valid,
    false
  );
  assert.equal(
    RequestValidator.validateBodyTemplate(
      'query ($search: String) { Page { media(search: $search) { id } } }',
      'GRAPHQL'
    ).valid,
    true
  );

  assert.equal(
    RequestValidator.validateHeadersAndParams([{ key: 'Cookie', value: 'a=b' }], []).valid,
    false
  );
  assert.equal(
    RequestValidator.validateHeadersAndParams([{ key: 'X-Custom', value: 'bad\r\nHost: evil' }], [])
      .valid,
    false
  );
  assert.equal(
    RequestValidator.validateHeadersAndParams([{ key: 'Accept', value: 'application/json' }], [])
      .valid,
    true
  );
});

test('API Security: ResponseValidator & ResponseMapper enforce JSON validation & playback rights separation', () => {
  const sampleProvider = {
    id: 'prov-1',
    ownerUserId: 'user-1',
    presetId: null,
    isBuiltInPreset: false,
    isInformationalOnly: false,
    name: 'AniCore Metadata',
    shortCode: 'AM',
    category: 'anime_metadata',
    protocolType: 'REST',
    streamProtocol: 'NONE',
    baseUrl: 'https://api.anicore-fixture.mock/v2',
    region: 'Global',
    priority: 1,
    enabled: true,
    setupMode: 'quick',
    auth: {
      type: 'none',
      headerName: 'Authorization',
      queryParamName: 'api_key',
      secretHint: null,
      credentialRefId: null,
      hasStoredSecret: false,
    },
    endpoints: DEFAULT_PROVIDER_ENDPOINTS,
    headers: [],
    queryParams: [],
    requestBodyTemplate: '',
    timeoutMs: 8000,
    retryPolicy: { maxRetries: 1, backoffMs: 300 },
    responseSchema: 'aniflix-normalized-v1',
    fieldMapping: SCHEMA_DEFAULT_MAPPINGS['aniflix-normalized-v1'],
    capabilities: { ...EMPTY_CAPABILITIES, animeMetadata: true, search: true },
    health: {
      status: 'not_connected',
      lastStatusMessage: '',
      lastTestedAt: null,
      lastLatencyMs: null,
      consecutiveFailures: 0,
      validatedSampleCount: 0,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const authFail = ResponseValidator.validateHttpAndSchema(sampleProvider, {
    httpStatus: 401,
    contentType: 'application/json',
    payload: {},
    payloadBytes: 2,
    latencyMs: 10,
  });
  assert.equal(authFail.status, 'auth_failed');

  const rateLimited = ResponseValidator.validateHttpAndSchema(sampleProvider, {
    httpStatus: 429,
    contentType: 'application/json',
    payload: {},
    payloadBytes: 2,
    latencyMs: 10,
  });
  assert.equal(rateLimited.status, 'rate_limited');

  const htmlPayload = ResponseValidator.validateHttpAndSchema(sampleProvider, {
    httpStatus: 200,
    contentType: 'text/html',
    payload: '<html></html>',
    payloadBytes: 13,
    latencyMs: 10,
  });
  assert.equal(htmlPayload.status, 'invalid_response');

  const playbackBlocked = ResponseMapper.mapPlaybackSources(sampleProvider, {
    payload: { sources: [{ url: 'https://cdn.example.com/video.m3u8', qualityLabel: '1080p' }] },
  });
  assert.equal(playbackBlocked.length, 0, 'Metadata provider must not yield playback streams');
});

test('Community Security: HTML, scripts, and harassment patterns are rejected', () => {
  assert.equal(sanitizeAndValidateComment('<script>alert(1)</script>').valid, false);
  assert.equal(sanitizeAndValidateComment('<img src=x onerror=alert(1)>').valid, false);
  assert.equal(sanitizeAndValidateComment('javascript:alert(1)').valid, false);
  assert.equal(sanitizeAndValidateComment('Great animation in Episode 3!').valid, true);
});

test('Database RLS & Edge Proxy Security Policies verification', () => {
  const migrationsDir = path.join(ROOT, 'supabase', 'migrations');
  const sqlFiles = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql'));
  const allSql = sqlFiles.map((f) => fs.readFileSync(path.join(migrationsDir, f), 'utf8')).join('\n');

  const rlsTables = [
    'public.profiles',
    'public.user_watchlist',
    'public.user_watch_history',
    'public.user_preferences',
    'public.user_providers',
    'private.provider_secret_refs',
    'public.provider_health_status',
    'public.provider_health_logs',
    'public.comments',
    'public.comment_likes',
    'public.comment_reports',
    'public.admin_audit_logs',
    'public.user_consents',
    'public.problem_reports',
    'public.account_deletion_requests',
  ];

  for (const tbl of rlsTables) {
    assert.ok(
      allSql.includes(`alter table ${tbl} enable row level security`),
      `Missing RLS enable statement for ${tbl}`
    );
  }

  assert.ok(
    allSql.includes('revoke all on schema private from public, anon, authenticated'),
    'private schema must revoke public/anon/authenticated'
  );

  const edgeShared = fs.readFileSync(
    path.join(ROOT, 'supabase', 'functions', '_shared', 'security.ts'),
    'utf8'
  );
  const edgeProxy = fs.readFileSync(
    path.join(ROOT, 'supabase', 'functions', 'provider-proxy', 'index.ts'),
    'utf8'
  );

  assert.ok(!edgeShared.includes("'Access-Control-Allow-Origin': '*'"), 'Wildcard CORS must not be used');
  assert.ok(edgeShared.includes('Deno.resolveDns'), 'Edge proxy must include DNS rebinding defense');
  assert.ok(edgeProxy.includes("redirect: 'manual'"), 'Edge proxy must block automatic redirects');
});

test('Legal & Privacy Center & Secret Scan verification', () => {
  const requiredSlugs = [
    'privacy-policy',
    'terms-of-service',
    'community-guidelines',
    'copyright-takedown',
    'cookie-policy',
    'data-retention-deletion',
    'age-safety',
    'reporting-appeals',
    'content-streaming',
    'contact-grievance',
  ];

  const actualSlugs = LEGAL_POLICIES.map((p) => p.slug);
  for (const slug of requiredSlugs) {
    assert.ok(actualSlugs.includes(slug), `Missing legal policy slug: ${slug}`);
  }

  // Secret scan on src/, supabase/, docs/
  const secretRegex =
    /(?:eyJ[A-Za-z0-9_-]{25,}\.[A-Za-z0-9_-]{10,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|BEGIN (?:RSA|EC|OPENSSH|PRIVATE) KEY)/;

  const scanDir = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.expo') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scanDir(full);
      } else if (/\.(ts|tsx|js|mjs|sql|md|json|toml|yml|example)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        assert.equal(secretRegex.test(text), false, `Potential secret pattern detected in ${full}`);
      }
    }
  };

  scanDir(path.join(ROOT, 'src'));
  scanDir(path.join(ROOT, 'supabase'));
  scanDir(path.join(ROOT, 'docs'));
});
