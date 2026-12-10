-- Migration 0002: Anime-Only Watchlist, Watch History & Playback Preferences
-- Product rule: AniFlix exclusively supports anime series, anime movies, OVAs, ONAs, and specials.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'anime_media_format') then
    create type public.anime_media_format as enum (
      'anime_series',
      'anime_movie',
      'ova',
      'ona',
      'special'
    );
  end if;
end $$;

create table if not exists public.user_watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  anime_id text not null check (char_length(trim(anime_id)) between 1 and 120),
  anime_format public.anime_media_format not null default 'anime_series',
  anime_title text not null check (char_length(trim(anime_title)) between 1 and 200),
  added_at timestamptz not null default timezone('utc', now()),
  unique (user_id, anime_id)
);

create index if not exists idx_user_watchlist_user_added
  on public.user_watchlist (user_id, added_at desc);

create table if not exists public.user_watch_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  anime_id text not null check (char_length(trim(anime_id)) between 1 and 120),
  anime_format public.anime_media_format not null default 'anime_series',
  episode_number int not null default 1 check (episode_number >= 1),
  episode_title text not null check (char_length(trim(episode_title)) between 1 and 200),
  progress_ratio numeric(4, 3) not null default 0 check (progress_ratio >= 0 and progress_ratio <= 1),
  remaining_label text not null default '',
  last_watched_at timestamptz not null default timezone('utc', now()),
  unique (user_id, anime_id)
);

create index if not exists idx_user_watch_history_user_recent
  on public.user_watch_history (user_id, last_watched_at desc);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_quality text not null default 'Auto (4K)' check (preferred_quality in ('Auto (4K)', '1080p', '720p')),
  preferred_audio text not null default 'Japanese' check (preferred_audio in ('Japanese', 'English')),
  auto_skip_intro boolean not null default true,
  auto_play_next boolean not null default true,
  wifi_only_downloads boolean not null default true,
  episode_alerts boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_watchlist enable row level security;
alter table public.user_watch_history enable row level security;
alter table public.user_preferences enable row level security;

-- Watchlist strict owner RLS
drop policy if exists "watchlist_select_own" on public.user_watchlist;
create policy "watchlist_select_own"
  on public.user_watchlist for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "watchlist_insert_own" on public.user_watchlist;
create policy "watchlist_insert_own"
  on public.user_watchlist for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "watchlist_update_own" on public.user_watchlist;
create policy "watchlist_update_own"
  on public.user_watchlist for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "watchlist_delete_own" on public.user_watchlist;
create policy "watchlist_delete_own"
  on public.user_watchlist for delete to authenticated
  using (auth.uid() = user_id);

-- Watch history strict owner RLS
drop policy if exists "watch_history_select_own" on public.user_watch_history;
create policy "watch_history_select_own"
  on public.user_watch_history for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "watch_history_insert_own" on public.user_watch_history;
create policy "watch_history_insert_own"
  on public.user_watch_history for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "watch_history_update_own" on public.user_watch_history;
create policy "watch_history_update_own"
  on public.user_watch_history for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "watch_history_delete_own" on public.user_watch_history;
create policy "watch_history_delete_own"
  on public.user_watch_history for delete to authenticated
  using (auth.uid() = user_id);

-- User preferences strict owner RLS
drop policy if exists "preferences_select_own" on public.user_preferences;
create policy "preferences_select_own"
  on public.user_preferences for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "preferences_insert_own" on public.user_preferences;
create policy "preferences_insert_own"
  on public.user_preferences for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "preferences_update_own" on public.user_preferences;
create policy "preferences_update_own"
  on public.user_preferences for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
