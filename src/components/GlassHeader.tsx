import { usePathname, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useResponsive } from '@/hooks/use-responsive';

export interface GlassHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showBrand?: boolean;
  showQuickActions?: boolean;
  rightSlot?: React.ReactNode;
  floating?: boolean;
}

const DESKTOP_NAV_ITEMS = [
  { label: 'Home', href: '/' as const },
  { label: 'Discover', href: '/discover' as const },
  { label: 'Anime', href: '/anime' as const },
  { label: 'Movies', href: '/movies' as const },
  { label: 'Search', href: '/search' as const },
  { label: 'My List', href: '/my-list' as const },
  { label: 'Profile', href: '/profile' as const },
];

export function GlassHeader({
  title,
  subtitle,
  showBack = false,
  showBrand = false,
  showQuickActions = true,
  rightSlot,
  floating = false,
}: GlassHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { isDesktop } = useResponsive();

  return (
    <View
      style={[
        styles.outer,
        floating ? styles.floatingOuter : styles.inlineOuter,
        {
          paddingTop: Math.max(insets.top, 8),
          paddingLeft: Math.max(insets.left, Spacing.three),
          paddingRight: Math.max(insets.right, Spacing.three),
        },
      ]}>
      <View style={styles.inner}>
        <View style={styles.leftGroup}>
          {showBack && (
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              accessibilityLabel="Go back">
              <SymbolView
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                size={18}
                tintColor={AniFlixColors.text}
              />
            </Pressable>
          )}

          {showBrand ? (
            <Pressable
              onPress={() => router.push('/')}
              accessibilityLabel="ANIFLIX Home"
              style={({ pressed }) => [styles.brandRow, pressed && styles.pressed]}>
              <View style={styles.brandMark}>
                <SymbolView
                  name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                  size={14}
                  tintColor="#FFFFFF"
                />
              </View>
              <Text style={styles.brandTitle}>
                ANI<Text style={styles.brandAccent}>FLIX</Text>
              </Text>
            </Pressable>
          ) : (
            <View style={styles.titleBlock}>
              {title ? (
                <Text numberOfLines={1} style={styles.title}>
                  {title}
                </Text>
              ) : null}
              {subtitle ? (
                <Text numberOfLines={1} style={styles.subtitle}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
          )}
        </View>

        {isDesktop && showQuickActions && (
          <View style={styles.desktopLinks}>
            {DESKTOP_NAV_ITEMS.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Pressable
                  key={item.href}
                  onPress={() => router.push(item.href)}
                  style={styles.navLink}>
                  <Text style={[styles.navLinkText, active && styles.navLinkTextActive]}>
                    {item.label}
                  </Text>
                  {active && <View style={styles.activeUnderline} />}
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.rightGroup}>
          {rightSlot}
          {showQuickActions && (
            <>
              {!isDesktop && (
                <Pressable
                  onPress={() => router.push('/search')}
                  style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
                  accessibilityLabel="Search anime">
                  <SymbolView
                    name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
                    size={17}
                    tintColor={AniFlixColors.text}
                  />
                </Pressable>
              )}
              <Pressable
                onPress={() => router.push('/providers')}
                style={({ pressed }) => [
                  isDesktop ? styles.providerBtn : styles.iconBtn,
                  pathname === '/providers' && styles.providerBtnActive,
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Streaming providers">
                <SymbolView
                  name={{ ios: 'server.rack', android: 'dns', web: 'dns' }}
                  size={16}
                  tintColor={
                    pathname === '/providers' ? AniFlixColors.accent : AniFlixColors.textSecondary
                  }
                />
                {isDesktop && (
                  <Text
                    style={[
                      styles.providerBtnText,
                      pathname === '/providers' && styles.providerBtnTextActive,
                    ]}>
                    Streaming Providers
                  </Text>
                )}
              </Pressable>
              <Pressable
                onPress={() => router.push('/settings')}
                style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
                accessibilityLabel="Settings">
                <SymbolView
                  name={{
                    ios: 'gearshape.fill',
                    android: 'display_settings',
                    web: 'display_settings',
                  }}
                  size={17}
                  tintColor={
                    pathname === '/settings' ? AniFlixColors.accent : AniFlixColors.text
                  }
                />
              </Pressable>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    alignItems: 'center',
    zIndex: 30,
    backgroundColor: AniFlixColors.glassBgStrong,
    borderBottomWidth: 1,
    borderBottomColor: AniFlixColors.glassBorderSubtle,
    paddingBottom: 10,
  },
  floatingOuter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 15, 15, 0.86)',
  },
  inlineOuter: {},
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flex: 1,
    minWidth: 0,
  },
  desktopLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navLink: {
    paddingVertical: 7,
    paddingHorizontal: 6,
    position: 'relative',
  },
  navLinkText: {
    color: AniFlixColors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  navLinkTextActive: {
    color: AniFlixColors.text,
    fontWeight: '700',
  },
  activeUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 6,
    right: 6,
    height: 2,
    backgroundColor: AniFlixColors.accent,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandMark: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    color: AniFlixColors.text,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  brandAccent: {
    color: AniFlixColors.accent,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: AniFlixColors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '500',
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  providerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  providerBtnActive: {
    borderColor: AniFlixColors.accent,
  },
  providerBtnText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  providerBtnTextActive: {
    color: AniFlixColors.text,
  },
  pressed: {
    opacity: 0.72,
  },
});
