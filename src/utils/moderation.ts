import type { CommentRecord, CommunityUser } from '@/types/community';

const MAX_COMMENT_LENGTH = 1000;
const MIN_COMMENT_LENGTH = 2;
const COOLDOWN_MS = 8_000;
const WINDOW_MS = 60_000;
const MAX_POSTS_PER_WINDOW = 5;

const HTML_OR_CODE_PATTERNS: RegExp[] = [
  /<\s*\/?\s*[a-z][a-z0-9-]*(?:\s+[^>]*)?>/i, // HTML/XML tags like <script>, <img>, <div>
  /<\s*script/i,
  /<\s*iframe/i,
  /javascript\s*:/i,
  /data\s*:\s*text\/html/i,
  /\bon(?:error|load|click|mouseover|focus|submit)\s*=/i,
  /\b(?:eval|Function|setTimeout|setInterval)\s*\(/,
  /(?:<\?php|<%|%>|\$\{.*\})/,
];

const BLOCKED_HARASSMENT_PATTERNS: RegExp[] = [
  /\b(kys|kill yourself|die in a fire)\b/i,
  /\b(hate speech|racial slur|worthless trash|subhuman)\b/i,
  /\b(doxx|swat you|i will find you)\b/i,
];

const REVIEW_FLAG_PATTERNS: RegExp[] = [
  /\b(free nitro|crypto airdrop|click this link|telegram\.me|bit\.ly)\b/i,
  /\b(idiot|loser|moron|stupid)\b/i,
];

export interface SanitizationResult {
  valid: boolean;
  sanitized: string;
  error?: string;
  flaggedForReview?: boolean;
}

/**
 * Strips invisible control characters, blocks HTML/executable payloads,
 * and checks against harassment/spam policies.
 */
export function sanitizeAndValidateComment(raw: string): SanitizationResult {
  // Remove non-printable ASCII control chars except newline & tab
  const cleaned = raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (cleaned.length < MIN_COMMENT_LENGTH) {
    return {
      valid: false,
      sanitized: cleaned,
      error: `Comment must be at least ${MIN_COMMENT_LENGTH} characters.`,
    };
  }

  if (cleaned.length > MAX_COMMENT_LENGTH) {
    return {
      valid: false,
      sanitized: cleaned,
      error: `Comment exceeds ${MAX_COMMENT_LENGTH} character limit.`,
    };
  }

  for (const pattern of HTML_OR_CODE_PATTERNS) {
    if (pattern.test(cleaned)) {
      return {
        valid: false,
        sanitized: cleaned,
        error: 'HTML tags, scripts, and executable code are not allowed in comments.',
      };
    }
  }

  // Block excessive character flooding (e.g., "aaaaaaaaaa")
  if (/(.)\1{9,}/.test(cleaned)) {
    return {
      valid: false,
      sanitized: cleaned,
      error: 'Message blocked by anti-spam flood protection.',
    };
  }

  // Block multi-link spam
  const urlMatches = cleaned.match(/https?:\/\/\S+/gi) ?? [];
  if (urlMatches.length > 1) {
    return {
      valid: false,
      sanitized: cleaned,
      error: 'Multiple external links are blocked to prevent spam.',
    };
  }

  for (const pattern of BLOCKED_HARASSMENT_PATTERNS) {
    if (pattern.test(cleaned)) {
      return {
        valid: false,
        sanitized: cleaned,
        error: 'Comment violates ANIFLIX anti-harassment policy and was blocked.',
      };
    }
  }

  const flaggedForReview = REVIEW_FLAG_PATTERNS.some((pattern) => pattern.test(cleaned));

  return {
    valid: true,
    sanitized: cleaned,
    flaggedForReview,
  };
}

// Per-user in-memory rate limit state (mirrors server/RLS rate limiting)
const userPostTimestamps = new Map<string, number[]>();
const userLastBody = new Map<string, string>();

export function checkCommentRateLimit(
  userId: string,
  sanitizedBody: string
): { allowed: boolean; error?: string } {
  const now = Date.now();
  const history = (userPostTimestamps.get(userId) ?? []).filter((ts) => now - ts < WINDOW_MS);

  const lastTs = history[history.length - 1];
  if (lastTs && now - lastTs < COOLDOWN_MS) {
    const waitSec = Math.ceil((COOLDOWN_MS - (now - lastTs)) / 1000);
    return {
      allowed: false,
      error: `Slow down — please wait ${waitSec}s before posting again.`,
    };
  }

  if (history.length >= MAX_POSTS_PER_WINDOW) {
    return {
      allowed: false,
      error: 'Rate limit reached (max 5 posts per minute). Please try again shortly.',
    };
  }

  const prevBody = userLastBody.get(userId);
  if (prevBody && prevBody.toLowerCase() === sanitizedBody.toLowerCase()) {
    return {
      allowed: false,
      error: 'Duplicate comment detected. Please write something new.',
    };
  }

  return { allowed: true };
}

export function recordRateLimitHit(userId: string, sanitizedBody: string) {
  const now = Date.now();
  const history = (userPostTimestamps.get(userId) ?? []).filter((ts) => now - ts < WINDOW_MS);
  history.push(now);
  userPostTimestamps.set(userId, history);
  userLastBody.set(userId, sanitizedBody);
}

// Role & Ownership Permission Guards
export function isAuthenticated(user: CommunityUser): boolean {
  return user.role !== 'guest';
}

export function canEditComment(user: CommunityUser, comment: CommentRecord): boolean {
  return isAuthenticated(user) && comment.authorId === user.id && !comment.deletedAt;
}

export function canDeleteComment(user: CommunityUser, comment: CommentRecord): boolean {
  if (!isAuthenticated(user) || comment.deletedAt) return false;
  return comment.authorId === user.id || user.role === 'admin';
}

export function canPinComment(user: CommunityUser): boolean {
  return user.role === 'admin';
}

export function canModerateComment(user: CommunityUser): boolean {
  return user.role === 'admin';
}
