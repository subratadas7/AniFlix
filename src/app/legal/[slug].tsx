import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassHeader } from '@/components/GlassHeader';
import { StateFeedback } from '@/components/StateFeedback';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { getLegalPolicyBySlug } from '@/data/legalPolicies';

export default function LegalPolicyDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const policy = getLegalPolicyBySlug(slug);

  if (!policy) {
    return (
      <View style={styles.screen}>
        <GlassHeader showBack title="Policy Document" subtitle="Not Found" />
        <View style={styles.centerState}>
          <StateFeedback
            variant="error"
            title="Policy Not Found"
            message={`No policy document found for "${slug ?? ''}".`}
            actionLabel="All Policies"
            onAction={() => router.replace('/legal')}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <GlassHeader
        showBack
        title={policy.title}
        subtitle={policy.category}
        rightSlot={
          <Pressable onPress={() => router.push('/legal')} style={styles.allBtn}>
            <Text style={styles.allBtnText}>All Policies</Text>
          </Pressable>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: insets.bottom + Spacing.six },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.headerCard}>
            <Text style={styles.draftBadge}>{policy.draftStatus}</Text>
            <Text style={styles.docTitle}>{policy.title}</Text>
            <Text style={styles.docSummary}>{policy.shortDesc}</Text>
          </View>

          {policy.sections.map((section) => (
            <View key={section.heading} style={styles.sectionCard}>
              <Text style={styles.sectionHeading}>{section.heading}</Text>
              <Text style={styles.sectionBody}>{section.body}</Text>
            </View>
          ))}

          <View style={styles.footerRow}>
            <Pressable onPress={() => router.push('/settings')} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Manage Privacy Controls →</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/legal')} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Back to Legal &amp; Privacy Center</Text>
            </Pressable>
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
    gap: Spacing.three,
  },
  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  allBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  allBtnText: {
    color: AniFlixColors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  headerCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
    padding: Spacing.three,
    gap: 6,
  },
  draftBadge: {
    alignSelf: 'flex-start',
    backgroundColor: AniFlixColors.accentMuted,
    color: AniFlixColors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    fontSize: 10,
    fontWeight: '800',
  },
  docTitle: {
    color: AniFlixColors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  docSummary: {
    color: AniFlixColors.textSecondary,
    fontSize: 13,
  },
  sectionCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: Spacing.three,
    gap: 6,
  },
  sectionHeading: {
    color: AniFlixColors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  sectionBody: {
    color: AniFlixColors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  secondaryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  secondaryBtnText: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '700',
  },
});
