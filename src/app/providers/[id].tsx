import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassHeader } from '@/components/GlassHeader';
import { ProviderBuilderForm } from '@/components/ProviderBuilderForm';
import { ProviderCategoryBadge, ProviderStatusBadge } from '@/components/ProviderBadges';
import { StateFeedback } from '@/components/StateFeedback';
import { AniFlixColors, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useAniFlix } from '@/context/AniFlixContext';
import { PROVIDER_CATEGORY_LABELS } from '@/data/builtInPresets';
import { ProviderSettingsService } from '@/services/engine/ProviderSettingsService';
import type { SaveProviderInput } from '@/services/providerRegistry';
import type { MockFixtureScenario, ProviderEndpoints } from '@/types/providerEngine';

const SCENARIOS: { key: MockFixtureScenario; label: string }[] = [
  { key: 'auto', label: 'Auto' },
  { key: 'valid', label: 'Valid' },
  { key: 'auth_failed', label: 'Auth Failed' },
  { key: 'invalid_response', label: 'Invalid JSON' },
  { key: 'rate_limited', label: 'Rate Limited' },
  { key: 'unavailable', label: 'Unavailable' },
];

export default function ProviderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const {
    currentUser,
    providers,
    toggleProvider,
    updateProvider,
    removeProvider,
    updateProviderOfficialChannels,
    testingProviderId,
    lastProviderTest,
    testProviderConnection,
  } = useAniFlix();

  const provider = providers.find((p) => p.id === id);

  const [scenario, setScenario] = useState<MockFixtureScenario>('auto');
  const [editing, setEditing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [channelInput, setChannelInput] = useState('');
  const [exportedSnippet, setExportedSnippet] = useState<string | null>(null);

  if (!provider) {
    return (
      <View style={styles.screen}>
        <GlassHeader showBack title="Provider Details" subtitle="Not Found" />
        <View style={styles.centerState}>
          <StateFeedback
            variant="error"
            title="Provider Unavailable"
            message={`No provider record "${id ?? ''}" exists in ${currentUser.displayName}'s isolated registry.`}
            actionLabel="Back to Providers"
            onAction={() => router.replace('/providers')}
          />
        </View>
      </View>
    );
  }

  const categoryMeta = PROVIDER_CATEGORY_LABELS[provider.category];
  const isTesting = testingProviderId === provider.id;
  const activeResult =
    lastProviderTest && lastProviderTest.providerId === provider.id
      ? lastProviderTest.result
      : null;

  const handleSaveEdit = (input: SaveProviderInput, runTestAfterSave: boolean) => {
    setFormError(null);
    const res = updateProvider(provider.id, input);
    if (!res.ok) {
      setFormError(res.error ?? 'Could not update provider.');
      return;
    }
    setEditing(false);
    if (runTestAfterSave) {
      void testProviderConnection(provider.id, scenario);
    }
  };

  const handleAddChannel = () => {
    const trimmed = channelInput.trim();
    if (!trimmed) return;
    const next = Array.from(new Set([...(provider.officialChannels ?? []), trimmed]));
    updateProviderOfficialChannels(provider.id, next);
    setChannelInput('');
  };

  const handleRemoveChannel = (target: string) => {
    const next = (provider.officialChannels ?? []).filter((ch) => ch !== target);
    updateProviderOfficialChannels(provider.id, next);
  };

  const handleDelete = () => {
    const res = removeProvider(provider.id);
    if (res.ok) {
      router.replace('/providers');
    }
  };

  const endpointKeys = Object.keys(provider.endpoints) as (keyof ProviderEndpoints)[];

  return (
    <View style={styles.screen}>
      <GlassHeader
        showBack
        title={provider.name}
        subtitle={`${provider.protocolType} · Priority #${provider.priority}`}
        rightSlot={
          <Pressable
            onPress={() => setEditing((v) => !v)}
            style={styles.headerEditBtn}>
            <Text style={styles.headerEditText}>{editing ? 'Close Editor' : 'Edit Config'}</Text>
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
          {/* Summary Card */}
          <View style={styles.card}>
            <View style={styles.topRow}>
              <View style={styles.badgesRow}>
                <ProviderStatusBadge status={provider.health.status} />
                <ProviderCategoryBadge category={provider.category} />
                {provider.isInformationalOnly ? (
                  <View style={styles.warnBadge}>
                    <Text style={styles.warnBadgeText}>Informational Reference Only</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>
                  {provider.isInformationalOnly
                    ? 'Execution Disabled'
                    : provider.enabled
                      ? 'Enabled'
                      : 'Disabled'}
                </Text>
                <Switch
                  disabled={provider.isInformationalOnly}
                  value={provider.enabled}
                  onValueChange={() => toggleProvider(provider.id)}
                  trackColor={{
                    false: AniFlixColors.surfaceHighlight,
                    true: AniFlixColors.accent,
                  }}
                  thumbColor={AniFlixColors.text}
                />
              </View>
            </View>

            <Text style={styles.urlText}>
              Base URL: {provider.baseUrl || '(Not configured — set HTTPS URL in Edit Config)'}
            </Text>
            <Text style={styles.rightsText}>
              Rights Boundary:{' '}
              {categoryMeta.grantsStreaming
                ? 'Authorized/Official playback category — permitted in Video Player source selector.'
                : 'Metadata/Subtitles/Schedule only — does NOT grant video streaming rights.'}
            </Text>
            {provider.documentationUrl ? (
              <Text style={styles.docText}>Docs: {provider.documentationUrl}</Text>
            ) : null}
            {provider.complianceNote ? (
              <Text style={styles.complianceText}>{provider.complianceNote}</Text>
            ) : null}
          </View>

          {editing ? (
            <ProviderBuilderForm
              isGuest={currentUser.role === 'guest'}
              editingProvider={provider}
              initialPreset={null}
              onCancel={() => {
                setEditing(false);
                setFormError(null);
              }}
              onSubmit={handleSaveEdit}
              formError={formError}
            />
          ) : null}

          {/* Official Video Channel Manager (YouTube Official / Official Video Provider) */}
          {provider.category === 'official_video_provider' ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>MANUALLY CONFIGURED OFFICIAL CHANNELS</Text>
              <Text style={styles.mutedText}>
                Add verified official anime distributor channel handles or IDs. Scraping and
                restriction bypasses are disabled.
              </Text>
              <View style={styles.channelAddRow}>
                <TextInput
                  value={channelInput}
                  onChangeText={setChannelInput}
                  placeholder="e.g. Muse Asia or UC_channel_id"
                  placeholderTextColor={AniFlixColors.textMuted}
                  style={[styles.input, { flex: 1 }]}
                />
                <Pressable onPress={handleAddChannel} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Add Channel</Text>
                </Pressable>
              </View>
              <View style={styles.channelChips}>
                {(provider.officialChannels ?? []).length === 0 ? (
                  <Text style={styles.mutedText}>No official channels added yet.</Text>
                ) : (
                  (provider.officialChannels ?? []).map((ch) => (
                    <Pressable
                      key={ch}
                      onPress={() => handleRemoveChannel(ch)}
                      style={styles.channelChip}>
                      <Text style={styles.channelChipText}>{ch} ×</Text>
                    </Pressable>
                  ))
                )}
              </View>
            </View>
          ) : null}

          {/* Health & Connection Tester */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>CONNECTION HEALTH & DIAGNOSTICS</Text>
            <Text style={styles.statusDetail}>{provider.health.lastStatusMessage}</Text>
            <View style={styles.telemetryGrid}>
              <View style={styles.telemetryItem}>
                <Text style={styles.telemetryLabel}>LATENCY</Text>
                <Text style={styles.telemetryVal}>
                  {provider.health.lastLatencyMs !== null
                    ? `${provider.health.lastLatencyMs}ms`
                    : '—'}
                </Text>
              </View>
              <View style={styles.telemetryItem}>
                <Text style={styles.telemetryLabel}>TIMEOUT</Text>
                <Text style={styles.telemetryVal}>{provider.timeoutMs}ms</Text>
              </View>
              <View style={styles.telemetryItem}>
                <Text style={styles.telemetryLabel}>RETRY POLICY</Text>
                <Text style={styles.telemetryVal}>
                  {provider.retryPolicy.maxRetries}x ({provider.retryPolicy.backoffMs}ms)
                </Text>
              </View>
              <View style={styles.telemetryItem}>
                <Text style={styles.telemetryLabel}>VALIDATED ITEMS</Text>
                <Text style={styles.telemetryVal}>{provider.health.validatedSampleCount}</Text>
              </View>
            </View>

            <View style={styles.scenarioRow}>
              {SCENARIOS.map((sc) => (
                <Pressable
                  key={sc.key}
                  onPress={() => setScenario(sc.key)}
                  style={[styles.scenarioChip, scenario === sc.key && styles.scenarioChipActive]}>
                  <Text
                    style={[
                      styles.scenarioChipText,
                      scenario === sc.key && styles.scenarioChipTextActive,
                    ]}>
                    {sc.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              disabled={isTesting}
              onPress={() => testProviderConnection(provider.id, scenario)}
              style={[styles.primaryBtn, isTesting && styles.disabledBtn]}>
              <Text style={styles.primaryBtnText}>
                {isTesting ? 'Running Fixture Test…' : 'Run Connection Test'}
              </Text>
            </Pressable>

            {activeResult ? (
              <View style={styles.resultBox}>
                <Text style={styles.resultTitle}>
                  Latest Check · HTTP {activeResult.httpStatus ?? 'N/A'} ·{' '}
                  {activeResult.contentType}
                </Text>
                <Text style={styles.mutedText}>{activeResult.message}</Text>
                {activeResult.sampleTitles.length > 0 ? (
                  <Text style={styles.okText}>
                    Samples: {activeResult.sampleTitles.join(' · ')}
                  </Text>
                ) : null}
                {activeResult.missingFields.length > 0 ? (
                  <Text style={styles.warnText}>
                    Missing mapped fields: {activeResult.missingFields.join(', ')}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>

          {/* Endpoints & JSON Mapping Readout */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>ENDPOINTS & JSON FIELD MAPPING</Text>
            {endpointKeys.map((epKey) => {
              const ep = provider.endpoints[epKey];
              return (
                <View key={epKey} style={styles.kvLine}>
                  <Text style={styles.kvKey}>
                    {epKey} [{ep.method}]
                  </Text>
                  <Text style={styles.kvVal}>{ep.path}</Text>
                </View>
              );
            })}
            <View style={styles.divider} />
            <Text style={styles.subTitle}>Schema Preset: {provider.responseSchema}</Text>
            <View style={styles.mappingList}>
              <Text style={styles.kvVal}>itemsPath → {provider.fieldMapping.itemsPath}</Text>
              <Text style={styles.kvVal}>idField → {provider.fieldMapping.idField}</Text>
              <Text style={styles.kvVal}>titleField → {provider.fieldMapping.titleField}</Text>
              <Text style={styles.kvVal}>posterField → {provider.fieldMapping.posterField}</Text>
              <Text style={styles.kvVal}>episodesPath → {provider.fieldMapping.episodesPath}</Text>
            </View>
          </View>

          {/* Portability & Delete */}
          <View style={styles.card}>
            <View style={styles.actionsRow}>
              <Pressable
                onPress={() =>
                  setExportedSnippet(
                    ProviderSettingsService.exportProvidersWithoutSecrets([provider])
                  )
                }
                style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>Export Config (No Secrets)</Text>
              </Pressable>
              <Pressable onPress={handleDelete} style={styles.dangerBtn}>
                <Text style={styles.dangerBtnText}>Delete Provider</Text>
              </Pressable>
            </View>
            {exportedSnippet ? (
              <Text style={styles.exportPreview}>{exportedSnippet}</Text>
            ) : null}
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
  headerEditBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.accentMuted,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
  },
  headerEditText: {
    color: AniFlixColors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    backgroundColor: AniFlixColors.bgElevated,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: Spacing.three,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  warnBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  warnBadgeText: {
    color: AniFlixColors.warning,
    fontSize: 10,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  switchLabel: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  urlText: {
    color: AniFlixColors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  rightsText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  docText: {
    color: AniFlixColors.info,
    fontSize: 12,
  },
  complianceText: {
    color: AniFlixColors.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  sectionTitle: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  subTitle: {
    color: AniFlixColors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  mutedText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  statusDetail: {
    color: AniFlixColors.text,
    fontSize: 13,
  },
  telemetryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  telemetryItem: {
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 110,
  },
  telemetryLabel: {
    color: AniFlixColors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  telemetryVal: {
    color: AniFlixColors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  scenarioRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  scenarioChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  scenarioChipActive: {
    backgroundColor: AniFlixColors.accentMuted,
    borderColor: AniFlixColors.accent,
  },
  scenarioChipText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  scenarioChipTextActive: {
    color: AniFlixColors.accent,
  },
  channelAddRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    backgroundColor: AniFlixColors.bg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: AniFlixColors.text,
    fontSize: 13,
  },
  channelChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  channelChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  channelChipText: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  primaryBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.accent,
  },
  primaryBtnText: {
    color: AniFlixColors.bg,
    fontSize: 12,
    fontWeight: '800',
  },
  resultBox: {
    backgroundColor: AniFlixColors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: 10,
    gap: 4,
  },
  resultTitle: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  okText: {
    color: AniFlixColors.success,
    fontSize: 12,
  },
  warnText: {
    color: AniFlixColors.warning,
    fontSize: 12,
  },
  kvLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: AniFlixColors.glassBorderSubtle,
  },
  kvKey: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  kvVal: {
    color: AniFlixColors.textMuted,
    fontSize: 12,
  },
  divider: {
    height: 1,
    backgroundColor: AniFlixColors.glassBorder,
    marginVertical: 4,
  },
  mappingList: {
    gap: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  secondaryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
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
  dangerBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  dangerBtnText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '700',
  },
  exportPreview: {
    backgroundColor: AniFlixColors.bg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    padding: 10,
    color: AniFlixColors.textSecondary,
    fontSize: 11,
  },
  disabledBtn: {
    opacity: 0.45,
  },
});
