import {
  buildCorsHeaders,
  jsonResponse,
  redactSecretHint,
  requireAuthenticatedUser,
} from '../_shared/security.ts';

interface SecretActionPayload {
  action: 'upsert' | 'revoke';
  providerId: string;
  plaintextSecret?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: buildCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, req);
  }

  try {
    const { userId, adminClient } = await requireAuthenticatedUser(req);
    const body = (await req.json()) as Partial<SecretActionPayload>;

    if (!body.providerId || (body.action !== 'upsert' && body.action !== 'revoke')) {
      return jsonResponse({ error: 'Invalid request payload.' }, 400);
    }

    // Strict ownership verification before touching private vault secrets
    const { data: provider, error: lookupError } = await adminClient
      .from('user_providers')
      .select('id, owner_user_id, auth_type')
      .eq('id', body.providerId)
      .maybeSingle();

    if (lookupError || !provider) {
      return jsonResponse({ error: 'Provider record not found.' }, 404, req);
    }

    if (provider.owner_user_id !== userId) {
      return jsonResponse({ error: 'Forbidden: provider ownership mismatch.' }, 403, req);
    }

    if (body.action === 'revoke') {
      const { error: revokeErr } = await adminClient.rpc('service_revoke_provider_secret', {
        p_provider_id: body.providerId,
        p_owner_user_id: userId,
      });
      if (revokeErr) {
        return jsonResponse({ error: 'Unable to revoke stored credential.' }, 500, req);
      }
      return jsonResponse({ ok: true, hasStoredSecret: false, secretHint: null }, 200, req);
    }

    const secret = (body.plaintextSecret ?? '').trim();
    if (!secret || secret.length > 4096) {
      return jsonResponse({ error: 'API secret must be between 1 and 4096 characters.' }, 400, req);
    }

    const hint = redactSecretHint(secret);
    const { error: upsertErr } = await adminClient.rpc('service_upsert_provider_secret', {
      p_provider_id: body.providerId,
      p_owner_user_id: userId,
      p_plaintext_secret: secret,
      p_secret_hint: hint,
    });

    if (upsertErr) {
      return jsonResponse({ error: 'Failed to encrypt secret into server vault.' }, 500, req);
    }

    // Never return raw secret back to frontend
    return jsonResponse(
      {
        ok: true,
        hasStoredSecret: true,
        secretHint: hint,
      },
      200,
      req
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error.';
    const status = message.startsWith('Unauthorized') ? 401 : 400;
    return jsonResponse({ error: message }, status, req);
  }
});
