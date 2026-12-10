import { ANIME_CATALOG, toDatabaseAnimeFormat } from '@/data/mockAnime';
import { communityService } from '@/services/communityService';
import { isSupabaseConfigured } from '@/services/supabase/supabaseConfig';
import { supabaseFetch } from '@/services/supabase/supabaseHttpClient';
import type {
  CommentRecord,
  CommentReportRecord,
  CommunityUser,
  CreateCommentParams,
  ListCommentsParams,
  ModerationStatus,
  ReportCommentParams,
  ReportReason,
  ServiceResult,
  UpdateCommentParams,
} from '@/types/community';
import { canModerateComment, canPinComment, sanitizeAndValidateComment } from '@/utils/moderation';

interface DbCommentRow {
  id: string;
  anime_id: string;
  episode_number: number | null;
  parent_id: string | null;
  author_id: string;
  body: string;
  rating: number | null;
  is_spoiler: boolean;
  is_pinned: boolean;
  moderation_status: ModerationStatus;
  likes_count: number;
  created_at: string;
  updated_at: string | null;
  deleted_at: string | null;
  profiles?: {
    display_name: string;
    handle: string;
    role: 'member' | 'moderator' | 'admin';
    avatar_initial: string;
  } | null;
}

interface DbReportRow {
  id: string;
  comment_id: string;
  reporter_id: string;
  reason: ReportReason;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  created_at: string;
  profiles?: { handle: string } | null;
}

function mapDbComment(row: DbCommentRow, likedCommentIds: Set<string>, viewerId?: string): CommentRecord {
  const role: Exclude<CommunityUser['role'], 'guest'> =
    row.profiles?.role === 'admin' || row.profiles?.role === 'moderator' ? 'admin' : 'member';

  return {
    id: row.id,
    animeId: row.anime_id,
    episodeNumber: row.episode_number,
    parentId: row.parent_id,
    authorId: row.author_id,
    authorName: row.profiles?.display_name ?? 'ANIFLIX Member',
    authorHandle: row.profiles?.handle ?? '@member',
    authorRole: role,
    authorInitial: row.profiles?.avatar_initial ?? 'A',
    body: row.body,
    rating: row.rating,
    isSpoiler: row.is_spoiler,
    isPinned: row.is_pinned,
    moderationStatus: row.moderation_status,
    likesCount: row.likes_count,
    likedByUserIds: viewerId && likedCommentIds.has(row.id) ? [viewerId] : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

/**
 * Comments backend adapter: routes to Supabase Postgres (with RLS) when configured,
 * while preserving full mock & guest browsing when credentials are absent.
 */
export const commentsBackendService = {
  async listComments(
    params: ListCommentsParams,
    accessToken?: string | null
  ): Promise<ServiceResult<{ comments: CommentRecord[]; reports: CommentReportRecord[] }>> {
    if (!isSupabaseConfigured()) {
      return communityService.listComments(params);
    }

    const orderClause =
      params.sortBy === 'popular'
        ? 'is_pinned.desc,likes_count.desc,created_at.desc'
        : 'is_pinned.desc,created_at.desc';

    const epFilter =
      params.episodeNumber === null || params.episodeNumber === undefined
        ? '&episode_number=is.null'
        : `&episode_number=eq.${params.episodeNumber}`;

    const res = await supabaseFetch<DbCommentRow[]>(
      `/rest/v1/comments?anime_id=eq.${encodeURIComponent(params.animeId)}${epFilter}&deleted_at=is.null&select=*,profiles(display_name,handle,role,avatar_initial)&order=${orderClause}`,
      { accessToken }
    );

    if (!res.ok || !Array.isArray(res.data)) {
      return communityService.listComments(params);
    }

    const likedIds = new Set<string>();
    let reports: CommentReportRecord[] = [];

    if (params.viewer.role !== 'guest' && accessToken) {
      const likesRes = await supabaseFetch<{ comment_id: string }[]>(
        `/rest/v1/comment_likes?user_id=eq.${encodeURIComponent(params.viewer.id)}&select=comment_id`,
        { accessToken }
      );
      if (likesRes.ok && Array.isArray(likesRes.data)) {
        likesRes.data.forEach((l) => likedIds.add(l.comment_id));
      }

      if (params.viewer.role === 'admin') {
        const repRes = await supabaseFetch<DbReportRow[]>(
          '/rest/v1/comment_reports?status=eq.open&select=*,profiles(handle)&order=created_at.desc',
          { accessToken }
        );
        if (repRes.ok && Array.isArray(repRes.data)) {
          reports = repRes.data.map((r) => ({
            id: r.id,
            commentId: r.comment_id,
            reporterId: r.reporter_id,
            reporterHandle: r.profiles?.handle ?? '@member',
            reason: r.reason,
            details: r.details,
            status: r.status,
            createdAt: r.created_at,
          }));
        }
      }
    }

    return {
      ok: true,
      data: {
        comments: res.data.map((row) => mapDbComment(row, likedIds, params.viewer.id)),
        reports,
      },
    };
  },

  async createComment(
    params: CreateCommentParams,
    accessToken?: string | null
  ): Promise<ServiceResult<CommentRecord>> {
    if (!isSupabaseConfigured() || !accessToken) {
      return communityService.createComment(params);
    }
    const clean = sanitizeAndValidateComment(params.body);
    if (!clean.valid || !clean.sanitized) {
      return { ok: false, code: 'VALIDATION_ERROR', error: clean.error };
    }
    const anime = ANIME_CATALOG.find((a) => a.id === params.animeId);
    const animeFormat = anime ? toDatabaseAnimeFormat(anime.type) : 'anime_series';

    const res = await supabaseFetch<DbCommentRow[]>(
      '/rest/v1/comments?select=*,profiles(display_name,handle,role,avatar_initial)',
      {
        method: 'POST',
        accessToken,
        headers: { Prefer: 'return=representation' },
        body: {
          anime_id: params.animeId,
          anime_format: animeFormat,
          episode_number: params.episodeNumber ?? null,
          parent_id: params.parentId ?? null,
          author_id: params.user.id,
          body: clean.sanitized,
          rating: params.rating ?? null,
          is_spoiler: params.isSpoiler,
        },
      }
    );

    if (!res.ok || !res.data?.[0]) {
      return { ok: false, code: 'VALIDATION_ERROR', error: res.error ?? 'Unable to post comment.' };
    }
    return { ok: true, data: mapDbComment(res.data[0], new Set()) };
  },

  async updateComment(
    params: UpdateCommentParams,
    accessToken?: string | null
  ): Promise<ServiceResult<CommentRecord>> {
    if (!isSupabaseConfigured() || !accessToken) {
      return communityService.updateComment(params);
    }
    const clean = sanitizeAndValidateComment(params.body);
    if (!clean.valid || !clean.sanitized) {
      return { ok: false, code: 'VALIDATION_ERROR', error: clean.error };
    }

    const res = await supabaseFetch<DbCommentRow[]>(
      `/rest/v1/comments?id=eq.${encodeURIComponent(params.commentId)}&select=*,profiles(display_name,handle,role,avatar_initial)`,
      {
        method: 'PATCH',
        accessToken,
        headers: { Prefer: 'return=representation' },
        body: { body: clean.sanitized, is_spoiler: params.isSpoiler },
      }
    );
    if (!res.ok || !res.data?.[0]) {
      return { ok: false, code: 'FORBIDDEN', error: res.error ?? 'Unable to update comment.' };
    }
    return { ok: true, data: mapDbComment(res.data[0], new Set()) };
  },

  async deleteComment(
    commentId: string,
    user: CommunityUser,
    accessToken?: string | null
  ): Promise<ServiceResult<{ id: string }>> {
    if (!isSupabaseConfigured() || !accessToken) {
      return communityService.deleteComment(commentId, user);
    }
    const res = await supabaseFetch(
      `/rest/v1/comments?id=eq.${encodeURIComponent(commentId)}`,
      {
        method: 'PATCH',
        accessToken,
        body: { deleted_at: new Date().toISOString() },
      }
    );
    return res.ok
      ? { ok: true, data: { id: commentId } }
      : { ok: false, code: 'FORBIDDEN', error: res.error ?? 'Unable to delete comment.' };
  },

  async toggleLike(
    commentId: string,
    user: CommunityUser,
    accessToken?: string | null
  ): Promise<ServiceResult<{ likesCount: number }>> {
    if (!isSupabaseConfigured() || !accessToken) {
      const res = await communityService.toggleLike(commentId, user);
      if (!res.ok || !res.data) {
        return { ok: false, code: res.code, error: res.error };
      }
      return { ok: true, data: { likesCount: res.data.likesCount } };
    }
    if (user.role === 'guest') {
      return { ok: false, code: 'UNAUTHENTICATED', error: 'Sign in required to like comments.' };
    }

    const existing = await supabaseFetch<{ id: string }[]>(
      `/rest/v1/comment_likes?comment_id=eq.${encodeURIComponent(commentId)}&user_id=eq.${encodeURIComponent(user.id)}&select=id`,
      { accessToken }
    );

    if (existing.ok && existing.data && existing.data.length > 0) {
      await supabaseFetch(
        `/rest/v1/comment_likes?comment_id=eq.${encodeURIComponent(commentId)}&user_id=eq.${encodeURIComponent(user.id)}`,
        { method: 'DELETE', accessToken }
      );
    } else {
      await supabaseFetch('/rest/v1/comment_likes', {
        method: 'POST',
        accessToken,
        body: { comment_id: commentId, user_id: user.id },
      });
    }
    return { ok: true, data: { likesCount: 0 } };
  },

  async reportComment(
    params: ReportCommentParams,
    accessToken?: string | null
  ): Promise<ServiceResult<CommentReportRecord>> {
    if (!isSupabaseConfigured() || !accessToken) {
      return communityService.reportComment(params);
    }
    const res = await supabaseFetch('/rest/v1/comment_reports', {
      method: 'POST',
      accessToken,
      body: {
        comment_id: params.commentId,
        reporter_id: params.user.id,
        reason: params.reason,
        details: (params.details ?? '').trim().slice(0, 400),
      },
    });
    if (!res.ok) {
      return { ok: false, code: 'VALIDATION_ERROR', error: res.error ?? 'Report submission failed.' };
    }
    return {
      ok: true,
      data: {
        id: `rpt-${Date.now()}`,
        commentId: params.commentId,
        reporterId: params.user.id,
        reporterHandle: params.user.handle,
        reason: params.reason,
        details: params.details ?? '',
        status: 'open',
        createdAt: new Date().toISOString(),
      },
    };
  },

  async togglePinComment(
    commentId: string,
    user: CommunityUser,
    accessToken?: string | null
  ): Promise<ServiceResult<CommentRecord>> {
    if (!isSupabaseConfigured() || !accessToken) {
      return communityService.togglePinComment(commentId, user);
    }
    if (!canPinComment(user)) {
      return { ok: false, code: 'FORBIDDEN', error: 'Admin privileges required.' };
    }
    const curRes = await supabaseFetch<{ is_pinned: boolean }[]>(
      `/rest/v1/comments?id=eq.${encodeURIComponent(commentId)}&select=is_pinned`,
      { accessToken }
    );
    const currentPinned = Boolean(curRes.data?.[0]?.is_pinned);
    const patchRes = await supabaseFetch<DbCommentRow[]>(
      `/rest/v1/comments?id=eq.${encodeURIComponent(commentId)}&select=*,profiles(display_name,handle,role,avatar_initial)`,
      {
        method: 'PATCH',
        accessToken,
        headers: { Prefer: 'return=representation' },
        body: { is_pinned: !currentPinned },
      }
    );
    if (!patchRes.ok || !patchRes.data?.[0]) {
      return { ok: false, code: 'FORBIDDEN', error: patchRes.error ?? 'Unable to pin comment.' };
    }
    return { ok: true, data: mapDbComment(patchRes.data[0], new Set()) };
  },

  async moderateComment(
    commentId: string,
    status: ModerationStatus,
    user: CommunityUser,
    accessToken?: string | null
  ): Promise<ServiceResult<CommentRecord>> {
    if (!isSupabaseConfigured() || !accessToken) {
      return communityService.moderateComment(commentId, status, user);
    }
    if (!canModerateComment(user)) {
      return { ok: false, code: 'FORBIDDEN', error: 'Admin privileges required.' };
    }
    const patchRes = await supabaseFetch<DbCommentRow[]>(
      `/rest/v1/comments?id=eq.${encodeURIComponent(commentId)}&select=*,profiles(display_name,handle,role,avatar_initial)`,
      {
        method: 'PATCH',
        accessToken,
        headers: { Prefer: 'return=representation' },
        body: { moderation_status: status },
      }
    );
    if (!patchRes.ok || !patchRes.data?.[0]) {
      return { ok: false, code: 'FORBIDDEN', error: patchRes.error ?? 'Moderation failed.' };
    }
    await supabaseFetch(
      `/rest/v1/comment_reports?comment_id=eq.${encodeURIComponent(commentId)}`,
      {
        method: 'PATCH',
        accessToken,
        body: { status: status === 'approved' ? 'dismissed' : 'resolved' },
      }
    );
    return { ok: true, data: mapDbComment(patchRes.data[0], new Set()) };
  },
};
