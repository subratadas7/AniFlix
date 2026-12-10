import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassHeader } from '@/components/GlassHeader';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useAniFlix, type AniFlixSettings } from '@/context/AniFlixContext';
import { ProviderSettingsService } from '@/services/engine/ProviderSettingsService';
import { privacyService, type ProblemCategory } from '@/services/supabase/privacyService';

const QUALITIES: AniFlixSettings['preferredQuality'][] = ['Auto (4K)', '1080p', '720p'];
const AUDIOS: AniFlixSettings['preferredAudio'][] = ['Japanese', 'English'];
const PROBLEM_CATEGORIES: ProblemCategory[] = [
  'bug',
  'security',
  'privacy',
  'copyright',
  'abuse',
  'appeal',
];

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    settings,
    updateSetting,
    providers,
    myListIds,
    continueWatching,
    currentUser,
    supabaseAccessToken,
    resetLocalStorage,
  } = useAniFlix();
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [exportedJson, setExportedJson] = useState<string | null>(null);
  const [deletionFeedback, setDeletionFeedback] = useState<string | null>(null);
  const [deletionReason, setDeletionReason] = useState('');

  const [reportCategory, setReportCategory] = useState<ProblemCategory>('bug');
  const [reportSubject, setReportSubject] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  const activeProvidersCount = providers.filter((p) => p.enabled).length;

  return (
    <View style={styles.screen}>
      <GlassHeader
        showBack
        showQuickActions={false}
        title="Settings"
        subtitle="Playback, Audio & Local Preferences"
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: insets.bottom + Spacing.five },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <Pressable
            onPress={() => router.push('/providers')}
            style={({ pressed }) => [styles.providerShortcut, pressed && styles.pressed]}>
            <View style={styles.shortcutIcon}>
              <SymbolView
                name={{ ios: 'server.rack', android: 'dns', web: 'dns' }}
                size={20}
                tintColor={AniFlixColors.accent}
              />
            </View>
            <View style={styles.shortcutMeta}>
              <Text style={styles.shortcutTitle}>Streaming Providers</Text>
              <Text style={styles.shortcutDesc}>
                {activeProvidersCount} active private nodes · Quick &amp; Advanced setup
              </Text>
            </View>
            <SymbolView
              name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
              size={18}
              tintColor={AniFlixColors.textSecondary}
            />
          </Pressable>

          <View style={styles.card}>
            <Text style={styles.sectionLabel}>PLAYBACK &amp; STREAM QUALITY</Text>

            <View style={styles.optionBlock}>
              <Text style={styles.rowTitle}>Preferred Video Resolution</Text>
              <View style={styles.segmentRow}>
                {QUALITIES.map((q) => {
                  const active = settings.preferredQuality === q;
                  return (
                    <Pressable
                      key={q}
                      onPress={() => updateSetting('preferredQuality', q)}
                      style={[styles.segmentPill, active && styles.segmentPillActive]}>
                      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                        {q}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.optionBlock}>
              <Text style={styles.rowTitle}>Default Audio Track</Text>
              <View style={styles.segmentRow}>
                {AUDIOS.map((audio) => {
                  const active = settings.preferredAudio === audio;
                  return (
                    <Pressable
                      key={audio}
                      onPress={() => updateSetting('preferredAudio', audio)}
                      style={[styles.segmentPill, active && styles.segmentPillActive]}>
                      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                        {audio}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchMeta}>
                <Text style={styles.rowTitle}>Auto-Skip Opening Intro</Text>
                <Text style={styles.rowDesc}>Show fast-skip prompt during title sequences</Text>
              </View>
              <Switch
                value={settings.autoSkipIntro}
                onValueChange={(v) => updateSetting('autoSkipIntro', v)}
                trackColor={{ false: '#303030', true: AniFlixColors.accentMuted }}
                thumbColor={settings.autoSkipIntro ? AniFlixColors.accent : '#A3A3A3'}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchMeta}>
                <Text style={styles.rowTitle}>Auto-Play Next Episode</Text>
                <Text style={styles.rowDesc}>Queue the next episode automatically at credits</Text>
              </View>
              <Switch
                value={settings.autoPlayNext}
                onValueChange={(v) => updateSetting('autoPlayNext', v)}
                trackColor={{ false: '#303030', true: AniFlixColors.accentMuted }}
                thumbColor={settings.autoPlayNext ? AniFlixColors.accent : '#A3A3A3'}
              />
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionLabel}>NETWORK &amp; ALERTS</Text>

            <View style={styles.switchRow}>
              <View style={styles.switchMeta}>
                <Text style={styles.rowTitle}>Wi-Fi Only Offline Cache</Text>
                <Text style={styles.rowDesc}>Prevent cellular data usage for queued episodes</Text>
              </View>
              <Switch
                value={settings.wifiOnlyDownloads}
                onValueChange={(v) => updateSetting('wifiOnlyDownloads', v)}
                trackColor={{ false: '#303030', true: AniFlixColors.accentMuted }}
                thumbColor={settings.wifiOnlyDownloads ? AniFlixColors.accent : '#A3A3A3'}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchMeta}>
                <Text style={styles.rowTitle}>Simulcast Episode Alerts</Text>
                <Text style={styles.rowDesc}>Notify when bookmarked airing shows drop</Text>
              </View>
              <Switch
                value={settings.episodeAlerts}
                onValueChange={(v) => updateSetting('episodeAlerts', v)}
                trackColor={{ false: '#303030', true: AniFlixColors.accentMuted }}
                thumbColor={settings.episodeAlerts ? AniFlixColors.accent : '#A3A3A3'}
              />
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionLabel}>LAYOUT SLOTS</Text>
            <View style={styles.switchRow}>
              <View style={styles.switchMeta}>
                <Text style={styles.rowTitle}>Preview AdBannerSlot Placeholder</Text>
                <Text style={styles.rowDesc}>
                  Disabled by default. Never appears inside the video player.
                </Text>
              </View>
              <Switch
                value={settings.adBannerEnabled}
                onValueChange={(v) => updateSetting('adBannerEnabled', v)}
                trackColor={{ false: '#303030', true: AniFlixColors.accentMuted }}
                thumbColor={settings.adBannerEnabled ? AniFlixColors.accent : '#A3A3A3'}
              />
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionLabel}>PRIVACY &amp; SECURITY</Text>

            <View style={styles.switchRow}>
              <View style={styles.switchMeta}>
                <Text style={styles.rowTitle}>Preference &amp; Cookie Storage</Text>
                <Text style={styles.rowDesc}>
                  Essential storage stays active for session safety. Toggle optional preference
                  persistence.
                </Text>
              </View>
              <Switch
                value={settings.consentPreferencesStorage}
                onValueChange={(v) => updateSetting('consentPreferencesStorage', v)}
                trackColor={{ false: '#303030', true: AniFlixColors.accentMuted }}
                thumbColor={settings.consentPreferencesStorage ? AniFlixColors.accent : '#A3A3A3'}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchMeta}>
                <Text style={styles.rowTitle}>Optional Analytics Consent</Text>
                <Text style={styles.rowDesc}>
                  Disabled by default. No third-party ad tracking enabled.
                </Text>
              </View>
              <Switch
                value={settings.consentOptionalAnalytics}
                onValueChange={(v) => updateSetting('consentOptionalAnalytics', v)}
                trackColor={{ false: '#303030', true: AniFlixColors.accentMuted }}
                thumbColor={settings.consentOptionalAnalytics ? AniFlixColors.accent : '#A3A3A3'}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchMeta}>
                <Text style={styles.rowTitle}>Data Export Request</Text>
                <Text style={styles.rowDesc}>
                  Generates a secret-free JSON export of your watchlist, history &amp; configs.
                </Text>
              </View>
              <Pressable
                onPress={async () => {
                  const res = await privacyService.exportMyAccountData(supabaseAccessToken, {
                    exportedAt: new Date().toISOString(),
                    user: currentUser,
                    myListIds,
                    continueWatching,
                    settings,
                    providersNonSecret: JSON.parse(
                      ProviderSettingsService.exportProvidersWithoutSecrets(providers)
                    ),
                  });
                  setExportedJson(res.json);
                }}
                style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}>
                <Text style={styles.resetBtnText}>Export JSON</Text>
              </Pressable>
            </View>
            {exportedJson ? (
              <Text numberOfLines={8} style={styles.exportCode}>
                {exportedJson}
              </Text>
            ) : null}

            <View style={styles.optionBlock}>
              <Text style={styles.rowTitle}>Delete Account / Erase Data</Text>
              <Text style={styles.rowDesc}>
                Submits an account deletion request when signed into Supabase, or clears local data
                in guest/mock mode.
              </Text>
              <TextInput
                value={deletionReason}
                onChangeText={setDeletionReason}
                placeholder="Optional reason for deletion request"
                placeholderTextColor={AniFlixColors.textMuted}
                style={styles.textField}
              />
              <Pressable
                onPress={async () => {
                  const res = await privacyService.submitAccountDeletionRequest(
                    currentUser.id,
                    supabaseAccessToken,
                    deletionReason
                  );
                  await resetLocalStorage();
                  setDeletionFeedback(res.message);
                }}
                style={({ pressed }) => [styles.dangerBtn, pressed && styles.pressed]}>
                <Text style={styles.dangerBtnText}>Request Account Deletion &amp; Clear Device</Text>
              </Pressable>
              {deletionFeedback ? <Text style={styles.resetSuccess}>{deletionFeedback}</Text> : null}
            </View>

            <View style={styles.optionBlock}>
              <Text style={styles.rowTitle}>Report a Problem or Security Issue</Text>
              <View style={styles.segmentRow}>
                {PROBLEM_CATEGORIES.map((cat) => (
                  <Pressable
                    key={cat}
                    onPress={() => setReportCategory(cat)}
                    style={[
                      styles.segmentPill,
                      reportCategory === cat && styles.segmentPillActive,
                    ]}>
                    <Text
                      style={[
                        styles.segmentText,
                        reportCategory === cat && styles.segmentTextActive,
                      ]}>
                      {cat.toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                value={reportSubject}
                onChangeText={setReportSubject}
                placeholder="Subject (plain text, max 160 chars)"
                placeholderTextColor={AniFlixColors.textMuted}
                style={styles.textField}
              />
              <TextInput
                value={reportDetails}
                onChangeText={setReportDetails}
                placeholder="Describe the issue..."
                placeholderTextColor={AniFlixColors.textMuted}
                multiline
                numberOfLines={3}
                style={[styles.textField, { minHeight: 72, textAlignVertical: 'top' }]}
              />
              <Pressable
                onPress={async () => {
                  const res = await privacyService.submitProblemReport({
                    userId: currentUser.id,
                    accessToken: supabaseAccessToken,
                    category: reportCategory,
                    subject: reportSubject,
                    details: reportDetails,
                  });
                  setReportFeedback(res.message);
                  if (res.ok) {
                    setReportSubject('');
                    setReportDetails('');
                  }
                }}
                style={({ pressed }) => [styles.resetBtn, { alignSelf: 'flex-start' }, pressed && styles.pressed]}>
                <Text style={styles.resetBtnText}>Submit Report</Text>
              </Pressable>
              {reportFeedback ? <Text style={styles.resetSuccess}>{reportFeedback}</Text> : null}
            </View>

            <Text style={styles.rowDesc}>
              Security Disclosure Contact: [PLACEHOLDER: Security Vulnerability Disclosure Contact
              (e.g., security@...)]
            </Text>
          </View>

          <Pressable
            onPress={() => router.push('/legal')}
            style={({ pressed }) => [styles.providerShortcut, pressed && styles.pressed]}>
            <View style={styles.shortcutIcon}>
              <SymbolView
                name={{ ios: 'doc.text.fill', android: 'gavel', web: 'gavel' }}
                size={20}
                tintColor={AniFlixColors.accent}
              />
            </View>
            <View style={styles.shortcutMeta}>
              <Text style={styles.shortcutTitle}>Legal &amp; Policies Center</Text>
              <Text style={styles.shortcutDesc}>
                Privacy, Terms, Cookies, Copyright, Age &amp; Grievance drafts (10 documents)
              </Text>
            </View>
            <SymbolView
              name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
              size={18}
              tintColor={AniFlixColors.textMuted}
            />
          </Pressable>

          <View style={styles.card}>
            <Text style={styles.sectionLabel}>LOCAL STORAGE &amp; DEMO DATA</Text>
            <View style={styles.switchRow}>
              <View style={styles.switchMeta}>
                <Text style={styles.rowTitle}>Reset Persisted Local Data</Text>
                <Text style={styles.rowDesc}>
                  Restores default My List, Continue Watching, Providers, and Settings in AsyncStorage.
                </Text>
              </View>
              <Pressable
                onPress={async () => {
                  await resetLocalStorage();
                  setResetMessage('Local mock state restored to defaults.');
                }}
                style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}>
                <Text style={styles.resetBtnText}>Reset</Text>
              </Pressable>
            </View>
            {resetMessage && <Text style={styles.resetSuccess}>{resetMessage}</Text>}
          </View>

          <Text style={styles.footerNote}>
            ANIFLIX · Expo SDK 58 · Exclusively Anime Streaming Platform
          </Text>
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
    paddingTop: Spacing.two,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  providerShortcut: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  shortcutIcon: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutMeta: {
    flex: 1,
    gap: 2,
  },
  shortcutTitle: {
    color: AniFlixColors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  shortcutDesc: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  card: {
    backgroundColor: AniFlixColors.bgElevated,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    gap: 16,
  },
  sectionLabel: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  optionBlock: {
    gap: 8,
  },
  segmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  segmentPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  segmentPillActive: {
    backgroundColor: AniFlixColors.accent,
    borderColor: AniFlixColors.accent,
  },
  segmentText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#0F0F0F',
    fontWeight: '800',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: AniFlixColors.glassBorderSubtle,
    paddingTop: 12,
  },
  switchMeta: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: AniFlixColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  rowDesc: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  resetBtn: {
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.sm,
  },
  resetBtnText: {
    color: AniFlixColors.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  resetSuccess: {
    color: AniFlixColors.success,
    fontSize: 12,
    fontWeight: '600',
  },
  footerNote: {
    color: AniFlixColors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 6,
  },
  pressed: {
    opacity: 0.8,
  },
  textField: {
    backgroundColor: AniFlixColors.bg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: AniFlixColors.text,
    fontSize: 13,
  },
  exportCode: {
    backgroundColor: AniFlixColors.bg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    padding: 10,
    color: AniFlixColors.textSecondary,
    fontSize: 11,
  },
  dangerBtn: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.sm,
  },
  dangerBtnText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '800',
  },
});
