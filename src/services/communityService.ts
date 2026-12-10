import type {
  CommentRecord,
  CommentReportRecord,
  CommunityUser,
  CreateCommentParams,
  ListCommentsParams,
  ModerationStatus,
  ReportCommentParams,
  ServiceResult,
  UpdateCommentParams,
} from '@/types/community';
import {
  canDeleteComment,
  canEditComment,
  canModerateComment,
  canPinComment,
  checkCommentRateLimit,
  isAuthenticated,
  recordRateLimitHit,
  sanitizeAndValidateComment,
} from '@/utils/moderation';

export const DEMO_USERS: Record<'guest' | 'member' | 'admin', CommunityUser> = {
  guest: {
    id: 'guest-viewer',
    displayName: 'Guest Viewer',
    handle: '@guest',
    role: 'guest',
    avatarInitial: 'G',
  },
  member: {
    id: 'user-ren',
    displayName: 'Ren Takahashi',
    handle: '@ren_anime',
    role: 'member',
    avatarInitial: 'R',
  },
  admin: {
    id: 'user-mod-akira',
    displayName: 'Akira Mod',
    handle: '@akira_mod',
    role: 'admin',
    avatarInitial: 'A',
  },
};

const SEEDED_COMMENTS: CommentRecord[] = [
  {
    id: 'cmt-101',
    animeId: 'kurotsuki-eclipse',
    episodeNumber: null,
    parentId: null,
    authorId: 'user-mod-akira',
    authorName: 'Akira Mod',
    authorHandle: '@akira_mod',
    authorRole: 'admin',
    authorInitial: 'A',
    body: 'Welcome to the Kurotsuki: Eclipse Protocol discussion thread! Please use the Spoiler toggle whenever discussing Season 2 twists or manga comparisons.',
    rating: 5,
    isSpoiler: false,
    isPinned: true,
    moderationStatus: 'approved',
    likesCount: 42,
    likedByUserIds: ['user-ren'],
    createdAt: '2026-12-09T14:20:00.000Z',
    updatedAt: null,
    deletedAt: null,
  },
  {
    id: 'cmt-102',
    animeId: 'kurotsuki-eclipse',
    episodeNumber: null,
    parentId: null,
    authorId: 'user-kaito',
    authorName: 'Kaito Vance',
    authorHandle: '@kaitov',
    authorRole: 'member',
    authorInitial: 'K',
    body: 'Studio Vesper went all-out on the violet lighting and rain choreography. The obsidian blade sequence in Episode 7 easily rivals feature film animation.',
    rating: 5,
    isSpoiler: false,
    isPinned: false,
    moderationStatus: 'approved',
    likesCount: 28,
    likedByUserIds: [],
    createdAt: '2026-12-10T09:15:00.000Z',
    updatedAt: null,
    deletedAt: null,
  },
  {
    id: 'cmt-103',
    animeId: 'kurotsuki-eclipse',
    episodeNumber: null,
    parentId: 'cmt-102',
    authorId: 'user-hana',
    authorName: 'Hana Mizuki',
    authorHandle: '@hanam',
    authorRole: 'member',
    authorInitial: 'H',
    body: 'Agreed! Also the soundtrack swell right as the ninth moon aligns gave me chills.',
    rating: null,
    isSpoiler: false,
    isPinned: false,
    moderationStatus: 'approved',
    likesCount: 11,
    likedByUserIds: ['user-ren'],
    createdAt: '2026-12-10T10:02:00.000Z',
    updatedAt: null,
    deletedAt: null,
  },
  {
    id: 'cmt-104',
    animeId: 'kurotsuki-eclipse',
    episodeNumber: null,
    parentId: null,
    authorId: 'user-ren',
    authorName: 'Ren Takahashi',
    authorHandle: '@ren_anime',
    authorRole: 'member',
    authorInitial: 'R',
    body: 'That reveal about Yuna being the original keeper of the Ninth Sigil reframes every single flashback from Season 1.',
    rating: 5,
    isSpoiler: true,
    isPinned: false,
    moderationStatus: 'approved',
    likesCount: 19,
    likedByUserIds: [],
    createdAt: '2026-12-10T11:40:00.000Z',
    updatedAt: null,
    deletedAt: null,
  },
  // Episode-specific discussions
  {
    id: 'cmt-201',
    animeId: 'kurotsuki-eclipse',
    episodeNumber: 1,
    parentId: null,
    authorId: 'user-hana',
    authorName: 'Hana Mizuki',
    authorHandle: '@hanam',
    authorRole: 'member',
    authorInitial: 'H',
    body: 'Strongest premiere episode of the year. The silent rooftop duel before the opening credits hooked me instantly.',
    rating: null,
    isSpoiler: false,
    isPinned: true,
    moderationStatus: 'approved',
    likesCount: 34,
    likedByUserIds: [],
    createdAt: '2026-12-08T18:00:00.000Z',
    updatedAt: null,
    deletedAt: null,
  },
  {
    id: 'cmt-202',
    animeId: 'kurotsuki-eclipse',
    episodeNumber: 1,
    parentId: null,
    authorId: 'user-kaito',
    authorName: 'Kaito Vance',
    authorHandle: '@kaitov',
    authorRole: 'member',
    authorInitial: 'K',
    body: 'Did anyone else catch the cracked watch lying next to the shrine gate at 18:40? Huge foreshadowing for later episodes.',
    rating: null,
    isSpoiler: true,
    isPinned: false,
    moderationStatus: 'approved',
    likesCount: 16,
    likedByUserIds: [],
    createdAt: '2026-12-09T20:10:00.000Z',
    updatedAt: null,
    deletedAt: null,
  },
  {
    id: 'cmt-203',
    animeId: 'kurotsuki-eclipse',
    episodeNumber: 11,
    parentId: null,
    authorId: 'user-ren',
    authorName: 'Ren Takahashi',
    authorHandle: '@ren_anime',
    authorRole: 'member',
    authorInitial: 'R',
    body: 'Echoes in the Rift has the cleanest sakuga cut in the entire season. Cannot wait for EP 12!',
    rating: null,
    isSpoiler: false,
    isPinned: false,
    moderationStatus: 'approved',
    likesCount: 23,
    likedByUserIds: [],
    createdAt: '2026-12-10T15:00:00.000Z',
    updatedAt: null,
    deletedAt: null,
  },
  {
    id: 'cmt-301',
    animeId: 'neon-shinjuku-2099',
    episodeNumber: null,
    parentId: null,
    authorId: 'user-kaito',
    authorName: 'Kaito Vance',
    authorHandle: '@kaitov',
    authorRole: 'member',
    authorInitial: 'K',
    body: 'Pure cyberpunk synth atmosphere. The orbital transit chase sequence felt like classic late-90s OVA energy with modern 4K polish.',
    rating: 4,
    isSpoiler: false,
    isPinned: false,
    moderationStatus: 'approved',
    likesCount: 14,
    likedByUserIds: [],
    createdAt: '2026-12-10T07:45:00.000Z',
    updatedAt: null,
    deletedAt: null,
  },
  {
    id: 'cmt-401',
    animeId: 'movie-solstice-zero',
    episodeNumber: null,
    parentId: null,
    authorId: 'user-hana',
    authorName: 'Hana Mizuki',
    authorHandle: '@hanam',
    authorRole: 'member',
    authorInitial: 'H',
    body: 'An unforgettable 2h14m theatrical experience. The violet ark reentry sequence deserves the biggest screen possible.',
    rating: 5,
    isSpoiler: false,
    isPinned: true,
    moderationStatus: 'approved',
    likesCount: 51,
    likedByUserIds: ['user-ren'],
    createdAt: '2026-12-09T22:10:00.000Z',
    updatedAt: null,
    deletedAt: null,
  },
];

const SEEDED_REPORTS: CommentReportRecord[] = [
  {
    id: 'rep-1',
    commentId: 'cmt-104',
    reporterId: 'user-kaito',
    reporterHandle: '@kaitov',
    reason: 'spoilers',
    details: 'Confirming spoiler tag is active.',
    status: 'resolved',
    createdAt: '2026-12-10T12:00:00.000Z',
  },
];

// In-memory store (designed to be replaced 1:1 with Supabase queries later)
let commentsStore: CommentRecord[] = [...SEEDED_COMMENTS];
let reportsStore: CommentReportRecord[] = [...SEEDED_REPORTS];

function isVisibleToViewer(comment: CommentRecord, viewer: CommunityUser): boolean {
  if (comment.deletedAt) return false;
  if (viewer.role === 'admin') return true;
  if (comment.moderationStatus === 'approved') return true;
  if (comment.authorId === viewer.id && comment.moderationStatus !== 'hidden') return true;
  return false;
}

export const communityService = {
  async listComments({
    animeId,
    episodeNumber = null,
    sortBy,
    viewer,
  }: ListCommentsParams): Promise<ServiceResult<{ comments: CommentRecord[]; reports: CommentReportRecord[] }>> {
    const scopeMatches = commentsStore.filter(
      (c) =>
        c.animeId === animeId &&
        (c.episodeNumber ?? null) === (episodeNumber ?? null) &&
        isVisibleToViewer(c, viewer)
    );

    const sortFn = (a: CommentRecord, b: CommentRecord) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      if (sortBy === 'popular') {
        return (
          b.likesCount - a.likesCount ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    };

    const sorted = [...scopeMatches].sort(sortFn);
    const scopedIds = new Set(sorted.map((c) => c.id));
    const reports =
      viewer.role === 'admin'
        ? reportsStore.filter((r) => scopedIds.has(r.commentId))
        : [];

    return { ok: true, data: { comments: sorted, reports } };
  },

  async createComment(params: CreateCommentParams): Promise<ServiceResult<CommentRecord>> {
    const { animeId, episodeNumber = null, parentId = null, body, rating = null, isSpoiler, user } =
      params;

    if (!isAuthenticated(user)) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        error: 'Guests can read comments, but you must sign in to post.',
      };
    }

    const validation = sanitizeAndValidateComment(body);
    if (!validation.valid) {
      return {
        ok: false,
        code: validation.error?.includes('harassment') ? 'MODERATION_BLOCKED' : 'VALIDATION_ERROR',
        error: validation.error,
      };
    }

    const rateCheck = checkCommentRateLimit(user.id, validation.sanitized);
    if (!rateCheck.allowed) {
      return {
        ok: false,
        code: 'RATE_LIMITED',
        error: rateCheck.error,
      };
    }

    if (parentId) {
      const parent = commentsStore.find((c) => c.id === parentId && !c.deletedAt);
      if (!parent) {
        return {
          ok: false,
          code: 'NOT_FOUND',
          error: 'Parent comment no longer exists.',
        };
      }
    }

    const moderationStatus: ModerationStatus = validation.flaggedForReview
      ? 'pending_review'
      : 'approved';

    const created: CommentRecord = {
      id: `cmt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      animeId,
      episodeNumber: episodeNumber ?? null,
      parentId: parentId ?? null,
      authorId: user.id,
      authorName: user.displayName,
      authorHandle: user.handle,
      authorRole: user.role === 'admin' ? 'admin' : 'member',
      authorInitial: user.avatarInitial,
      body: validation.sanitized,
      rating: parentId ? null : rating,
      isSpoiler,
      isPinned: false,
      moderationStatus,
      likesCount: 0,
      likedByUserIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: null,
      deletedAt: null,
    };

    commentsStore = [created, ...commentsStore];
    recordRateLimitHit(user.id, validation.sanitized);

    return { ok: true, data: created };
  },

  async updateComment(params: UpdateCommentParams): Promise<ServiceResult<CommentRecord>> {
    const { commentId, body, isSpoiler, user } = params;

    if (!isAuthenticated(user)) {
      return { ok: false, code: 'UNAUTHENTICATED', error: 'Sign in required to edit comments.' };
    }

    const target = commentsStore.find((c) => c.id === commentId && !c.deletedAt);
    if (!target) {
      return { ok: false, code: 'NOT_FOUND', error: 'Comment not found.' };
    }

    if (!canEditComment(user, target)) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        error: 'Permission denied: you can only edit your own comments.',
      };
    }

    const validation = sanitizeAndValidateComment(body);
    if (!validation.valid) {
      return { ok: false, code: 'VALIDATION_ERROR', error: validation.error };
    }

    const updated: CommentRecord = {
      ...target,
      body: validation.sanitized,
      isSpoiler,
      moderationStatus: validation.flaggedForReview ? 'pending_review' : target.moderationStatus,
      updatedAt: new Date().toISOString(),
    };

    commentsStore = commentsStore.map((c) => (c.id === commentId ? updated : c));
    return { ok: true, data: updated };
  },

  async deleteComment(commentId: string, user: CommunityUser): Promise<ServiceResult<{ id: string }>> {
    if (!isAuthenticated(user)) {
      return { ok: false, code: 'UNAUTHENTICATED', error: 'Sign in required to delete comments.' };
    }

    const target = commentsStore.find((c) => c.id === commentId && !c.deletedAt);
    if (!target) {
      return { ok: false, code: 'NOT_FOUND', error: 'Comment not found.' };
    }

    if (!canDeleteComment(user, target)) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        error: 'Permission denied: only the author or an admin can delete this comment.',
      };
    }

    const now = new Date().toISOString();
    commentsStore = commentsStore.map((c) =>
      c.id === commentId || c.parentId === commentId ? { ...c, deletedAt: now } : c
    );

    return { ok: true, data: { id: commentId } };
  },

  async toggleLike(commentId: string, user: CommunityUser): Promise<ServiceResult<CommentRecord>> {
    if (!isAuthenticated(user)) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        error: 'Please sign in to like comments.',
      };
    }

    const target = commentsStore.find((c) => c.id === commentId && !c.deletedAt);
    if (!target) {
      return { ok: false, code: 'NOT_FOUND', error: 'Comment not found.' };
    }

    const alreadyLiked = target.likedByUserIds.includes(user.id);
    const likedByUserIds = alreadyLiked
      ? target.likedByUserIds.filter((id) => id !== user.id)
      : [...target.likedByUserIds, user.id];

    const updated: CommentRecord = {
      ...target,
      likedByUserIds,
      likesCount: likedByUserIds.length,
    };

    commentsStore = commentsStore.map((c) => (c.id === commentId ? updated : c));
    return { ok: true, data: updated };
  },

  async reportComment(params: ReportCommentParams): Promise<ServiceResult<CommentReportRecord>> {
    const { commentId, reason, details = '', user } = params;

    if (!isAuthenticated(user)) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        error: 'Please sign in to report comments.',
      };
    }

    const target = commentsStore.find((c) => c.id === commentId && !c.deletedAt);
    if (!target) {
      return { ok: false, code: 'NOT_FOUND', error: 'Comment not found.' };
    }

    const existing = reportsStore.find(
      (r) => r.commentId === commentId && r.reporterId === user.id && r.status === 'open'
    );
    if (existing) {
      return {
        ok: false,
        code: 'DUPLICATE',
        error: 'You already have an open report on this comment.',
      };
    }

    const cleanDetails = details.trim().slice(0, 240);
    const report: CommentReportRecord = {
      id: `rep-${Date.now()}`,
      commentId,
      reporterId: user.id,
      reporterHandle: user.handle,
      reason,
      details: cleanDetails,
      status: 'open',
      createdAt: new Date().toISOString(),
    };

    reportsStore = [report, ...reportsStore];
    commentsStore = commentsStore.map((c) =>
      c.id === commentId && c.moderationStatus === 'approved'
        ? { ...c, moderationStatus: 'flagged' }
        : c
    );

    return { ok: true, data: report };
  },

  async togglePinComment(
    commentId: string,
    user: CommunityUser
  ): Promise<ServiceResult<CommentRecord>> {
    if (!canPinComment(user)) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        error: 'Admin privileges required to pin or unpin comments.',
      };
    }

    const target = commentsStore.find((c) => c.id === commentId && !c.deletedAt && !c.parentId);
    if (!target) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        error: 'Only active top-level comments can be pinned.',
      };
    }

    const updated: CommentRecord = { ...target, isPinned: !target.isPinned };
    commentsStore = commentsStore.map((c) => (c.id === commentId ? updated : c));
    return { ok: true, data: updated };
  },

  async moderateComment(
    commentId: string,
    status: ModerationStatus,
    user: CommunityUser
  ): Promise<ServiceResult<CommentRecord>> {
    if (!canModerateComment(user)) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        error: 'Admin privileges required for moderation actions.',
      };
    }

    const target = commentsStore.find((c) => c.id === commentId && !c.deletedAt);
    if (!target) {
      return { ok: false, code: 'NOT_FOUND', error: 'Comment not found.' };
    }

    const updated: CommentRecord = { ...target, moderationStatus: status };
    commentsStore = commentsStore.map((c) => (c.id === commentId ? updated : c));
    reportsStore = reportsStore.map((r) =>
      r.commentId === commentId ? { ...r, status: status === 'approved' ? 'dismissed' : 'resolved' } : r
    );

    return { ok: true, data: updated };
  },
};
