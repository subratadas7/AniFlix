import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AniFlixColors, Radii } from '@/constants/theme';
import { PROVIDER_CATEGORY_LABELS } from '@/data/builtInPresets';
import type { ProviderCategory, ProviderConnectionStatus } from '@/types/providerEngine';

export const PROVIDER_STATUS_META: Record<
  ProviderConnectionStatus,
  { label: string; bg: string; border: string; color: string }
> = {
  not_configured: {
    label: 'Not Configured',
    bg: 'rgba(115, 115, 115, 0.16)',
    border: 'rgba(115, 115, 115, 0.35)',
    color: AniFlixColors.textSecondary,
  },
  not_connected: {
    label: 'Not Connected',
    bg: 'rgba(56, 189, 248, 0.14)',
    border: 'rgba(56, 189, 248, 0.35)',
    color: AniFlixColors.info,
  },
  connected: {
    label: 'Connected',
    bg: 'rgba(34, 197, 94, 0.16)',
    border: 'rgba(34, 197, 94, 0.4)',
    color: AniFlixColors.success,
  },
  auth_failed: {
    label: 'Authentication Failed',
    bg: 'rgba(239, 68, 68, 0.18)',
    border: 'rgba(239, 68, 68, 0.45)',
    color: AniFlixColors.danger,
  },
  invalid_response: {
    label: 'Invalid Response',
    bg: 'rgba(245, 158, 11, 0.18)',
    border: 'rgba(245, 158, 11, 0.45)',
    color: AniFlixColors.warning,
  },
  rate_limited: {
    label: 'Rate Limited',
    bg: 'rgba(245, 158, 11, 0.18)',
    border: 'rgba(245, 158, 11, 0.45)',
    color: AniFlixColors.warning,
  },
  unavailable: {
    label: 'Unavailable',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.3)',
    color: '#FCA5A5',
  },
};

export function ProviderStatusBadge({ status }: { status: ProviderConnectionStatus }) {
  const meta = PROVIDER_STATUS_META[status];
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg, borderColor: meta.border }]}>
      <View style={[styles.dot, { backgroundColor: meta.color }]} />
      <Text style={[styles.badgeText, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

export function ProviderCategoryBadge({ category }: { category: ProviderCategory }) {
  const meta = PROVIDER_CATEGORY_LABELS[category];
  return (
    <View
      style={[
        styles.categoryPill,
        meta.grantsStreaming ? styles.categoryStreaming : styles.categoryMeta,
      ]}>
      <Text
        style={[
          styles.categoryText,
          meta.grantsStreaming ? styles.categoryStreamingText : styles.categoryMetaText,
        ]}>
        {meta.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  categoryPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    borderWidth: 1,
  },
  categoryMeta: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: AniFlixColors.glassBorder,
  },
  categoryStreaming: {
    backgroundColor: AniFlixColors.accentMuted,
    borderColor: AniFlixColors.accentBorder,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '700',
  },
  categoryMetaText: {
    color: AniFlixColors.textSecondary,
  },
  categoryStreamingText: {
    color: AniFlixColors.accent,
  },
});
