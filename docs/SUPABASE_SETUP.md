# ANIFLIX Supabase Backend Architecture & Deployment Guide

ANIFLIX runs seamlessly in **Mock Fallback Mode** when Supabase environment variables are absent, preserving full **Guest** browsing, local persistence, mock anime catalog (anime series, anime movies, OVAs, ONAs, specials only), and mock API fixtures.

## 1. Environment Variables

Create `.env.local` in the project root (ignored by git):

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Never add `SUPABASE_SERVICE_ROLE_KEY` or provider secrets into `.env.local` or any `EXPO_PUBLIC_*` variable.

## 2. Database Migrations (Ready — Do Not Auto-Deploy)

Located in `supabase/migrations/`:

1. `202612100001_profiles_and_auth.sql` — `profiles` table, auto-signup trigger (`handle_new_user`), anti-role-escalation trigger, and RLS policies.
2. `202612100002_anime_watchlist_history.sql` — Anime-only `anime_media_format` enum (`anime_series`, `anime_movie`, `ova`, `ona`, `special`), `user_watchlist`, `user_watch_history`, `user_preferences`, and strict owner RLS.
3. `202612100003_providers_vault_health.sql` — `user_providers` (non-secret metadata only, HTTPS + SSRF check), `private.provider_secret_refs` locked behind `service_role` + `supabase_vault`, `provider_health_status`, and `provider_health_logs` with strict owner RLS.
4. `202612100004_comments_discussions_moderation.sql` — `comments`, `comment_likes` (with count trigger), `comment_reports` (auto-flagging trigger), moderation guards, and RLS.

Once you approve deployment and link your Supabase project:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

## 3. Supabase Edge Functions (Server-Side Secrets & SSRF-Safe Outbound Proxy)

Located in `supabase/functions/`:

- `_shared/security.ts` — HTTPS-only check, private/loopback/link-local/cloud-metadata IP rejection, DNS resolution (`Deno.resolveDns`) anti-rebinding validation, `redirect: 'manual'` enforcement, 64 KB request / 1 MB response byte caps, header sanitization, and secret redaction.
- `provider-secrets/index.ts` — Authenticated endpoint to store/rotate/revoke user provider API credentials strictly in `vault.secrets` (`private.provider_secret_refs`) without ever returning raw secrets to the client.
- `provider-proxy/index.ts` — Authenticated outbound API proxy that loads the user's decrypted secret server-side, enforces rate limits (20 req/min/provider), executes the outbound REST/GraphQL request without redirects, validates JSON content-type & payload bounds, and records health snapshots/logs in Postgres.

Deploy after database migration approval:

```bash
supabase functions deploy provider-secrets
supabase functions deploy provider-proxy
```

(`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically into Edge Functions by Supabase.)
