import { SymbolView } from 'expo-symbols';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AniFlixColors, MaxContentWidth, Spacing } from '@/constants/theme';

export interface AnimeRowProps {
  title: string;
  subtitle?: string;
  onSeeAll?: () => void;
  seeAllLabel?: string;
  children: React.ReactNode;
}

export function AnimeRow({
  title,
  subtitle,
  onSeeAll,
  seeAllLabel = 'View All',
  children,
}: AnimeRowProps) {
  return (
    <View style={styles.section}>
      <View style={styles.headerWrap}>
        <View style={styles.headerRow}>
          <View style={styles.titleWrap}>
            <View style={styles.titleLine}>
              <View style={styles.accentBar} />
              <Text style={styles.title}>{title}</Text>
            </View>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>

          {onSeeAll && (
            <Pressable
              onPress={onSeeAll}
              style={({ pressed }) => [styles.seeAllBtn, pressed && styles.pressed]}>
              <Text style={styles.seeAllText}>{seeAllLabel}</Text>
              <SymbolView
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={14}
                tintColor={AniFlixColors.accent}
              />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
    marginBottom: Spacing.four,
  },
  headerWrap: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  headerRow: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  titleWrap: {
    gap: 2,
    flex: 1,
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
  title: {
    color: AniFlixColors.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subtitle: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    paddingLeft: 11,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  seeAllText: {
    color: AniFlixColors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
  scrollContent: {
    paddingHorizontal: Spacing.three,
    gap: 14,
  },
});
