import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassHeader } from '@/components/GlassHeader';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useAniFlix } from '@/context/AniFlixContext';
import { useResponsive } from '@/hooks/use-responsive';
import type { UserRole } from '@/types/community';

const ROLE_OPTIONS: { key: UserRole; label: string }[] = [
  { key: 'guest', label: 'Guest' },
  { key: 'member', label: 'Member' },
  { key: 'admin', label: 'Admin' },
];

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDesktop } = useResponsive();

  const {
    myListIds,
    continueWatching,
    providers,
    settings,
    currentUser,
    switchUserRole,
    supabaseMode,
    supabaseStatusReason,
    supabaseAccessToken,
    signInWithSupabase,
    signUpWithSupabase,
    signOutSupabase,
  } = useAniFlix();
  const enabledProviders = providers.filter((p) => p.enabled).length;

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const handleSupabaseAuth = async () => {
    setAuthMessage(null);
    setAuthBusy(true);
    if (authMode === 'signin') {
      const res = await signInWithSupabase(email, password);
      setAuthMessage(res.ok ? 'Signed in to Supabase.' : res.error ?? 'Sign in failed.');
    } else {
      const res = await signUpWithSupabase(email, password, displayName);
      setAuthMessage(
        res.ok
          ? res.needsEmailVerification
            ? 'Check your email to confirm your account.'
            : 'Account created and signed in.'
          : res.error ?? 'Sign up failed.'
      );
    }
    setAuthBusy(false);
  };

  return (
    <View style={styles.screen}>
      {!isDesktop && <GlassHeader title="Profile" subtitle="Account & Session" />}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.contentContainer,
          {
            paddingTop: isDesktop ? 80 : Spacing.two,
            paddingBottom: isDesktop ? Spacing.five : insets.bottom + 84,
          },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.profileCard}>
            <View style={styles.avatarBox}>
              <Text style={styles.avatarLetter}>{currentUser.avatarInitial}</Text>
            </View>
            <View style={styles.profileMeta}>
              <View style={styles.nameRow}>
                <Text style={styles.profileName}>{currentUser.displayName}</Text>
                <View style={styles.tierBadge}>
                  <Text style={styles.tierText}>{currentUser.role.toUpperCase()} SESSION</Text>
                </View>
              </View>
              <Text style={styles.profileHandle}>
                {currentUser.handle} ·{' '}
                {supabaseAccessToken
                  ? 'Authenticated via Supabase'
                  : 'Local Session (Guest browsing enabled)'}
              </Text>
              <Text style={styles.profilePrefs}>
                Playback: {settings.preferredQuality} · {settings.preferredAudio} Audio
              </Text>
              <View style={styles.roleSwitchRow}>
                {ROLE_OPTIONS.map((opt) => (
                  <Pressable
                    key={opt.key}
                    onPress={() => switchUserRole(opt.key)}
                    style={[
                      styles.roleSwitchPill,
                      currentUser.role === opt.key && styles.roleSwitchPillActive,
                    ]}>
                    <Text
                      style={[
                        styles.roleSwitchText,
                        currentUser.role === opt.key && styles.roleSwitchTextActive,
                      ]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{myListIds.length}</Text>
              <Text style={styles.statLabel}>Saved in My List</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{continueWatching.length}</Text>
              <Text style={styles.statLabel}>In Progress</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{enabledProviders}</Text>
              <Text style={styles.statLabel}>Active Providers</Text>
            </View>
          </View>

          <View style={styles.backendCard}>
            <View style={styles.backendHeader}>
              <Text style={styles.backendTitle}>BACKEND &amp; OPTIONAL AUTHENTICATION</Text>
              <View
                style={[
                  styles.modePill,
                  supabaseMode === 'supabase' ? styles.modePillLive : styles.modePillMock,
                ]}>
                <Text style={styles.modePillText}>
                  {supabaseMode === 'supabase' ? 'SUPABASE CONNECTED' : 'MOCK FALLBACK MODE'}
                </Text>
              </View>
            </View>
            <Text style={styles.backendDesc}>{supabaseStatusReason}</Text>

            {supabaseMode === 'supabase' ? (
              supabaseAccessToken ? (
                <Pressable onPress={signOutSupabase} style={styles.authSecondaryBtn}>
                  <Text style={styles.authSecondaryText}>Sign Out (Switch to Guest Mode)</Text>
                </Pressable>
              ) : (
                <View style={styles.authForm}>
                  <View style={styles.roleSwitchRow}>
                    {(['signin', 'signup'] as const).map((m) => (
                      <Pressable
                        key={m}
                        onPress={() => setAuthMode(m)}
                        style={[
                          styles.roleSwitchPill,
                          authMode === m && styles.roleSwitchPillActive,
                        ]}>
                        <Text
                          style={[
                            styles.roleSwitchText,
                            authMode === m && styles.roleSwitchTextActive,
                          ]}>
                          {m === 'signin' ? 'Sign In' : 'Create Account'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  {authMode === 'signup' ? (
                    <TextInput
                      value={displayName}
                      onChangeText={setDisplayName}
                      placeholder="Display Name"
                      placeholderTextColor={AniFlixColors.textMuted}
                      style={styles.authInput}
                    />
                  ) : null}
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Email address"
                    placeholderTextColor={AniFlixColors.textMuted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={styles.authInput}
                  />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Password"
                    placeholderTextColor={AniFlixColors.textMuted}
                    secureTextEntry
                    style={styles.authInput}
                  />
                  {authMessage ? <Text style={styles.authFeedback}>{authMessage}</Text> : null}
                  <Pressable
                    disabled={authBusy}
                    onPress={handleSupabaseAuth}
                    style={styles.authPrimaryBtn}>
                    <Text style={styles.authPrimaryText}>
                      {authBusy
                        ? 'Authenticating...'
                        : authMode === 'signin'
                          ? 'Sign In'
                          : 'Create Account'}
                    </Text>
                  </Pressable>
                </View>
              )
            ) : (
              <Text style={styles.backendHint}>
                Guest browsing remains active. Add EXPO_PUBLIC_SUPABASE_URL and
                EXPO_PUBLIC_SUPABASE_ANON_KEY to .env.local to enable cloud sync &amp; Vault proxy.
              </Text>
            )}
          </View>

          <View style={styles.menuGroup}>
            <Pressable
              onPress={() => router.push('/providers')}
              style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
              <View style={styles.menuIconWrap}>
                <SymbolView
                  name={{ ios: 'server.rack', android: 'dns', web: 'dns' }}
                  size={20}
                  tintColor={AniFlixColors.accent}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>Streaming Providers</Text>
                <Text style={styles.menuDesc}>
                  {enabledProviders} of {providers.length} private provider nodes enabled
                </Text>
              </View>
              <SymbolView
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={18}
                tintColor={AniFlixColors.textMuted}
              />
            </Pressable>

            <Pressable
              onPress={() => router.push('/settings')}
              style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
              <View style={styles.menuIconWrap}>
                <SymbolView
                  name={{ ios: 'gearshape.fill', android: 'display_settings', web: 'display_settings' }}
                  size={20}
                  tintColor={AniFlixColors.text}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>App Settings</Text>
                <Text style={styles.menuDesc}>
                  Quality, audio tracks, auto-skip intro, and notification preferences
                </Text>
              </View>
              <SymbolView
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={18}
                tintColor={AniFlixColors.textMuted}
              />
            </Pressable>

            <Pressable
              onPress={() => router.push('/my-list')}
              style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
              <View style={styles.menuIconWrap}>
                <SymbolView
                  name={{ ios: 'bookmark.fill', android: 'bookmark', web: 'bookmark' }}
                  size={20}
                  tintColor={AniFlixColors.textSecondary}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>My Watchlist</Text>
                <Text style={styles.menuDesc}>Manage bookmarked series and anime movies</Text>
              </View>
              <SymbolView
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={18}
                tintColor={AniFlixColors.textMuted}
              />
            </Pressable>

            <Pressable
              onPress={() => router.push('/legal')}
              style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
              <View style={styles.menuIconWrap}>
                <SymbolView
                  name={{ ios: 'lock.shield.fill', android: 'gavel', web: 'gavel' }}
                  size={20}
                  tintColor={AniFlixColors.accent}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>Legal &amp; Privacy Center</Text>
                <Text style={styles.menuDesc}>
                  Privacy Policy, Terms, Copyright, Safety &amp; Grievance Contact
                </Text>
              </View>
              <SymbolView
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={18}
                tintColor={AniFlixColors.textMuted}
              />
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
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  profileCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  avatarBox: {
    width: 64,
    height: 64,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 2,
    borderColor: AniFlixColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    color: AniFlixColors.text,
    fontSize: 26,
    fontWeight: '900',
  },
  profileMeta: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  profileName: {
    color: AniFlixColors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  tierBadge: {
    backgroundColor: AniFlixColors.accentMuted,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.sm,
  },
  tierText: {
    color: AniFlixColors.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  profileHandle: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  profilePrefs: {
    color: AniFlixColors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  roleSwitchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  roleSwitchPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  roleSwitchPillActive: {
    backgroundColor: AniFlixColors.accent,
    borderColor: AniFlixColors.accent,
  },
  roleSwitchText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  roleSwitchTextActive: {
    color: '#0F0F0F',
    fontWeight: '800',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: 14,
    alignItems: 'center',
    gap: 3,
  },
  statValue: {
    color: AniFlixColors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  menuGroup: {
    gap: 10,
  },
  menuRow: {
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  menuIconWrap: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextWrap: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    color: AniFlixColors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  menuDesc: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  pressed: {
    opacity: 0.8,
  },
  backendCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    gap: 10,
  },
  backendHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  backendTitle: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  modePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    borderWidth: 1,
  },
  modePillLive: {
    backgroundColor: 'rgba(34, 197, 94, 0.16)',
    borderColor: 'rgba(34, 197, 94, 0.4)',
  },
  modePillMock: {
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  modePillText: {
    color: AniFlixColors.text,
    fontSize: 10,
    fontWeight: '800',
  },
  backendDesc: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  backendHint: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  authForm: {
    gap: 8,
  },
  authInput: {
    backgroundColor: AniFlixColors.bg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: AniFlixColors.text,
    fontSize: 13,
  },
  authFeedback: {
    color: AniFlixColors.accent,
    fontSize: 12,
  },
  authPrimaryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  authPrimaryText: {
    color: '#0F0F0F',
    fontSize: 12,
    fontWeight: '800',
  },
  authSecondaryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  authSecondaryText: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '700',
  },
});
