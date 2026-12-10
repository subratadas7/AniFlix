-- Migration 0004: Anime Comments, Episode Discussions, Likes & Moderation Reports

do $$
begin
  if not exists (select 1 from pg_type where typname = 'moderation_status') then
    create type public.moderation_status as enum ('approved', 'pending_review', 'flagged', 'hidden');
  end if;
  if not exists (select 1 from pg_type where typname = 'report_reason') then
    create type public.report_reason as enum ('spoilers', 'harassment', 'spam', 'inappropriate', 'off_topic');
  end if;
end $$;

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  anime_id text not null check (char_length(trim(anime_id)) between 1 and 120),
  anime_format public.anime_media_format not null default 'anime_series',
  episode_number int check (episode_number is null or episode_number >= 1),
  parent_id uuid references public.comments(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (
    char_length(trim(body)) between 1 and 2000
    and body !~* '<\s*script'
  ),
  rating int check (rating is null or (rating between 1 and 5)),
  is_spoiler boolean not null default false,
  is_pinned boolean not null default false,
  moderation_status public.moderation_status not null default 'approved',
  likes_count int not null default 0 check (likes_count >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz,
  deleted_at timestamptz
);

create index if not exists idx_comments_anime_episode
  on public.comments (anime_id, episode_number, created_at desc);

create index if not exists idx_comments_parent
  on public.comments (parent_id) where parent_id is not null;

-- Prevent regular members from pinning comments, moderating statuses, or forging likes_count
create or replace function public.enforce_comment_moderation_guards()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_mod boolean := public.is_moderator_or_admin();
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.likes_count := 0;
    if not is_mod then
      new.is_pinned := false;
      new.moderation_status := 'approved';
    end if;
  elsif tg_op = 'UPDATE' then
    new.likes_count := old.likes_count;
    if not is_mod then
      new.is_pinned := old.is_pinned;
      new.moderation_status := old.moderation_status;
    end if;
    new.updated_at := timezone('utc', now());
  end if;

  return new;
end;
$$;

drop trigger if exists trg_comments_moderation_guards on public.comments;
create trigger trg_comments_moderation_guards
  before insert or update on public.comments
  for each row execute function public.enforce_comment_moderation_guards();

create table if not exists public.comment_likes (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (comment_id, user_id)
);

create or replace function public.sync_comment_likes_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.comments
    set likes_count = likes_count + 1
    where id = new.comment_id;
  elsif tg_op = 'DELETE' then
    update public.comments
    set likes_count = greatest(0, likes_count - 1)
    where id = old.comment_id;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_comment_likes_sync on public.comment_likes;
create trigger trg_comment_likes_sync
  after insert or delete on public.comment_likes
  for each row execute function public.sync_comment_likes_count();

create table if not exists public.comment_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason public.report_reason not null,
  details text not null default '' check (char_length(details) <= 500 and details !~* '<\s*script'),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default timezone('utc', now()),
  unique (comment_id, reporter_id)
);

create or replace function public.flag_reported_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.comments
  set moderation_status = 'flagged'
  where id = new.comment_id
    and moderation_status = 'approved';
  return new;
end;
$$;

drop trigger if exists trg_comment_reports_flag on public.comment_reports;
create trigger trg_comment_reports_flag
  after insert on public.comment_reports
  for each row execute function public.flag_reported_comment();

alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.comment_reports enable row level security;

-- Guests & members can read approved comments; authors can view their own; mods view all
drop policy if exists "comments_select_visible" on public.comments;
create policy "comments_select_visible"
  on public.comments for select
  using (
    deleted_at is null
    and (
      moderation_status = 'approved'
      or auth.uid() = author_id
      or public.is_moderator_or_admin()
    )
  );

drop policy if exists "comments_insert_authenticated" on public.comments;
create policy "comments_insert_authenticated"
  on public.comments for insert to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "comments_update_author_or_mod" on public.comments;
create policy "comments_update_author_or_mod"
  on public.comments for update to authenticated
  using (auth.uid() = author_id or public.is_moderator_or_admin())
  with check (auth.uid() = author_id or public.is_moderator_or_admin());

drop policy if exists "comments_delete_author_or_mod" on public.comments;
create policy "comments_delete_author_or_mod"
  on public.comments for delete to authenticated
  using (auth.uid() = author_id or public.is_moderator_or_admin());

-- Likes RLS
drop policy if exists "comment_likes_select_all" on public.comment_likes;
create policy "comment_likes_select_all"
  on public.comment_likes for select
  using (true);

drop policy if exists "comment_likes_insert_own" on public.comment_likes;
create policy "comment_likes_insert_own"
  on public.comment_likes for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "comment_likes_delete_own" on public.comment_likes;
create policy "comment_likes_delete_own"
  on public.comment_likes for delete to authenticated
  using (auth.uid() = user_id);

-- Reports RLS
drop policy if exists "comment_reports_insert_own" on public.comment_reports;
create policy "comment_reports_insert_own"
  on public.comment_reports for insert to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists "comment_reports_select_own_or_mod" on public.comment_reports;
create policy "comment_reports_select_own_or_mod"
  on public.comment_reports for select to authenticated
  using (auth.uid() = reporter_id or public.is_moderator_or_admin());

drop policy if exists "comment_reports_update_mod" on public.comment_reports;
create policy "comment_reports_update_mod"
  on public.comment_reports for update to authenticated
  using (public.is_moderator_or_admin())
  with check (public.is_moderator_or_admin());
