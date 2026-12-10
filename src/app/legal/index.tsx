import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassHeader } from '@/components/GlassHeader';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { LEGAL_PLACEHOLDERS, LEGAL_POLICIES } from '@/data/legalPolicies';

export default function LegalCenterScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <GlassHeader
        showBack
        title="Legal & Privacy Center"
        subtitle="Policies, Draft Disclosures & User Rights"
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: insets.bottom + Spacing.six },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.noticeCard}>
            <Text style={styles.noticeBadge}>DRAFT FOR LEGAL REVIEW · INDIA PRIVACY & CONSUMER LAWS</Text>
            <Text style={styles.noticeTitle}>ANIFLIX Policy & Governance Center</Text>
            <Text style={styles.noticeBody}>
              These documents are structured drafts prepared for review under applicable Indian
              privacy and consumer laws. Operator details marked with [PLACEHOLDER: ...] require
              legal verification before public release. ANIFLIX does not claim legal certification
              without formal review.
            </Text>
            <View style={styles.noticeActions}>
              <Pressable onPress={() => router.push('/settings')} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Privacy & Security Controls →</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.sectionTitle}>ALL POLICY DOCUMENTS ({LEGAL_POLICIES.length})</Text>
            <View style={styles.grid}>
              {LEGAL_POLICIES.map((doc) => (
                <Pressable
                  key={doc.slug}
                  onPress={() => router.push(`/legal/${doc.slug}`)}
                  style={({ pressed }) => [styles.policyCard, pressed && styles.pressed]}>
                  <View style={styles.cardTop}>
                    <Text style={styles.categoryTag}>{doc.category.toUpperCase()}</Text>
                    <Text style={styles.arrowText}>Read →</Text>
                  </View>
                  <Text style={styles.policyTitle}>{doc.title}</Text>
                  <Text style={styles.policyDesc}>{doc.shortDesc}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.placeholderBox}>
            <Text style={styles.sectionTitle}>UNRESOLVED LEGAL PLACEHOLDERS REQUIRING REVIEW</Text>
            {LEGAL_PLACEHOLDERS.map((item) => (
              <Text key={item} style={styles.placeholderItem}>
                • {item}
              </Text>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AniFlixColors.bg,
  },
  scroll: {
    flex: 1,
  },
  contentContainer: {
    paddingTop: Spacing.three,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
  },
  noticeCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
    padding: Spacing.three,
    gap: 8,
  },
  noticeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: AniFlixColors.accentMuted,
    color: AniFlixColors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  noticeTitle: {
    color: AniFlixColors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  noticeBody: {
    color: AniFlixColors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  noticeActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  primaryBtn: {
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  primaryBtnText: {
    color: '#0F0F0F',
    fontSize: 12,
    fontWeight: '800',
  },
  sectionBlock: {
    gap: 10,
  },
  sectionTitle: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  policyCard: {
    flex: 1,
    minWidth: 280,
    backgroundColor: AniFlixColors.bgElevated,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: Spacing.three,
    gap: 6,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryTag: {
    color: AniFlixColors.accent,
    fontSize: 10,
    fontWeight: '800',
  },
  arrowText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  policyTitle: {
    color: AniFlixColors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  policyDesc: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  placeholderBox: {
    backgroundColor: AniFlixColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: Spacing.three,
    gap: 6,
  },
  placeholderItem: {
    color: AniFlixColors.warning,
    fontSize: 12,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.85,
  },
});
