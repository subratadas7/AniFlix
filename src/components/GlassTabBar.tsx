import { usePathname, useRouter } from 'expo-router';
import type { TabListProps, TabTriggerSlotProps } from 'expo-router/ui';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ComponentProps } from 'react';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useResponsive } from '@/hooks/use-responsive';

export type GlassTabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    label: string;
    icon: SymbolViewProps['name'];
  };

export function GlassTabButton({ label, icon, isFocused, ...props }: GlassTabButtonProps) {
  const { isDesktop } = useResponsive();

  return (
    <Pressable
      {...props}
      style={({ pressed }) => [
        styles.tabItem,
        isDesktop ? styles.tabItemDesktop : styles.tabItemMobile,
        isDesktop && isFocused && styles.tabItemDesktopActive,
        pressed && styles.pressed,
      ]}>
      {!isDesktop && isFocused && <View style={styles.mobileTopBar} />}
      {!isDesktop && (
        <SymbolView
          name={icon}
          size={19}
          tintColor={isFocused ? AniFlixColors.accent : AniFlixColors.textSecondary}
        />
      )}
      <Text
        numberOfLines={1}
        style={[
          styles.tabLabel,
          isDesktop ? styles.tabLabelDesktop : styles.tabLabelMobile,
          isFocused
            ? isDesktop
              ? styles.tabLabelDesktopActive
              : styles.tabLabelMobileActive
            : styles.tabLabelInactive,
        ]}>
        {label}
      </Text>
      {isDesktop && isFocused && <View style={styles.desktopIndicator} />}
    </Pressable>
  );
}

export function GlassTabBar({ children, ...rest }: TabListProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { isDesktop } = useResponsive();

  if (isDesktop) {
    return (
      <View
        {...rest}
        style={[
          styles.desktopBarOuter,
          { paddingTop: Math.max(insets.top, 0) },
        ]}>
        <View style={styles.desktopBarInner}>
          <Pressable
            onPress={() => router.push('/')}
            style={({ pressed }) => [styles.brandPill, pressed && styles.pressed]}>
            <View style={styles.brandOrb}>
              <SymbolView
                name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                size={14}
                tintColor="#FFFFFF"
              />
            </View>
            <Text style={styles.brandName}>
              ANI<Text style={styles.brandAccent}>FLIX</Text>
            </Text>
          </Pressable>

          <View style={styles.desktopNavGroup}>
            {children}

            <Pressable
              onPress={() => router.push('/anime')}
              style={({ pressed }) => [styles.extraNavBtn, pressed && styles.pressed]}>
              <Text
                style={[
                  styles.tabLabel,
                  styles.tabLabelDesktop,
                  pathname === '/anime'
                    ? styles.tabLabelDesktopActive
                    : styles.tabLabelInactive,
                ]}>
                Anime
              </Text>
              {pathname === '/anime' && <View style={styles.desktopIndicator} />}
            </Pressable>

            <Pressable
              onPress={() => router.push('/movies')}
              style={({ pressed }) => [styles.extraNavBtn, pressed && styles.pressed]}>
              <Text
                style={[
                  styles.tabLabel,
                  styles.tabLabelDesktop,
                  pathname === '/movies'
                    ? styles.tabLabelDesktopActive
                    : styles.tabLabelInactive,
                ]}>
                Movies
              </Text>
              {pathname === '/movies' && <View style={styles.desktopIndicator} />}
            </Pressable>
          </View>

          <View style={styles.desktopUtilities}>
            <Pressable
              onPress={() => router.push('/providers')}
              style={({ pressed }) => [
                styles.providerBtn,
                pathname === '/providers' && styles.providerBtnActive,
                pressed && styles.pressed,
              ]}>
              <SymbolView
                name={{ ios: 'server.rack', android: 'dns', web: 'dns' }}
                size={15}
                tintColor={
                  pathname === '/providers' ? AniFlixColors.accent : AniFlixColors.textSecondary
                }
              />
              <Text
                style={[
                  styles.providerBtnText,
                  pathname === '/providers' && styles.providerBtnTextActive,
                ]}>
                Streaming Providers
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/settings')}
              style={({ pressed }) => [styles.utilityIconBtn, pressed && styles.pressed]}
              accessibilityLabel="Settings">
              <SymbolView
                name={{ ios: 'gearshape.fill', android: 'display_settings', web: 'display_settings' }}
                size={17}
                tintColor={AniFlixColors.textSecondary}
              />
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      {...rest}
      style={[
        styles.mobileBarOuter,
        { paddingBottom: Math.max(insets.bottom, 6) },
      ]}>
      <View style={styles.mobileBarInner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  desktopBarOuter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    backgroundColor: 'rgba(15, 15, 15, 0.96)',
    borderBottomWidth: 1,
    borderBottomColor: AniFlixColors.glassBorderSubtle,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
  },
  desktopBarInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandOrb: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: AniFlixColors.text,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  brandAccent: {
    color: AniFlixColors.accent,
  },
  desktopNavGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: Spacing.two,
  },
  extraNavBtn: {
    height: 60,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  mobileBarOuter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    backgroundColor: '#141414',
    borderTopWidth: 1,
    borderTopColor: AniFlixColors.glassBorderSubtle,
  },
  mobileBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    height: 54,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tabItemMobile: {
    flex: 1,
    height: 54,
    gap: 3,
    paddingHorizontal: 2,
  },
  tabItemDesktop: {
    height: 60,
    paddingHorizontal: 10,
  },
  tabItemDesktopActive: {},
  mobileTopBar: {
    position: 'absolute',
    top: 0,
    width: 28,
    height: 2,
    backgroundColor: AniFlixColors.accent,
  },
  desktopIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 8,
    right: 8,
    height: 2,
    backgroundColor: AniFlixColors.accent,
  },
  tabLabel: {
    fontWeight: '600',
  },
  tabLabelMobile: {
    fontSize: 10,
  },
  tabLabelDesktop: {
    fontSize: 13,
  },
  tabLabelMobileActive: {
    color: AniFlixColors.accent,
    fontWeight: '700',
  },
  tabLabelDesktopActive: {
    color: AniFlixColors.text,
    fontWeight: '700',
  },
  tabLabelInactive: {
    color: AniFlixColors.textSecondary,
  },
  desktopUtilities: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  providerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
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
  utilityIconBtn: {
    width: 34,
    height: 34,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
