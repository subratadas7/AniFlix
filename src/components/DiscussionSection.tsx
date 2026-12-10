import { SymbolView } from 'expo-symbols';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { CommentItemCard } from '@/components/CommentItemCard';
import { StateFeedback } from '@/components/StateFeedback';
import { AniFlixColors, Radii, Spacing } from '@/constants/theme';
import { useAniFlix } from '@/context/AniFlixContext';
import { commentsBackendService } from '@/services/supabase/commentsBackendService';
import type {
  CommentRecord,
  CommentReportRecord,
  CommentSortOption,
  ModerationStatus,
  ReportReason,
  UserRole,
} from '@/types/community';
import { isAuthenticated } from '@/utils/moderation';

export interface DiscussionSectionProps {
  animeId: string;
  episodeNumber?: number | null;
  title?: string;
  subtitle?: string;
  showRating?: boolean;
}

const ROLES: { key: UserRole; label: string }[] = [
  { key: 'guest', label: 'Guest' },
  { key: 'member', label: 'Member' },
  { key: 'admin', label: 'Admin' },
];

export function DiscussionSection({
  animeId,
  episodeNumber = null,
  title,
  subtitle,
  showRating = false,
}: DiscussionSectionProps) {
  const { currentUser, switchUserRole, supabaseAccessToken } = useAniFlix();

  const [sortBy, setSortBy] = useState<CommentSortOption>('newest');
  const [comments, setComments] = useState<CommentRecord[]>([]);
  const [reports, setReports] = useState<CommentReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [body, setBody] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [composerNotice, setComposerNotice] = useState<string | null>(null);
  const [showModQueue, setShowModQueue] = useState(false);

  const fetchComments = useCallback(async () => {
    const res = await commentsBackendService.listComments(
      {
        animeId,
        episodeNumber,
        sortBy,
        viewer: currentUser,
      },
      supabaseAccessToken
    );
    if (!res.ok || !res.data) {
      setLoadError(res.error ?? 'Failed to load discussions.');
      setLoading(false);
      return;
    }
    setLoadError(null);
    setComments(res.data.comments);
    setReports(res.data.reports);
    setLoading(false);
  }, [animeId, episodeNumber, sortBy, currentUser, supabaseAccessToken]);

  const loadComments = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    await fetchComments();
  }, [fetchComments]);

  useEffect(() => {
    let active = true;
    commentsBackendService
      .listComments(
        {
          animeId,
          episodeNumber,
          sortBy,
          viewer: currentUser,
        },
        supabaseAccessToken
      )
      .then((res) => {
        if (!active) return;
        if (!res.ok || !res.data) {
          setLoadError(res.error ?? 'Failed to load discussions.');
          setLoading(false);
          return;
        }
        setLoadError(null);
        setComments(res.data.comments);
        setReports(res.data.reports);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [animeId, episodeNumber, sortBy, currentUser, supabaseAccessToken]);

  const topLevel = useMemo(() => comments.filter((c) => !c.parentId), [comments]);

  const repliesByParent = useMemo(() => {
    const map = new Map<string, CommentRecord[]>();
    for (const c of comments) {
      if (!c.parentId) continue;
      const list = map.get(c.parentId) ?? [];
      list.push(c);
      map.set(c.parentId, list);
    }
    for (const [key, list] of map.entries()) {
      map.set(
        key,
        [...list].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )
      );
    }
    return map;
  }, [comments]);

  const flaggedOrPendingCount = useMemo(
    () =>
      comments.filter((c) => c.moderationStatus !== 'approved').length +
      reports.filter((r) => r.status === 'open').length,
    [comments, reports]
  );

  const handlePostComment = async () => {
    setComposerError(null);
    setComposerNotice(null);
    setSubmitting(true);
    const res = await commentsBackendService.createComment(
      {
        animeId,
        episodeNumber,
        parentId: null,
        body,
        rating: showRating ? rating : null,
        isSpoiler,
        user: currentUser,
      },
      supabaseAccessToken
    );
    setSubmitting(false);
    if (!res.ok || !res.data) {
      setComposerError(res.error ?? 'Unable to post comment.');
      return;
    }
    setBody('');
    setIsSpoiler(false);
    if (res.data.moderationStatus === 'pending_review') {
      setComposerNotice('Your comment was queued for moderation review.');
    }
    await loadComments();
  };

  const handleReplySubmit = async (
    parentId: string,
    replyBody: string,
    replySpoiler: boolean
  ): Promise<string | null> => {
    const res = await commentsBackendService.createComment(
      {
        animeId,
        episodeNumber,
        parentId,
        body: replyBody,
        isSpoiler: replySpoiler,
        user: currentUser,
      },
      supabaseAccessToken
    );
    if (!res.ok) return res.error ?? 'Unable to post reply.';
    await loadComments();
    return null;
  };

  const handleEditSubmit = async (
    commentId: string,
    nextBody: string,
    nextSpoiler: boolean
  ): Promise<string | null> => {
    const res = await commentsBackendService.updateComment(
      {
        commentId,
        body: nextBody,
        isSpoiler: nextSpoiler,
        user: currentUser,
      },
      supabaseAccessToken
    );
    if (!res.ok) return res.error ?? 'Unable to save changes.';
    await loadComments();
    return null;
  };

  const handleDelete = async (commentId: string) => {
    const res = await commentsBackendService.deleteComment(
      commentId,
      currentUser,
      supabaseAccessToken
    );
    if (!res.ok) {
      setComposerError(res.error ?? 'Unable to delete comment.');
      return;
    }
    await loadComments();
  };

  const handleToggleLike = async (commentId: string) => {
    const res = await commentsBackendService.toggleLike(
      commentId,
      currentUser,
      supabaseAccessToken
    );
    if (!res.ok) {
      setComposerError(res.error ?? 'Sign in required.');
      return;
    }
    await loadComments();
  };

  const handleReportSubmit = async (
    commentId: string,
    reason: ReportReason,
    details: string
  ): Promise<string | null> => {
    const res = await commentsBackendService.reportComment(
      {
        commentId,
        reason,
        details,
        user: currentUser,
      },
      supabaseAccessToken
    );
    if (!res.ok) return res.error ?? 'Unable to submit report.';
    await loadComments();
    return null;
  };

  const handleTogglePin = async (commentId: string) => {
    const res = await commentsBackendService.togglePinComment(
      commentId,
      currentUser,
      supabaseAccessToken
    );
    if (!res.ok) {
      setComposerError(res.error ?? 'Unable to update pin.');
      return;
    }
    await loadComments();
  };

  const handleModerate = async (commentId: string, status: ModerationStatus) => {
    const res = await commentsBackendService.moderateComment(
      commentId,
      status,
      currentUser,
      supabaseAccessToken
    );
    if (!res.ok) {
      setComposerError(res.error ?? 'Unable to moderate comment.');
      return;
    }
    await loadComments();
  };

  const authed = isAuthenticated(currentUser);
  const heading =
    title ?? (episodeNumber ? `Episode ${episodeNumber} Discussion` : 'Reviews & Discussions');
  const subheading =
    subtitle ??
    (episodeNumber
      ? 'Episode-specific reactions & theories · Use Spoiler tags for twists'
      : 'Community reviews, ratings & moderated discussions');

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <View style={styles.titleLine}>
            <View style={styles.accentBar} />
            <Text style={styles.sectionTitle}>{heading}</Text>
            <View style={styles.countPill}>
              <Text style={styles.countText}>{comments.length}</Text>
            </View>
          </View>
          <Text style={styles.sectionSubtitle}>{subheading}</Text>
        </View>

        <View style={styles.controlsRow}>
          <View style={styles.sortGroup}>
            {(['newest', 'popular'] as CommentSortOption[]).map((opt) => (
              <Pressable
                key={opt}
                onPress={() => setSortBy(opt)}
                style={[styles.sortPill, sortBy === opt && styles.sortPillActive]}>
                <Text style={[styles.sortText, sortBy === opt && styles.sortTextActive]}>
                  {opt === 'newest' ? 'Newest' : 'Popular'}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={loadComments}
            style={({ pressed }) => [styles.refreshBtn, pressed && styles.pressed]}
            accessibilityLabel="Refresh comments">
            <SymbolView
              name={{ ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' }}
              size={15}
              tintColor={AniFlixColors.textSecondary}
            />
          </Pressable>
        </View>
      </View>

      {/* Session Role Switcher */}
      <View style={styles.roleBar}>
        <View style={styles.roleInfo}>
          <SymbolView
            name={{
              ios: 'person.badge.shield.checkmark',
              android: 'admin_panel_settings',
              web: 'admin_panel_settings',
            }}
            size={15}
            tintColor={AniFlixColors.accent}
          />
          <Text style={styles.roleLabel}>
            Session: <Text style={styles.roleBold}>{currentUser.displayName}</Text> (
            {currentUser.role})
          </Text>
        </View>
        <View style={styles.rolePills}>
          {ROLES.map((r) => (
            <Pressable
              key={r.key}
              onPress={() => {
                setComposerError(null);
                switchUserRole(r.key);
              }}
              style={[styles.rolePill, currentUser.role === r.key && styles.rolePillActive]}>
              <Text
                style={[
                  styles.rolePillText,
                  currentUser.role === r.key && styles.rolePillTextActive,
                ]}>
                {r.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Admin Moderation Banner */}
      {currentUser.role === 'admin' && (
        <View style={styles.adminBanner}>
          <View style={styles.adminBannerRow}>
            <View style={styles.adminBannerLeft}>
              <SymbolView
                name={{ ios: 'checkmark.shield.fill', android: 'shield', web: 'shield' }}
                size={16}
                tintColor={AniFlixColors.accent}
              />
              <Text style={styles.adminBannerText}>
                Admin Moderation Active · {flaggedOrPendingCount} items flagged/pending
              </Text>
            </View>
            <Pressable
              onPress={() => setShowModQueue((v) => !v)}
              style={styles.modQueueToggle}>
              <Text style={styles.modQueueToggleText}>
                {showModQueue ? 'Hide Reports' : `Reports (${reports.length})`}
              </Text>
            </Pressable>
          </View>

          {showModQueue && (
            <View style={styles.reportQueueList}>
              {reports.length === 0 ? (
                <Text style={styles.reportEmpty}>No reports filed in this thread.</Text>
              ) : (
                reports.map((rep) => (
                  <View key={rep.id} style={styles.reportItem}>
                    <Text style={styles.reportMeta}>
                      {rep.reporterHandle} reported · {rep.reason.toUpperCase()} · [{rep.status}]
                    </Text>
                    {rep.details ? <Text style={styles.reportDetail}>{rep.details}</Text> : null}
                    <View style={styles.reportActions}>
                      <Pressable
                        onPress={() => handleModerate(rep.commentId, 'approved')}
                        style={styles.modMiniApprove}>
                        <Text style={styles.modMiniText}>Approve Comment</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => handleModerate(rep.commentId, 'hidden')}
                        style={styles.modMiniHide}>
                        <Text style={styles.modMiniText}>Hide Comment</Text>
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}
        </View>
      )}

      {/* Composer or Guest Gate */}
      {!authed ? (
        <View style={styles.guestGate}>
          <SymbolView
            name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }}
            size={20}
            tintColor={AniFlixColors.accent}
          />
          <View style={styles.guestTextWrap}>
            <Text style={styles.guestTitle}>Sign in to join the conversation</Text>
            <Text style={styles.guestSubtitle}>
              Guests can read discussions and reveal spoilers. Sign in to post, reply, like, or report.
            </Text>
          </View>
          <Pressable
            onPress={() => switchUserRole('member')}
            style={({ pressed }) => [styles.signInBtn, pressed && styles.pressed]}>
            <Text style={styles.signInBtnText}>Sign In as Member</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.composer}>
          {showRating && (
            <View style={styles.ratingRow}>
              <Text style={styles.ratingLabel}>YOUR RATING:</Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Pressable key={star} onPress={() => setRating(star)} style={styles.starBtn}>
                    <SymbolView
                      name={{ ios: 'star.fill', android: 'star', web: 'star' }}
                      size={16}
                      tintColor={star <= rating ? AniFlixColors.accent : AniFlixColors.textMuted}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          <TextInput
            value={body}
            onChangeText={(text) => {
              setBody(text);
              if (composerError) setComposerError(null);
            }}
            placeholder={
              episodeNumber
                ? `Share your thoughts on Episode ${episodeNumber}...`
                : 'Write a review or start a discussion (plain text only)...'
            }
            placeholderTextColor={AniFlixColors.textMuted}
            multiline
            maxLength={1000}
            style={styles.composerInput}
          />

          <View style={styles.composerFooter}>
            <View style={styles.composerLeftOpts}>
              <Pressable
                onPress={() => setIsSpoiler((v) => !v)}
                style={[styles.spoilerChip, isSpoiler && styles.spoilerChipActive]}>
                <SymbolView
                  name={{
                    ios: isSpoiler ? 'eye.slash.fill' : 'eye',
                    android: isSpoiler ? 'visibility_off' : 'visibility',
                    web: isSpoiler ? 'visibility_off' : 'visibility',
                  }}
                  size={13}
                  tintColor={isSpoiler ? AniFlixColors.warning : AniFlixColors.textSecondary}
                />
                <Text style={[styles.spoilerChipText, isSpoiler && styles.spoilerChipTextActive]}>
                  {isSpoiler ? 'Spoiler Tagged' : 'Mark Spoiler'}
                </Text>
              </Pressable>

              <Text style={styles.charCount}>{body.length}/1000</Text>
            </View>

            <Pressable
              onPress={handlePostComment}
              disabled={submitting}
              style={({ pressed }) => [
                styles.postBtn,
                submitting && styles.postBtnDisabled,
                pressed && styles.pressed,
              ]}>
              <SymbolView
                name={{ ios: 'paperplane.fill', android: 'send', web: 'send' }}
                size={14}
                tintColor="#0F0F0F"
              />
              <Text style={styles.postBtnText}>{submitting ? 'Posting...' : 'Post'}</Text>
            </Pressable>
          </View>

          {composerError && (
            <View style={styles.errorBanner}>
              <SymbolView
                name={{ ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' }}
                size={14}
                tintColor={AniFlixColors.danger}
              />
              <Text style={styles.errorBannerText}>{composerError}</Text>
            </View>
          )}

          {composerNotice && <Text style={styles.noticeBannerText}>{composerNotice}</Text>}
        </View>
      )}

      {/* List States */}
      {loading ? (
        <StateFeedback
          variant="loading"
          title="Loading Discussions"
          message="Fetching comments, spoiler tags, and moderation status..."
        />
      ) : loadError ? (
        <StateFeedback
          variant="error"
          title="Couldn't Load Comments"
          message={loadError}
          actionLabel="Retry"
          onAction={loadComments}
        />
      ) : topLevel.length === 0 ? (
        <StateFeedback
          variant="empty"
          icon={{ ios: 'bubble.left.and.bubble.right', android: 'forum', web: 'forum' }}
          title="No Discussions Yet"
          message={
            episodeNumber
              ? `Be the first to react to Episode ${episodeNumber}.`
              : 'Be the first to share a review or theory for this title.'
          }
        />
      ) : (
        <View style={styles.listStack}>
          {topLevel.map((comment) => (
            <CommentItemCard
              key={comment.id}
              comment={comment}
              replies={repliesByParent.get(comment.id) ?? []}
              currentUser={currentUser}
              onToggleLike={handleToggleLike}
              onReplySubmit={handleReplySubmit}
              onEditSubmit={handleEditSubmit}
              onDelete={handleDelete}
              onReportSubmit={handleReportSubmit}
              onTogglePin={handleTogglePin}
              onModerate={handleModerate}
              onRequireSignIn={() => setComposerError('Please sign in above to interact.')}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.three,
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    gap: 3,
    flex: 1,
    minWidth: 220,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accentBar: {
    width: 3,
    height: 18,
    backgroundColor: AniFlixColors.accent,
  },
  sectionTitle: {
    color: AniFlixColors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  countPill: {
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.sm,
  },
  countText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: AniFlixColors.textMuted,
    fontSize: 12,
    paddingLeft: 11,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sortGroup: {
    flexDirection: 'row',
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.sm,
    padding: 3,
    gap: 2,
  },
  sortPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radii.xs,
  },
  sortPillActive: {
    backgroundColor: AniFlixColors.accent,
  },
  sortText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  sortTextActive: {
    color: '#0F0F0F',
    fontWeight: '800',
  },
  refreshBtn: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleBar: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  roleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  roleLabel: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  roleBold: {
    color: AniFlixColors.text,
    fontWeight: '800',
  },
  rolePills: {
    flexDirection: 'row',
    gap: 6,
  },
  rolePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  rolePillActive: {
    backgroundColor: AniFlixColors.accent,
    borderColor: AniFlixColors.accent,
  },
  rolePillText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  rolePillTextActive: {
    color: '#0F0F0F',
    fontWeight: '800',
  },
  adminBanner: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
    borderRadius: Radii.md,
    padding: 12,
    gap: 10,
  },
  adminBannerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  adminBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  adminBannerText: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  modQueueToggle: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
  },
  modQueueToggleText: {
    color: AniFlixColors.accent,
    fontSize: 11,
    fontWeight: '800',
  },
  reportQueueList: {
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: AniFlixColors.glassBorderSubtle,
    paddingTop: 8,
  },
  reportEmpty: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  reportItem: {
    backgroundColor: AniFlixColors.surface,
    borderRadius: Radii.sm,
    padding: 10,
    gap: 6,
  },
  reportMeta: {
    color: AniFlixColors.warning,
    fontSize: 11,
    fontWeight: '700',
  },
  reportDetail: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  reportActions: {
    flexDirection: 'row',
    gap: 8,
  },
  modMiniApprove: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
  },
  modMiniHide: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  modMiniText: {
    color: AniFlixColors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  guestGate: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  guestTextWrap: {
    flex: 1,
    minWidth: 200,
    gap: 2,
  },
  guestTitle: {
    color: AniFlixColors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  guestSubtitle: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  signInBtn: {
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  signInBtnText: {
    color: '#0F0F0F',
    fontSize: 12,
    fontWeight: '800',
  },
  composer: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    gap: 10,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ratingLabel: {
    color: AniFlixColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  starBtn: {
    padding: 2,
  },
  composerInput: {
    backgroundColor: AniFlixColors.bg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.sm,
    padding: 12,
    color: AniFlixColors.text,
    fontSize: 14,
    minHeight: 76,
    textAlignVertical: 'top',
  },
  composerFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  composerLeftOpts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  spoilerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  spoilerChipActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderColor: AniFlixColors.warning,
  },
  spoilerChipText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  spoilerChipTextActive: {
    color: AniFlixColors.warning,
  },
  charCount: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  postBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  postBtnDisabled: {
    opacity: 0.6,
  },
  postBtnText: {
    color: '#0F0F0F',
    fontSize: 13,
    fontWeight: '800',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    borderRadius: Radii.sm,
    padding: 10,
  },
  errorBannerText: {
    flex: 1,
    color: AniFlixColors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  noticeBannerText: {
    color: AniFlixColors.warning,
    fontSize: 12,
    fontWeight: '600',
  },
  listStack: {
    gap: 10,
  },
  pressed: {
    opacity: 0.8,
  },
});
