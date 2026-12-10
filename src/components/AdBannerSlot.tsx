import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';

export interface AdBannerSlotProps {
  /** Disabled by default; never shown in player. */
  enabled?: boolean;
  placement?: string;
}

export function AdBannerSlot({ enabled = false, placement = 'home-inline' }: AdBannerSlotProps) {
  if (!enabled) {
    return null;
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.slot}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>AD SLOT · PLACEHOLDER</Text>
        </View>
        <Text style={styles.label}>
          Sponsor Banner Slot ({placement}) — Disabled by default
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.four,
  },
  slot: {
    width: '100%',
    maxWidth: MaxContentWidth,
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderStyle: 'dashed',
    borderRadius: Radii.md,
    paddingVertical: 12,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  badge: {
    backgroundColor: AniFlixColors.accentMuted,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  badgeText: {
    color: AniFlixColors.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  label: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    flex: 1,
  },
});
