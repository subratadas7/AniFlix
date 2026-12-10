import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { AniFlixColors, Radii, Spacing } from '@/constants/theme';

export type FeedbackVariant = 'loading' | 'empty' | 'error';

export interface StateFeedbackProps {
  variant: FeedbackVariant;
  title: string;
  message: string;
  icon?: SymbolViewProps['name'];
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}

export function StateFeedback({
  variant,
  title,
  message,
  icon,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
}: StateFeedbackProps) {
  const defaultIcon: SymbolViewProps['name'] =
    variant === 'error'
      ? { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' }
      : { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' };

  const iconTint =
    variant === 'error' ? AniFlixColors.danger : AniFlixColors.textSecondary;

  return (
    <View style={[styles.card, variant === 'error' && styles.cardError]}>
      <View style={[styles.iconBox, variant === 'error' && styles.iconBoxError]}>
        {variant === 'loading' ? (
          <ActivityIndicator size="small" color={AniFlixColors.accent} />
        ) : (
          <SymbolView name={icon ?? defaultIcon} size={24} tintColor={iconTint} />
        )}
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>

      {(actionLabel || secondaryLabel) && (
        <View style={styles.actionsRow}>
          {actionLabel && onAction && (
            <Pressable
              onPress={onAction}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
              <Text style={styles.primaryBtnText}>{actionLabel}</Text>
            </Pressable>
          )}
          {secondaryLabel && onSecondaryAction && (
            <Pressable
              onPress={onSecondaryAction}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
              <Text style={styles.secondaryBtnText}>{secondaryLabel}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: Spacing.four,
    alignItems: 'center',
    gap: 10,
  },
  cardError: {
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  iconBoxError: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  title: {
    color: AniFlixColors.text,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    color: AniFlixColors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    maxWidth: 400,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 6,
  },
  primaryBtn: {
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radii.md,
  },
  primaryBtnText: {
    color: '#0F0F0F',
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryBtn: {
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radii.md,
  },
  secondaryBtnText: {
    color: AniFlixColors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
});
