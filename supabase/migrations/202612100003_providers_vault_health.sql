-- Migration 0003: Private Per-User Providers, Server-Side Secret Vault & Health Status
-- SECURITY: API secrets are NEVER stored in public tables or exposed to frontend clients.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Enable Supabase Vault when available in the target Supabase project
create extension if not exists supabase_vault with schema vault;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'provider_category') then
    create type public.provider_category as enum (
      'anime_metadata',
      'movie_metadata',
      'search',
      'release_schedule',
      'subtitle_provider',
      'official_video_provider',
      'authorized_playback_provider'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'provider_protocol_type') then
    create type public.provider_protocol_type as enum ('REST', 'GRAPHQL');
  end if;
  if not exists (select 1 from pg_type where typname = 'provider_stream_protocol') then
    create type public.provider_stream_protocol as enum ('HLS', 'DASH', 'MP4', 'EMBED', 'NONE');
  end if;
  if not exists (select 1 from pg_type where typname = 'provider_auth_type') then
    create type public.provider_auth_type as enum ('none', 'bearer', 'api_key_header', 'query_param', 'basic');
  end if;
  if not exists (select 1 from pg_type where typname = 'provider_connection_status') then
    create type public.provider_connection_status as enum (
      'not_configured',
      'not_connected',
      'connected',
      'auth_failed',
      'invalid_response',
      'rate_limited',
      'unavailable'
    );
  end if;
end $$;

create table if not exists public.user_providers (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  preset_id text,
  is_built_in_preset boolean not null default false,
  is_informational_only boolean not null default false,
  name text not null check (char_length(trim(name)) between 1 and 100),
  short_code text not null default 'PR' check (char_length(trim(short_code)) between 1 and 8),
  category public.provider_category not null default 'anime_metadata',
  protocol_type public.provider_protocol_type not null default 'REST',
  stream_protocol public.provider_stream_protocol not null default 'NONE',
  base_url text not null default '' check (
    base_url = '' or (base_url ~ '^https://' and base_url !~* '(localhost|127\.0\.0\.1|169\.254\.169\.254|::1)')
  ),
  documentation_url text,
  compliance_note text,
  official_channels text[] not null default '{}',
  region text not null default 'Global',
  priority int not null default 1 check (priority >= 1),
  enabled boolean not null default false,
  setup_mode text not null default 'quick' check (setup_mode in ('quick', 'advanced')),
  auth_type public.provider_auth_type not null default 'none',
  auth_header_name text not null default 'Authorization',
  auth_query_param_name text not null default 'api_key',
  -- Masked display preview only (e.g. ••••94a2); plaintext secret NEVER stored in public schema
  secret_hint text,
  has_stored_secret boolean not null default false,
  endpoints jsonb not null default '{}'::jsonb,
  headers jsonb not null default '[]'::jsonb,
  query_params jsonb not null default '[]'::jsonb,
  request_body_template text not null default '',
  timeout_ms int not null default 8000 check (timeout_ms between 1000 and 15000),
  retry_policy jsonb not null default '{"maxRetries":1,"backoffMs":300}'::jsonb,
  response_schema text not null default 'aniflix-normalized-v1',
  field_mapping jsonb not null default '{}'::jsonb,
  capabilities jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_user_providers_owner_priority
  on public.user_providers (owner_user_id, priority asc);

drop trigger if exists trg_user_providers_updated_at on public.user_providers;
create trigger trg_user_providers_updated_at
  before update on public.user_providers
  for each row execute function public.set_updated_at();

-- Prevent client roles from forging server-managed secret flags directly
create or replace function public.protect_provider_secret_flags()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() <> 'service_role' then
    if tg_op = 'INSERT' then
      new.has_stored_secret := false;
      new.secret_hint := null;
    elsif tg_op = 'UPDATE' then
      new.has_stored_secret := old.has_stored_secret;
      new.secret_hint := old.secret_hint;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_user_providers_protect_secret_flags on public.user_providers;
create trigger trg_user_providers_protect_secret_flags
  before insert or update on public.user_providers
  for each row execute function public.protect_provider_secret_flags();

-- Server-only secret reference table mapping each provider to a Supabase Vault secret UUID
create table if not exists private.provider_secret_refs (
  provider_id uuid primary key references public.user_providers(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  vault_secret_id uuid not null,
  secret_hint text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table private.provider_secret_refs enable row level security;
revoke all on private.provider_secret_refs from public, anon, authenticated;

-- Service-role-only RPCs backed by encrypted vault.secrets
create or replace function private.upsert_provider_secret(
  p_provider_id uuid,
  p_owner_user_id uuid,
  p_plaintext_secret text,
  p_secret_hint text
)
returns uuid
language plpgsql
security definer
set search_path = private, public, vault
as $$
declare
  v_existing_vault_id uuid;
  v_secret_name text;
  v_new_vault_id uuid;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Forbidden: secret writes require service_role Edge Function context.';
  end if;

  select vault_secret_id into v_existing_vault_id
  from private.provider_secret_refs
  where provider_id = p_provider_id and owner_user_id = p_owner_user_id;

  v_secret_name := 'aniflix_provider_' || p_provider_id::text;

  if v_existing_vault_id is not null then
    perform vault.update_secret(v_existing_vault_id, p_plaintext_secret, v_secret_name, 'AniFlix user provider credential');
    v_new_vault_id := v_existing_vault_id;
  else
    v_new_vault_id := vault.create_secret(p_plaintext_secret, v_secret_name, 'AniFlix user provider credential');
    insert into private.provider_secret_refs (provider_id, owner_user_id, vault_secret_id, secret_hint)
    values (p_provider_id, p_owner_user_id, v_new_vault_id, p_secret_hint);
  end if;

  update private.provider_secret_refs
  set secret_hint = p_secret_hint,
      updated_at = timezone('utc', now())
  where provider_id = p_provider_id;

  update public.user_providers
  set secret_hint = p_secret_hint,
      has_stored_secret = true,
      updated_at = timezone('utc', now())
  where id = p_provider_id and owner_user_id = p_owner_user_id;

  return v_new_vault_id;
end;
$$;

create or replace function private.get_decrypted_provider_secret(
  p_provider_id uuid,
  p_owner_user_id uuid
)
returns text
language plpgsql
security definer
set search_path = private, vault
as $$
declare
  v_vault_id uuid;
  v_secret text;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Forbidden: secret reads require service_role Edge Function context.';
  end if;

  select vault_secret_id into v_vault_id
  from private.provider_secret_refs
  where provider_id = p_provider_id and owner_user_id = p_owner_user_id;

  if v_vault_id is null then
    return null;
  end if;

  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where id = v_vault_id;

  return v_secret;
end;
$$;

create or replace function private.revoke_provider_secret(
  p_provider_id uuid,
  p_owner_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = private, public, vault
as $$
declare
  v_vault_id uuid;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Forbidden: secret revocation requires service_role Edge Function context.';
  end if;

  select vault_secret_id into v_vault_id
  from private.provider_secret_refs
  where provider_id = p_provider_id and owner_user_id = p_owner_user_id;

  delete from private.provider_secret_refs
  where provider_id = p_provider_id and owner_user_id = p_owner_user_id;

  if v_vault_id is not null then
    delete from vault.secrets where id = v_vault_id;
  end if;

  update public.user_providers
  set secret_hint = null,
      has_stored_secret = false,
      updated_at = timezone('utc', now())
  where id = p_provider_id and owner_user_id = p_owner_user_id;
end;
$$;

revoke all on function private.upsert_provider_secret(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function private.get_decrypted_provider_secret(uuid, uuid) from public, anon, authenticated;
revoke all on function private.revoke_provider_secret(uuid, uuid) from public, anon, authenticated;

-- Service-role-only PostgREST RPC wrappers so Edge Functions can invoke private vault helpers safely
create or replace function public.service_upsert_provider_secret(
  p_provider_id uuid,
  p_owner_user_id uuid,
  p_plaintext_secret text,
  p_secret_hint text
)
returns uuid
language plpgsql
security definer
set search_path = private, public, vault
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception 'Forbidden: Edge Function service_role required.';
  end if;
  return private.upsert_provider_secret(p_provider_id, p_owner_user_id, p_plaintext_secret, p_secret_hint);
end;
$$;

create or replace function public.service_get_provider_secret(
  p_provider_id uuid,
  p_owner_user_id uuid
)
returns text
language plpgsql
security definer
set search_path = private, vault
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception 'Forbidden: Edge Function service_role required.';
  end if;
  return private.get_decrypted_provider_secret(p_provider_id, p_owner_user_id);
end;
$$;

create or replace function public.service_revoke_provider_secret(
  p_provider_id uuid,
  p_owner_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = private, public, vault
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception 'Forbidden: Edge Function service_role required.';
  end if;
  perform private.revoke_provider_secret(p_provider_id, p_owner_user_id);
end;
$$;

revoke all on function public.service_upsert_provider_secret(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.service_get_provider_secret(uuid, uuid) from public, anon, authenticated;
revoke all on function public.service_revoke_provider_secret(uuid, uuid) from public, anon, authenticated;
grant execute on function public.service_upsert_provider_secret(uuid, uuid, text, text) to service_role;
grant execute on function public.service_get_provider_secret(uuid, uuid) to service_role;
grant execute on function public.service_revoke_provider_secret(uuid, uuid) to service_role;

-- Latest health snapshot + append-only test audit log
create table if not exists public.provider_health_status (
  provider_id uuid primary key references public.user_providers(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  status public.provider_connection_status not null default 'not_configured',
  last_status_message text not null default 'Not configured yet.',
  last_tested_at timestamptz,
  last_latency_ms int,
  http_status int,
  content_type text,
  consecutive_failures int not null default 0,
  validated_sample_count int not null default 0,
  missing_fields text[] not null default '{}',
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.provider_health_logs (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.user_providers(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  status public.provider_connection_status not null,
  http_status int,
  latency_ms int,
  content_type text,
  validated_sample_count int not null default 0,
  missing_fields text[] not null default '{}',
  message text not null,
  checked_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_provider_health_logs_provider_recent
  on public.provider_health_logs (provider_id, checked_at desc);

alter table public.user_providers enable row level security;
alter table public.provider_health_status enable row level security;
alter table public.provider_health_logs enable row level security;

-- Strict private owner isolation policies
drop policy if exists "providers_select_own" on public.user_providers;
create policy "providers_select_own"
  on public.user_providers for select to authenticated
  using (auth.uid() = owner_user_id);

drop policy if exists "providers_insert_own" on public.user_providers;
create policy "providers_insert_own"
  on public.user_providers for insert to authenticated
  with check (auth.uid() = owner_user_id);

drop policy if exists "providers_update_own" on public.user_providers;
create policy "providers_update_own"
  on public.user_providers for update to authenticated
  using (auth.uid() = owner_user_id)
  with check (auth.uid() = owner_user_id);

drop policy if exists "providers_delete_own" on public.user_providers;
create policy "providers_delete_own"
  on public.user_providers for delete to authenticated
  using (auth.uid() = owner_user_id);

drop policy if exists "provider_health_status_select_own" on public.provider_health_status;
create policy "provider_health_status_select_own"
  on public.provider_health_status for select to authenticated
  using (auth.uid() = owner_user_id);

drop policy if exists "provider_health_logs_select_own" on public.provider_health_logs;
create policy "provider_health_logs_select_own"
  on public.provider_health_logs for select to authenticated
  using (auth.uid() = owner_user_id);
