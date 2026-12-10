import {
  ANIME_CATALOG,
  toDatabaseAnimeFormat,
  type ContinueWatchingItem,
  type DatabaseAnimeFormat,
} from '@/data/mockAnime';
import { isSupabaseConfigured } from '@/services/supabase/supabaseConfig';
import { supabaseFetch } from '@/services/supabase/supabaseHttpClient';

interface DbWatchlistRow {
  anime_id: string;
  anime_format: DatabaseAnimeFormat;
  anime_title: string;
  added_at: string;
}

interface DbWatchHistoryRow {
  anime_id: string;
  anime_format: DatabaseAnimeFormat;
  episode_number: number;
  episode_title: string;
  progress_ratio: number;
  remaining_label: string;
  last_watched_at: string;
}

export const supabaseWatchlistService = {
  async loadUserWatchlistAndHistory(
    userId: string,
    accessToken: string
  ): Promise<{
    ok: boolean;
    myListIds?: string[];
    continueWatching?: ContinueWatchingItem[];
  }> {
    if (!isSupabaseConfigured()) return { ok: false };

    const [listRes, histRes] = await Promise.all([
      supabaseFetch<DbWatchlistRow[]>(
        `/rest/v1/user_watchlist?user_id=eq.${encodeURIComponent(userId)}&order=added_at.desc`,
        { accessToken }
      ),
      supabaseFetch<DbWatchHistoryRow[]>(
        `/rest/v1/user_watch_history?user_id=eq.${encodeURIComponent(userId)}&order=last_watched_at.desc`,
        { accessToken }
      ),
    ]);

    if (!listRes.ok && !histRes.ok) {
      return { ok: false };
    }

    return {
      ok: true,
      myListIds: listRes.ok && Array.isArray(listRes.data)
        ? listRes.data.map((r) => r.anime_id)
        : undefined,
      continueWatching:
        histRes.ok && Array.isArray(histRes.data)
          ? histRes.data.map((h) => ({
              animeId: h.anime_id,
              episodeNumber: h.episode_number,
              episodeTitle: h.episode_title,
              progress: Number(h.progress_ratio),
              remainingLabel: h.remaining_label,
            }))
          : undefined,
    };
  },

  async addToWatchlist(
    userId: string,
    accessToken: string,
    animeId: string
  ): Promise<void> {
    if (!isSupabaseConfigured()) return;
    const item = ANIME_CATALOG.find((a) => a.id === animeId);
    const animeFormat: DatabaseAnimeFormat = item
      ? toDatabaseAnimeFormat(item.type)
      : 'anime_series';

    await supabaseFetch('/rest/v1/user_watchlist?on_conflict=user_id,anime_id', {
      method: 'POST',
      accessToken,
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: {
        user_id: userId,
        anime_id: animeId,
        anime_format: animeFormat,
        anime_title: item?.title ?? animeId,
      },
    });
  },

  async removeFromWatchlist(
    userId: string,
    accessToken: string,
    animeId: string
  ): Promise<void> {
    if (!isSupabaseConfigured()) return;
    await supabaseFetch(
      `/rest/v1/user_watchlist?user_id=eq.${encodeURIComponent(userId)}&anime_id=eq.${encodeURIComponent(animeId)}`,
      { method: 'DELETE', accessToken }
    );
  },

  async upsertWatchProgress(
    userId: string,
    accessToken: string,
    entry: ContinueWatchingItem
  ): Promise<void> {
    if (!isSupabaseConfigured()) return;
    const item = ANIME_CATALOG.find((a) => a.id === entry.animeId);
    const animeFormat: DatabaseAnimeFormat = item
      ? toDatabaseAnimeFormat(item.type)
      : 'anime_series';

    await supabaseFetch('/rest/v1/user_watch_history?on_conflict=user_id,anime_id', {
      method: 'POST',
      accessToken,
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: {
        user_id: userId,
        anime_id: entry.animeId,
        anime_format: animeFormat,
        episode_number: entry.episodeNumber,
        episode_title: entry.episodeTitle,
        progress_ratio: Number(Math.max(0, Math.min(1, entry.progress)).toFixed(3)),
        remaining_label: entry.remainingLabel,
        last_watched_at: new Date().toISOString(),
      },
    });
  },

  async removeWatchProgress(
    userId: string,
    accessToken: string,
    animeId: string
  ): Promise<void> {
    if (!isSupabaseConfigured()) return;
    await supabaseFetch(
      `/rest/v1/user_watch_history?user_id=eq.${encodeURIComponent(userId)}&anime_id=eq.${encodeURIComponent(animeId)}`,
      { method: 'DELETE', accessToken }
    );
  },
};
