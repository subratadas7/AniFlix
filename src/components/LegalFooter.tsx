import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import type { LegalPolicySlug } from '@/data/legalPolicies';

const FOOTER_LINKS: { label: string; route: `/legal/${LegalPolicySlug}` | '/legal' | '/settings' }[] = [
  { label: 'Legal & Privacy Center', route: '/legal' },
  { label: 'Privacy Policy', route: '/legal/privacy-policy' },
  { label: 'Terms of Service', route: '/legal/terms-of-service' },
  { label: 'Cookie Policy', route: '/legal/cookie-policy' },
  { label: 'Copyright & Takedown', route: '/legal/copyright-takedown' },
  { label: 'Grievance & Security', route: '/legal/contact-grievance' },
  { label: 'Privacy Preferences', route: '/settings' },
];

export function LegalFooter() {
  return (
    <View style={styles.footerOuter}>
      <View style={styles.footerInner}>
        <View style={styles.brandRow}>
          <Text style={styles.brandText}>ANIFLIX</Text>
          <Text style={styles.scopeText}>
            Exclusively Anime · Series · Anime Movies · OVAs · ONAs · Specials
          </Text>
        </View>

        <View style={styles.linksRow}>
          {FOOTER_LINKS.map((item) => (
            <Pressable
              key={item.route}
              onPress={() => router.push(item.route)}
              style={({ pressed }) => [styles.linkPill, pressed && styles.pressed]}>
              <Text style={styles.linkText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.disclaimerText}>
          Copyright (c) [PLACEHOLDER: Year] [PLACEHOLDER: Legal Entity Name] · All Rights Reserved ·
          Security Contact: [PLACEHOLDER: security@...] · Draft policies pending Indian legal review
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footerOuter: {
    marginTop: Spacing.three,
    borderTopWidth: 1,
    borderTopColor: AniFlixColors.glassBorder,
    backgroundColor: AniFlixColors.bgElevated,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
  },
  footerInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 12,
  },
  brandRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  brandText: {
    color: AniFlixColors.accent,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  scopeText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  linksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  linkPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  linkText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  disclaimerText: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
  },
  pressed: {
    opacity: 0.75,
  },
});
