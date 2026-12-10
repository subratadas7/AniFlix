import {
  PROXY_LIMITS,
  assertSafeExternalUrl,
  buildCorsHeaders,
  jsonResponse,
  redactMessage,
  requireAuthenticatedUser,
  sanitizeOutboundHeaders,
} from '../_shared/security.ts';

interface ProxyRequestPayload {
  providerId: string;
  endpointKey:
    | 'search'
    | 'animeDetails'
    | 'movieDetails'
    | 'episodes'
    | 'schedule'
    | 'subtitles'
    | 'playbackSources';
  variables?: Record<string, string>;
  recordHealthCheck?: boolean;
}

function interpolateSafe(template: string, variables: Record<string, string> = {}): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    encodeURIComponent(variables[key] ?? '')
  );
}

async function readBoundedResponseText(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let result = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error(`Response exceeded ${maxBytes} byte security limit.`);
    }
    result += decoder.decode(value, { stream: true });
  }
  result += decoder.decode();
  return result;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: buildCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, req);
  }

  const secretValuesToRedact: string[] = [];

  try {
    const { userId, adminClient } = await requireAuthenticatedUser(req);
    const body = (await req.json()) as Partial<ProxyRequestPayload>;

    if (!body.providerId || !body.endpointKey) {
      return jsonResponse({ error: 'providerId and endpointKey are required.' }, 400);
    }

    const { data: provider, error: provErr } = await adminClient
      .from('user_providers')
      .select('*')
      .eq('id', body.providerId)
      .maybeSingle();

    if (provErr || !provider) {
      return jsonResponse({ error: 'Provider not found.' }, 404);
    }

    if (provider.owner_user_id !== userId) {
      return jsonResponse({ error: 'Forbidden: provider isolation check failed.' }, 403);
    }

    if (provider.is_informational_only || !provider.base_url) {
      return jsonResponse({
        status: 'not_configured',
        httpStatus: null,
        latencyMs: 0,
        contentType: 'application/json',
        message: 'Provider is unconfigured or marked informational-only.',
      });
    }

    // Per-user rate limit check across recent health logs
    const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();
    const { count: recentCount } = await adminClient
      .from('provider_health_logs')
      .select('id', { count: 'exact', head: true })
      .eq('provider_id', provider.id)
      .gte('checked_at', oneMinuteAgo);

    if ((recentCount ?? 0) >= PROXY_LIMITS.maxRequestsPerMinute) {
      return jsonResponse({
        status: 'rate_limited',
        httpStatus: 429,
        latencyMs: 0,
        contentType: 'application/json',
        message: 'Server proxy rate limit reached (20 requests/min).',
      });
    }

    const endpointCfg = provider.endpoints?.[body.endpointKey];
    if (!endpointCfg || (endpointCfg.method !== 'GET' && endpointCfg.method !== 'POST')) {
      return jsonResponse({ error: 'Invalid or disabled endpoint method.' }, 400);
    }

    const baseUrlObj = await assertSafeExternalUrl(provider.base_url);
    const interpolatedPath = interpolateSafe(String(endpointCfg.path ?? ''), body.variables ?? {});
    const targetUrl = new URL(
      `${baseUrlObj.origin}${baseUrlObj.pathname.replace(/\/+$/, '')}${
        interpolatedPath.startsWith('/') ? interpolatedPath : `/${interpolatedPath}`
      }`
    );

    if (targetUrl.origin !== baseUrlObj.origin) {
      return jsonResponse({ error: 'Blocked path traversal outside configured provider origin.' }, 400);
    }

    for (const qp of Array.isArray(provider.query_params) ? provider.query_params : []) {
      if (qp?.key) {
        targetUrl.searchParams.set(String(qp.key), String(qp.value ?? ''));
      }
    }

    const outboundHeaders = sanitizeOutboundHeaders(
      Array.isArray(provider.headers) ? provider.headers : [],
      endpointCfg.method
    );

    // Load decrypted secret exclusively server-side
    if (provider.auth_type !== 'none') {
      const { data: decryptedSecret } = await adminClient.rpc('service_get_provider_secret', {
        p_provider_id: provider.id,
        p_owner_user_id: userId,
      });

      if (!decryptedSecret || typeof decryptedSecret !== 'string') {
        return jsonResponse({
          status: 'not_configured',
          httpStatus: null,
          latencyMs: 0,
          contentType: 'application/json',
          message: 'Missing encrypted API credential in server vault.',
        });
      }

      secretValuesToRedact.push(decryptedSecret);

      if (provider.auth_type === 'bearer') {
        outboundHeaders[provider.auth_header_name || 'Authorization'] = `Bearer ${decryptedSecret}`;
      } else if (provider.auth_type === 'basic') {
        outboundHeaders[provider.auth_header_name || 'Authorization'] = `Basic ${decryptedSecret}`;
      } else if (provider.auth_type === 'api_key_header') {
        outboundHeaders[provider.auth_header_name || 'x-api-key'] = decryptedSecret;
      } else if (provider.auth_type === 'query_param') {
        targetUrl.searchParams.set(provider.auth_query_param_name || 'api_key', decryptedSecret);
      }
    }

    await assertSafeExternalUrl(targetUrl.toString());

    const timeoutMs = Math.max(
      PROXY_LIMITS.minTimeoutMs,
      Math.min(PROXY_LIMITS.maxTimeoutMs, Number(provider.timeout_ms) || 8000)
    );

    let requestBody: string | undefined;
    if (endpointCfg.method === 'POST' && provider.request_body_template) {
      const interpolated = interpolateSafe(
        String(provider.request_body_template),
        body.variables ?? {}
      ).trim();
      requestBody =
        provider.protocol_type === 'GRAPHQL' && !interpolated.startsWith('{')
          ? JSON.stringify({ query: interpolated, variables: body.variables ?? {} })
          : interpolated;
    }

    if (requestBody && new TextEncoder().encode(requestBody).byteLength > PROXY_LIMITS.maxRequestBytes) {
      return jsonResponse({ error: 'Request payload exceeds 64 KB limit.' }, 400);
    }

    const startedAt = Date.now();
    let upstreamRes: Response;
    try {
      upstreamRes = await fetch(targetUrl.toString(), {
        method: endpointCfg.method,
        headers: outboundHeaders,
        body: requestBody,
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (fetchErr) {
      const msg = redactMessage(
        fetchErr instanceof Error ? fetchErr.message : 'Upstream connection unavailable.',
        secretValuesToRedact
      );
      return jsonResponse({
        status: 'unavailable',
        httpStatus: null,
        latencyMs: Date.now() - startedAt,
        contentType: 'application/json',
        message: msg,
      });
    }

    const latencyMs = Date.now() - startedAt;

    // Strictly block redirects to prevent SSRF via open redirect
    if (upstreamRes.status >= 300 && upstreamRes.status < 400) {
      return jsonResponse({
        status: 'unavailable',
        httpStatus: upstreamRes.status,
        latencyMs,
        contentType: 'text/plain',
        message: 'Blocked unsafe HTTP redirect from upstream provider.',
      });
    }

    const contentType = (upstreamRes.headers.get('content-type') ?? '').toLowerCase();
    let mappedStatus:
      | 'connected'
      | 'auth_failed'
      | 'invalid_response'
      | 'rate_limited'
      | 'unavailable' = 'connected';
    let statusMessage = `Connected via Edge Proxy (${latencyMs}ms).`;
    let parsedPayload: unknown = null;

    if (upstreamRes.status === 401 || upstreamRes.status === 403) {
      mappedStatus = 'auth_failed';
      statusMessage = `HTTP ${upstreamRes.status}: Authentication failed.`;
    } else if (upstreamRes.status === 429) {
      mappedStatus = 'rate_limited';
      statusMessage = 'HTTP 429: Provider rate limit exceeded.';
    } else if (upstreamRes.status >= 500) {
      mappedStatus = 'unavailable';
      statusMessage = `HTTP ${upstreamRes.status}: Upstream server unavailable.`;
    } else if (!upstreamRes.ok) {
      mappedStatus = 'invalid_response';
      statusMessage = `HTTP ${upstreamRes.status}: Unexpected upstream response.`;
    } else if (!contentType.includes('json')) {
      mappedStatus = 'invalid_response';
      statusMessage = `Invalid Content-Type "${contentType || 'unknown'}": JSON expected.`;
    } else {
      try {
        const rawText = await readBoundedResponseText(upstreamRes, PROXY_LIMITS.maxResponseBytes);
        parsedPayload = JSON.parse(rawText);
      } catch (parseErr) {
        mappedStatus = 'invalid_response';
        statusMessage = redactMessage(
          parseErr instanceof Error ? parseErr.message : 'Malformed JSON response.',
          secretValuesToRedact
        );
      }
    }

    const checkedAt = new Date().toISOString();
    if (body.recordHealthCheck !== false) {
      await adminClient.from('provider_health_status').upsert({
        provider_id: provider.id,
        owner_user_id: userId,
        status: mappedStatus,
        last_status_message: statusMessage,
        last_tested_at: checkedAt,
        last_latency_ms: latencyMs,
        http_status: upstreamRes.status,
        content_type: contentType || 'unknown',
        consecutive_failures: mappedStatus === 'connected' ? 0 : 1,
        updated_at: checkedAt,
      });

      await adminClient.from('provider_health_logs').insert({
        provider_id: provider.id,
        owner_user_id: userId,
        status: mappedStatus,
        http_status: upstreamRes.status,
        latency_ms: latencyMs,
        content_type: contentType || 'unknown',
        message: statusMessage,
        checked_at: checkedAt,
      });
    }

    return jsonResponse({
      status: mappedStatus,
      httpStatus: upstreamRes.status,
      latencyMs,
      contentType: contentType || 'application/json',
      message: statusMessage,
      payload: mappedPayload,
      checkedAt,
    });
  } catch (err) {
    const safeMsg = redactMessage(
      err instanceof Error ? err.message : 'Proxy request failed.',
      secretValuesToRedact
    );
    const httpCode = safeMsg.startsWith('Unauthorized') ? 401 : 400;
    return jsonResponse({ error: safeMsg }, httpCode);
  }
});
