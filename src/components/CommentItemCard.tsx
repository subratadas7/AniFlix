import { SymbolView } from 'expo-symbols';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AniFlixColors, Radii } from '@/constants/theme';
import type { CommentRecord, CommunityUser, ModerationStatus, ReportReason } from '@/types/community';
import {
  canDeleteComment,
  canEditComment,
  canModerateComment,
  canPinComment,
  isAuthenticated,
} from '@/utils/moderation';

const REPORT_REASONS: { key: ReportReason; label: string }[] = [
  { key: 'spoilers', label: 'Unmarked Spoilers' },
  { key: 'harassment', label: 'Harassment' },
  { key: 'spam', label: 'Spam / Scam' },
  { key: 'inappropriate', label: 'Inappropriate' },
  { key: 'off_topic', label: 'Off-topic' },
];

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export interface CommentItemCardProps {
  comment: CommentRecord;
  replies?: CommentRecord[];
  currentUser: CommunityUser;
  isReply?: boolean;
  onToggleLike: (commentId: string) => void;
  onReplySubmit: (parentId: string, body: string, isSpoiler: boolean) => Promise<string | null>;
  onEditSubmit: (commentId: string, body: string, isSpoiler: boolean) => Promise<string | null>;
  onDelete: (commentId: string) => void;
  onReportSubmit: (commentId: string, reason: ReportReason, details: string) => Promise<string | null>;
  onTogglePin: (commentId: string) => void;
  onModerate: (commentId: string, status: ModerationStatus) => void;
  onRequireSignIn: () => void;
}

export function CommentItemCard({
  comment,
  replies = [],
  currentUser,
  isReply = false,
  onToggleLike,
  onReplySubmit,
  onEditSubmit,
  onDelete,
  onReportSubmit,
  onTogglePin,
  onModerate,
  onRequireSignIn,
}: CommentItemCardProps) {
  const [spoilerRevealed, setSpoilerRevealed] = useState(false);
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replySpoiler, setReplySpoiler] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.body);
  const [editSpoiler, setEditSpoiler] = useState(comment.isSpoiler);
  const [editError, setEditError] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState(false);

  const [showReportBox, setShowReportBox] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('spoilers');
  const [reportDetails, setReportDetails] = useState('');
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  const liked = comment.likedByUserIds.includes(currentUser.id);
  const canEdit = canEditComment(currentUser, comment);
  const canDelete = canDeleteComment(currentUser, comment);
  const canPin = !isReply && canPinComment(currentUser);
  const canMod = canModerateComment(currentUser);
  const authed = isAuthenticated(currentUser);

  const handleSaveEdit = async () => {
    const err = await onEditSubmit(comment.id, editText, editSpoiler);
    if (err) {
      setEditError(err);
      return;
    }
    setEditError(null);
    setIsEditing(false);
  };

  const handleSendReply = async () => {
    const err = await onReplySubmit(comment.id, replyText, replySpoiler);
    if (err) {
      setReplyError(err);
      return;
    }
    setReplyError(null);
    setReplyText('');
    setReplySpoiler(false);
    setShowReplyBox(false);
  };

  const handleSendReport = async () => {
    const err = await onReportSubmit(comment.id, reportReason, reportDetails);
    if (err) {
      setReportFeedback(err);
      return;
    }
    setReportDetails('');
    setShowReportBox(false);
    setReportFeedback('Report submitted for moderation review.');
  };

  return (
    <View style={styles.outerWrap}>
      <View
        style={[
          styles.card,
          comment.isPinned && styles.cardPinned,
          comment.moderationStatus === 'hidden' && styles.cardHidden,
        ]}>
        {(comment.isPinned || comment.moderationStatus !== 'approved') && (
          <View style={styles.statusHeader}>
            {comment.isPinned && (
              <View style={styles.pinnedPill}>
                <SymbolView
                  name={{ ios: 'pin.fill', android: 'keep', web: 'keep' }}
                  size={11}
                  tintColor={AniFlixColors.accent}
                />
                <Text style={styles.pinnedText}>PINNED</Text>
              </View>
            )}
            {comment.moderationStatus !== 'approved' && (
              <View
                style={[
                  styles.modStatusPill,
                  comment.moderationStatus === 'hidden' ? styles.modHidden : styles.modFlagged,
                ]}>
                <Text style={styles.modStatusText}>
                  {comment.moderationStatus.replace('_', ' ').toUpperCase()}
                </Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.authorRow}>
          <View style={[styles.avatar, comment.authorRole === 'admin' && styles.avatarAdmin]}>
            <Text style={styles.avatarText}>{comment.authorInitial}</Text>
          </View>

          <View style={styles.authorMeta}>
            <View style={styles.nameLine}>
              <Text style={styles.authorName}>{comment.authorName}</Text>
              {comment.authorRole === 'admin' && (
                <View style={styles.adminBadge}>
                  <Text style={styles.adminBadgeText}>ADMIN</Text>
                </View>
              )}
              {typeof comment.rating === 'number' && (
                <View style={styles.ratingBadge}>
                  <SymbolView
                    name={{ ios: 'star.fill', android: 'star', web: 'star' }}
                    size={10}
                    tintColor={AniFlixColors.accent}
                  />
                  <Text style={styles.ratingText}>{comment.rating}/5</Text>
                </View>
              )}
            </View>
            <Text style={styles.handleLine}>
              {comment.authorHandle} · {formatRelativeTime(comment.createdAt)}
              {comment.updatedAt ? ' · edited' : ''}
            </Text>
          </View>
        </View>

        {isEditing ? (
          <View style={styles.inlineEditor}>
            <TextInput
              value={editText}
              onChangeText={setEditText}
              multiline
              maxLength={1000}
              placeholderTextColor={AniFlixColors.textMuted}
              style={styles.editorInput}
            />
            <View style={styles.editorFooter}>
              <Pressable
                onPress={() => setEditSpoiler((v) => !v)}
                style={[styles.spoilerToggle, editSpoiler && styles.spoilerToggleActive]}>
                <Text style={styles.spoilerToggleText}>
                  {editSpoiler ? 'Spoiler: ON' : 'Spoiler: OFF'}
                </Text>
              </Pressable>
              <View style={styles.editorBtns}>
                <Pressable
                  onPress={() => {
                    setIsEditing(false);
                    setEditText(comment.body);
                    setEditError(null);
                  }}
                  style={styles.cancelBtn}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable onPress={handleSaveEdit} style={styles.saveBtn}>
                  <Text style={styles.saveBtnText}>Save</Text>
                </Pressable>
              </View>
            </View>
            {editError && <Text style={styles.errorText}>{editError}</Text>}
          </View>
        ) : comment.isSpoiler && !spoilerRevealed ? (
          <Pressable
            onPress={() => setSpoilerRevealed(true)}
            style={({ pressed }) => [styles.spoilerCurtain, pressed && styles.pressed]}>
            <SymbolView
              name={{ ios: 'eye.slash.fill', android: 'visibility_off', web: 'visibility_off' }}
              size={16}
              tintColor={AniFlixColors.warning}
            />
            <View style={styles.spoilerInfo}>
              <Text style={styles.spoilerTitle}>Spoiler Content Hidden</Text>
              <Text style={styles.spoilerSubtitle}>Tap to reveal this comment</Text>
            </View>
          </Pressable>
        ) : (
          <View style={styles.bodyWrap}>
            {comment.isSpoiler && (
              <Pressable onPress={() => setSpoilerRevealed(false)} style={styles.spoilerTagInline}>
                <Text style={styles.spoilerTagText}>SPOILER (tap to hide)</Text>
              </Pressable>
            )}
            <Text style={styles.bodyText}>{comment.body}</Text>
          </View>
        )}

        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => (authed ? onToggleLike(comment.id) : onRequireSignIn())}
            style={({ pressed }) => [
              styles.actionChip,
              liked && styles.actionChipActive,
              pressed && styles.pressed,
            ]}>
            <SymbolView
              name={
                liked
                  ? { ios: 'heart.fill', android: 'favorite', web: 'favorite' }
                  : { ios: 'heart', android: 'favorite_border', web: 'favorite_border' }
              }
              size={13}
              tintColor={liked ? AniFlixColors.accent : AniFlixColors.textSecondary}
            />
            <Text style={[styles.actionText, liked && styles.actionTextActive]}>
              {comment.likesCount}
            </Text>
          </Pressable>

          {!isReply && (
            <Pressable
              onPress={() => (authed ? setShowReplyBox((v) => !v) : onRequireSignIn())}
              style={({ pressed }) => [styles.actionChip, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'arrowshape.turn.up.left', android: 'reply', web: 'reply' }}
                size={13}
                tintColor={AniFlixColors.textSecondary}
              />
              <Text style={styles.actionText}>Reply</Text>
            </Pressable>
          )}

          {canEdit && !isEditing && (
            <Pressable
              onPress={() => {
                setEditText(comment.body);
                setEditSpoiler(comment.isSpoiler);
                setIsEditing(true);
              }}
              style={({ pressed }) => [styles.actionChip, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                size={12}
                tintColor={AniFlixColors.text}
              />
              <Text style={styles.actionText}>Edit</Text>
            </Pressable>
          )}

          {canDelete &&
            (confirmDelete ? (
              <View style={styles.confirmRow}>
                <Pressable onPress={() => onDelete(comment.id)} style={styles.confirmDeleteBtn}>
                  <Text style={styles.confirmDeleteText}>Confirm Delete</Text>
                </Pressable>
                <Pressable onPress={() => setConfirmDelete(false)} style={styles.cancelMiniBtn}>
                  <Text style={styles.cancelMiniText}>No</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={() => setConfirmDelete(true)}
                style={({ pressed }) => [styles.actionChip, pressed && styles.pressed]}>
                <SymbolView
                  name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                  size={12}
                  tintColor={AniFlixColors.danger}
                />
                <Text style={styles.deleteActionText}>Delete</Text>
              </Pressable>
            ))}

          {comment.authorId !== currentUser.id && (
            <Pressable
              onPress={() => (authed ? setShowReportBox((v) => !v) : onRequireSignIn())}
              style={({ pressed }) => [styles.actionChip, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'flag', android: 'flag', web: 'flag' }}
                size={12}
                tintColor={AniFlixColors.textMuted}
              />
              <Text style={styles.actionText}>Report</Text>
            </Pressable>
          )}
        </View>

        {canMod && (
          <View style={styles.adminBar}>
            <Text style={styles.adminBarLabel}>MOD:</Text>
            {canPin && (
              <Pressable onPress={() => onTogglePin(comment.id)} style={styles.adminChip}>
                <Text style={styles.adminChipText}>{comment.isPinned ? 'Unpin' : 'Pin'}</Text>
              </Pressable>
            )}
            {comment.moderationStatus !== 'approved' && (
              <Pressable
                onPress={() => onModerate(comment.id, 'approved')}
                style={[styles.adminChip, styles.adminApprove]}>
                <Text style={styles.adminChipText}>Approve</Text>
              </Pressable>
            )}
            {comment.moderationStatus !== 'hidden' && (
              <Pressable
                onPress={() => onModerate(comment.id, 'hidden')}
                style={[styles.adminChip, styles.adminHide]}>
                <Text style={styles.adminChipText}>Hide</Text>
              </Pressable>
            )}
          </View>
        )}

        {reportFeedback && <Text style={styles.feedbackNote}>{reportFeedback}</Text>}

        {showReportBox && (
          <View style={styles.reportBox}>
            <Text style={styles.reportTitle}>Report Comment</Text>
            <View style={styles.reasonPills}>
              {REPORT_REASONS.map((r) => (
                <Pressable
                  key={r.key}
                  onPress={() => setReportReason(r.key)}
                  style={[styles.reasonPill, reportReason === r.key && styles.reasonPillActive]}>
                  <Text
                    style={[
                      styles.reasonPillText,
                      reportReason === r.key && styles.reasonPillTextActive,
                    ]}>
                    {r.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={reportDetails}
              onChangeText={setReportDetails}
              placeholder="Optional context for moderators..."
              placeholderTextColor={AniFlixColors.textMuted}
              style={styles.reportInput}
              maxLength={240}
            />
            <View style={styles.editorBtns}>
              <Pressable onPress={() => setShowReportBox(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSendReport} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>Submit Report</Text>
              </Pressable>
            </View>
          </View>
        )}

        {showReplyBox && (
          <View style={styles.inlineEditor}>
            <TextInput
              value={replyText}
              onChangeText={setReplyText}
              placeholder={`Reply to ${comment.authorName}...`}
              placeholderTextColor={AniFlixColors.textMuted}
              multiline
              maxLength={1000}
              style={styles.editorInput}
            />
            <View style={styles.editorFooter}>
              <Pressable
                onPress={() => setReplySpoiler((v) => !v)}
                style={[styles.spoilerToggle, replySpoiler && styles.spoilerToggleActive]}>
                <Text style={styles.spoilerToggleText}>
                  {replySpoiler ? 'Spoiler: ON' : 'Mark Spoiler'}
                </Text>
              </Pressable>
              <View style={styles.editorBtns}>
                <Pressable onPress={() => setShowReplyBox(false)} style={styles.cancelBtn}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable onPress={handleSendReply} style={styles.saveBtn}>
                  <Text style={styles.saveBtnText}>Post Reply</Text>
                </Pressable>
              </View>
            </View>
            {replyError && <Text style={styles.errorText}>{replyError}</Text>}
          </View>
        )}
      </View>

      {replies.length > 0 && (
        <View style={styles.repliesStack}>
          {replies.map((reply) => (
            <CommentItemCard
              key={reply.id}
              comment={reply}
              currentUser={currentUser}
              isReply
              onToggleLike={onToggleLike}
              onReplySubmit={onReplySubmit}
              onEditSubmit={onEditSubmit}
              onDelete={onDelete}
              onReportSubmit={onReportSubmit}
              onTogglePin={onTogglePin}
              onModerate={onModerate}
              onRequireSignIn={onRequireSignIn}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    gap: 8,
  },
  card: {
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    padding: 14,
    gap: 10,
  },
  cardPinned: {
    borderColor: AniFlixColors.accentBorder,
    backgroundColor: AniFlixColors.bgElevated,
  },
  cardHidden: {
    opacity: 0.68,
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  statusHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pinnedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: AniFlixColors.accentMuted,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.xs,
  },
  pinnedText: {
    color: AniFlixColors.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  modStatusPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.xs,
  },
  modFlagged: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
  },
  modHidden: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  modStatusText: {
    color: AniFlixColors.text,
    fontSize: 10,
    fontWeight: '800',
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarAdmin: {
    borderColor: AniFlixColors.accent,
  },
  avatarText: {
    color: AniFlixColors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  authorMeta: {
    flex: 1,
    gap: 2,
  },
  nameLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  authorName: {
    color: AniFlixColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  adminBadge: {
    backgroundColor: AniFlixColors.accentMuted,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: Radii.xs,
  },
  adminBadgeText: {
    color: AniFlixColors.accent,
    fontSize: 9,
    fontWeight: '900',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: AniFlixColors.bgElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.xs,
  },
  ratingText: {
    color: AniFlixColors.accent,
    fontSize: 10,
    fontWeight: '800',
  },
  handleLine: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
  },
  bodyWrap: {
    gap: 6,
  },
  bodyText: {
    color: AniFlixColors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  spoilerCurtain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    borderRadius: Radii.sm,
    padding: 12,
  },
  spoilerInfo: {
    gap: 2,
  },
  spoilerTitle: {
    color: AniFlixColors.warning,
    fontSize: 12,
    fontWeight: '800',
  },
  spoilerSubtitle: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
  },
  spoilerTagInline: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.xs,
  },
  spoilerTagText: {
    color: AniFlixColors.warning,
    fontSize: 10,
    fontWeight: '800',
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  actionChipActive: {
    backgroundColor: AniFlixColors.accentMuted,
    borderColor: AniFlixColors.accentBorder,
  },
  actionText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  actionTextActive: {
    color: AniFlixColors.accent,
  },
  deleteActionText: {
    color: AniFlixColors.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  confirmDeleteBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    borderWidth: 1,
    borderColor: AniFlixColors.danger,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.sm,
  },
  confirmDeleteText: {
    color: AniFlixColors.text,
    fontSize: 11,
    fontWeight: '800',
  },
  cancelMiniBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  cancelMiniText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  adminBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: AniFlixColors.glassBorderSubtle,
    paddingTop: 8,
  },
  adminBarLabel: {
    color: AniFlixColors.accent,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  adminChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.xs,
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  adminApprove: {
    backgroundColor: 'rgba(34, 197, 94, 0.16)',
    borderColor: 'rgba(34, 197, 94, 0.45)',
  },
  adminHide: {
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  adminChipText: {
    color: AniFlixColors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  inlineEditor: {
    gap: 8,
    backgroundColor: AniFlixColors.bg,
    borderRadius: Radii.sm,
    padding: 10,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  editorInput: {
    color: AniFlixColors.text,
    fontSize: 13,
    minHeight: 62,
    textAlignVertical: 'top',
  },
  editorFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  spoilerToggle: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  spoilerToggleActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    borderColor: AniFlixColors.warning,
  },
  spoilerToggleText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  editorBtns: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
  },
  cancelBtnText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  saveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.accent,
  },
  saveBtnText: {
    color: '#0F0F0F',
    fontSize: 12,
    fontWeight: '800',
  },
  errorText: {
    color: AniFlixColors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  feedbackNote: {
    color: AniFlixColors.success,
    fontSize: 11,
    fontWeight: '700',
  },
  reportBox: {
    gap: 8,
    backgroundColor: AniFlixColors.bg,
    borderRadius: Radii.sm,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  reportTitle: {
    color: AniFlixColors.warning,
    fontSize: 12,
    fontWeight: '800',
  },
  reasonPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  reasonPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  reasonPillActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderColor: AniFlixColors.warning,
  },
  reasonPillText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  reasonPillTextActive: {
    color: AniFlixColors.text,
  },
  reportInput: {
    color: AniFlixColors.text,
    fontSize: 12,
    backgroundColor: AniFlixColors.surface,
    borderRadius: Radii.xs,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  repliesStack: {
    marginLeft: 18,
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderLeftColor: AniFlixColors.glassBorder,
    gap: 8,
  },
  pressed: {
    opacity: 0.78,
  },
});
