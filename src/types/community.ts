export type UserRole = 'guest' | 'member' | 'admin';

export type ModerationStatus = 'approved' | 'pending_review' | 'flagged' | 'hidden';

export type CommentSortOption = 'newest' | 'popular';

export type ReportReason =
  | 'spoilers'
  | 'harassment'
  | 'spam'
  | 'inappropriate'
  | 'off_topic';

export interface CommunityUser {
  id: string;
  displayName: string;
  handle: string;
  role: UserRole;
  avatarInitial: string;
}

/**
 * Mirrors future Supabase `comments` table schema.
 */
export interface CommentRecord {
  id: string;
  animeId: string;
  episodeNumber: number | null;
  parentId: string | null;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorRole: Exclude<UserRole, 'guest'>;
  authorInitial: string;
  body: string;
  rating: number | null;
  isSpoiler: boolean;
  isPinned: boolean;
  moderationStatus: ModerationStatus;
  likesCount: number;
  likedByUserIds: string[];
  createdAt: string;
  updatedAt: string | null;
  deletedAt: string | null;
}

/**
 * Mirrors future Supabase `comment_likes` join table.
 */
export interface CommentLikeRecord {
  id: string;
  commentId: string;
  userId: string;
  createdAt: string;
}

/**
 * Mirrors future Supabase `comment_reports` moderation table.
 */
export interface CommentReportRecord {
  id: string;
  commentId: string;
  reporterId: string;
  reporterHandle: string;
  reason: ReportReason;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface ListCommentsParams {
  animeId: string;
  episodeNumber?: number | null;
  sortBy: CommentSortOption;
  viewer: CommunityUser;
}

export interface CreateCommentParams {
  animeId: string;
  episodeNumber?: number | null;
  parentId?: string | null;
  body: string;
  rating?: number | null;
  isSpoiler: boolean;
  user: CommunityUser;
}

export interface UpdateCommentParams {
  commentId: string;
  body: string;
  isSpoiler: boolean;
  user: CommunityUser;
}

export interface ReportCommentParams {
  commentId: string;
  reason: ReportReason;
  details?: string;
  user: CommunityUser;
}

export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  code?:
    | 'UNAUTHENTICATED'
    | 'FORBIDDEN'
    | 'VALIDATION_ERROR'
    | 'RATE_LIMITED'
    | 'MODERATION_BLOCKED'
    | 'NOT_FOUND'
    | 'DUPLICATE';
}
