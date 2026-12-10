-- Migration 0005: Admin Audit Logs, Admin MFA Verification, Consent, Problem Reports & Data Export/Deletion

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (char_length(trim(action)) between 1 and 80),
  target_table text not null,
  target_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_admin_audit_logs_created
  on public.admin_audit_logs (created_at desc);

alter table public.admin_audit_logs enable row level security;

-- Only verified admins can view audit logs; nobody can update/delete audit logs via client APIs
drop policy if exists "admin_audit_logs_select_admin" on public.admin_audit_logs;
create policy "admin_audit_logs_select_admin"
  on public.admin_audit_logs for select to authenticated
  using (public.is_moderator_or_admin());

-- Helper enforcing MFA assurance level (aal2) when admin enforces MFA
create or replace function public.is_mfa_verified_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_moderator_or_admin()
    and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

-- Record moderation & pinning changes automatically in admin_audit_logs
create or replace function public.log_comment_moderation_action()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.moderation_status is distinct from old.moderation_status)
     or (new.is_pinned is distinct from old.is_pinned) then
    if public.is_moderator_or_admin() then
      insert into public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
      values (
        auth.uid(),
        case
          when new.is_pinned is distinct from old.is_pinned then 'comment_pin_toggled'
          else 'comment_moderation_changed'
        end,
        'comments',
        new.id::text,
        jsonb_build_object(
          'previous_status', old.moderation_status,
          'new_status', new.moderation_status,
          'is_pinned', new.is_pinned,
          'aal', coalesce(auth.jwt() ->> 'aal', 'aal1')
        )
      );
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_comments_audit_moderation on public.comments;
create trigger trg_comments_audit_moderation
  after update on public.comments
  for each row execute function public.log_comment_moderation_action();

-- Privacy consents & legal acceptance
create table if not exists public.user_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  essential_storage boolean not null default true,
  preferences_storage boolean not null default true,
  optional_analytics boolean not null default false,
  accepted_policy_version text not null default 'draft-v1',
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_consents_updated_at on public.user_consents;
create trigger trg_user_consents_updated_at
  before update on public.user_consents
  for each row execute function public.set_updated_at();

alter table public.user_consents enable row level security;

drop policy if exists "user_consents_select_own" on public.user_consents;
create policy "user_consents_select_own"
  on public.user_consents for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_consents_upsert_own" on public.user_consents;
create policy "user_consents_upsert_own"
  on public.user_consents for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_consents_update_own" on public.user_consents;
create policy "user_consents_update_own"
  on public.user_consents for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Problem / Grievance / Takedown reports
create table if not exists public.problem_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('bug', 'security', 'privacy', 'copyright', 'abuse', 'appeal')),
  subject text not null check (char_length(trim(subject)) between 3 and 160 and subject !~* '<\s*script'),
  details text not null check (char_length(trim(details)) between 5 and 2000 and details !~* '<\s*script'),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved')),
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.problem_reports enable row level security;

drop policy if exists "problem_reports_insert_auth" on public.problem_reports;
create policy "problem_reports_insert_auth"
  on public.problem_reports for insert to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists "problem_reports_select_own_or_admin" on public.problem_reports;
create policy "problem_reports_select_own_or_admin"
  on public.problem_reports for select to authenticated
  using (auth.uid() = reporter_id or public.is_moderator_or_admin());

-- Data deletion request tracking & self-service export (non-secret records only)
create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending', 'completed', 'cancelled')),
  requested_at timestamptz not null default timezone('utc', now())
);

alter table public.account_deletion_requests enable row level security;

drop policy if exists "deletion_requests_own" on public.account_deletion_requests;
create policy "deletion_requests_own"
  on public.account_deletion_requests for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Strict self-scoped export function (never exposes secrets or private vault schema)
create or replace function public.export_my_user_data()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required to export account data.';
  end if;

  return jsonb_build_object(
    'exported_at', timezone('utc', now()),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = v_uid),
    'watchlist', coalesce((select jsonb_agg(to_jsonb(w)) from public.user_watchlist w where w.user_id = v_uid), '[]'::jsonb),
    'watch_history', coalesce((select jsonb_agg(to_jsonb(h)) from public.user_watch_history h where h.user_id = v_uid), '[]'::jsonb),
    'preferences', (select to_jsonb(pr) from public.user_preferences pr where pr.user_id = v_uid),
    'providers_non_secret', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', up.id,
        'name', up.name,
        'category', up.category,
        'protocol_type', up.protocol_type,
        'base_url', up.base_url,
        'auth_type', up.auth_type,
        'enabled', up.enabled
      ))
      from public.user_providers up where up.owner_user_id = v_uid
    ), '[]'::jsonb),
    'comments', coalesce((select jsonb_agg(to_jsonb(c)) from public.comments c where c.author_id = v_uid and c.deleted_at is null), '[]'::jsonb),
    'consents', (select to_jsonb(uc) from public.user_consents uc where uc.user_id = v_uid)
  );
end;
$$;

revoke all on function public.export_my_user_data() from public, anon;
grant execute on function public.export_my_user_data() to authenticated;
