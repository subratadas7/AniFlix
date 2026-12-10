import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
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
import { BUILT_IN_PROVIDER_PRESETS, PROVIDER_CATEGORY_LABELS } from '@/data/builtInPresets';
import type { SaveProviderInput } from '@/services/providerRegistry';
import type { UserRole } from '@/types/community';
import type {
  BuiltInProviderPreset,
  MockFixtureScenario,
  ProviderRecord,
} from '@/types/providerEngine';

const SCENARIOS: { key: MockFixtureScenario; label: string }[] = [
  { key: 'auto', label: 'Auto' },
  { key: 'valid', label: 'Valid' },
  { key: 'auth_failed', label: 'Auth Failed' },
  { key: 'invalid_response', label: 'Invalid JSON' },
  { key: 'rate_limited', label: 'Rate Limited' },
  { key: 'unavailable', label: 'Unavailable' },
];

export default function ProvidersDashboardScreen() {
  const insets = useSafeAreaInsets();
  const {
    storageLoading,
    storageError,
    retryStorageLoad,
    currentUser,
    switchUserRole,
    providers,
    toggleProvider,
    addProvider,
    installPresetProvider,
    updateProvider,
    removeProvider,
    moveProviderPriority,
    exportProvidersJson,
    importProvidersJson,
    testingProviderId,
    lastProviderTest,
    testProviderConnection,
  } = useAniFlix();

  const [builderVisible, setBuilderVisible] = useState(false);
  const [editingProvider, setEditingProvider] = useState<ProviderRecord | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<BuiltInProviderPreset | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [scenario, setScenario] = useState<MockFixtureScenario>('auto');

  const [showPortability, setShowPortability] = useState(false);
  const [portabilityJson, setPortabilityJson] = useState('');

  const isGuest = currentUser.role === 'guest';
  const connectedCount = providers.filter((p) => p.health.status === 'connected').length;
  const playbackCapableCount = providers.filter(
    (p) => PROVIDER_CATEGORY_LABELS[p.category].grantsStreaming && !p.isInformationalOnly
  ).length;

  const openCreateForm = () => {
    setEditingProvider(null);
    setSelectedPreset(null);
    setFormError(null);
    setBuilderVisible(true);
  };

  const openEditForm = (provider: ProviderRecord) => {
    setEditingProvider(provider);
    setSelectedPreset(null);
    setFormError(null);
    setBuilderVisible(true);
  };

  const openPresetForm = (preset: BuiltInProviderPreset) => {
    setEditingProvider(null);
    setSelectedPreset(preset);
    setFormError(null);
    setBuilderVisible(true);
  };

  const handleInstallPresetQuick = (preset: BuiltInProviderPreset) => {
    setActionNotice(null);
    const res = installPresetProvider(preset);
    if (!res.ok) {
      setActionNotice(res.error ?? 'Could not install preset.');
      return;
    }
    setActionNotice(
      `Added ${preset.name} as Not Configured. Open Details or Edit to supply your verified HTTPS URL.`
    );
  };

  const handleBuilderSubmit = (input: SaveProviderInput, runTestAfterSave: boolean) => {
    setFormError(null);
    setActionNotice(null);

    const res = editingProvider
      ? updateProvider(editingProvider.id, input)
      : addProvider(input);

    if (!res.ok || !res.data) {
      setFormError(res.error ?? 'Could not save provider configuration.');
      return;
    }

    const saved = res.data;
    setBuilderVisible(false);
    setEditingProvider(null);
    setSelectedPreset(null);
    setActionNotice(`Saved "${saved.name}" (${PROVIDER_CATEGORY_LABELS[saved.category].label}).`);

    if (runTestAfterSave) {
      void testProviderConnection(saved.id, scenario);
    }
  };

  const handleExport = () => {
    setPortabilityJson(exportProvidersJson());
    setActionNotice('Exported non-secret provider configuration JSON (API keys excluded).');
  };

  const handleImport = () => {
    const res = importProvidersJson(portabilityJson);
    if (!res.ok) {
      setActionNotice(res.error ?? 'Import failed.');
      return;
    }
    setActionNotice(
      `Imported ${res.data?.length ?? 0} provider(s) cleanly without secrets.`
    );
  };

  if (storageLoading) {
    return (
      <View style={styles.screen}>
        <GlassHeader
          showBack
          title="API & Providers"
          subtitle="Central Engine & Built-in Presets"
        />
        <View style={styles.centerState}>
          <StateFeedback
            variant="loading"
            title="Loading Provider Engine"
            message="Restoring isolated non-secret provider metadata..."
          />
        </View>
      </View>
    );
  }

  if (storageError) {
    return (
      <View style={styles.screen}>
        <GlassHeader showBack title="API & Providers" subtitle="Storage Error" />
        <View style={styles.centerState}>
          <StateFeedback
            variant="error"
            title="Failed to Load Providers"
            message={storageError}
            actionLabel="Retry"
            onAction={retryStorageLoad}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <GlassHeader
        showBack
        title="API & Providers"
        subtitle="Modular Engine · Built-in Presets · SSRF Guard"
        rightSlot={
          <Pressable
            onPress={openCreateForm}
            style={({ pressed }) => [styles.headerAddBtn, pressed && styles.pressed]}>
            <SymbolView
              name={{ ios: 'plus', android: 'add', web: 'add' }}
              tintColor={AniFlixColors.bg}
              size={14}
            />
            <Text style={styles.headerAddBtnText}>Add API</Text>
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
          {/* Dashboard Overview & User Isolation */}
          <View style={styles.dashboardCard}>
            <View style={styles.dashboardTop}>
              <View style={styles.dashboardTitleWrap}>
                <Text style={styles.sectionTitle}>CENTRAL API ENGINE DASHBOARD</Text>
                <Text style={styles.dashboardLead}>
                  REST & GraphQL adapters with declarative JSON mapping, volatile credential
                  isolation, and strict metadata vs. streaming rights separation.
                </Text>
              </View>
              <View style={styles.statGrid}>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{providers.length}</Text>
                  <Text style={styles.statLabel}>Providers</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statValue, { color: AniFlixColors.success }]}>
                    {connectedCount}
                  </Text>
                  <Text style={styles.statLabel}>Connected</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statValue, { color: AniFlixColors.accent }]}>
                    {playbackCapableCount}
                  </Text>
                  <Text style={styles.statLabel}>Playback</Text>
                </View>
              </View>
            </View>

            <View style={styles.isolationBar}>
              <Text style={styles.isolationInfo}>
                Owner Scope: <Text style={styles.boldWhite}>{currentUser.displayName}</Text> ·{' '}
                {isGuest
                  ? 'Guest (Public non-secret providers locally)'
                  : 'Private isolated registry + volatile session vault'}
              </Text>
              <View style={styles.roleChips}>
                {(['guest', 'member', 'admin'] as UserRole[]).map((role) => (
                  <Pressable
                    key={role}
                    onPress={() => switchUserRole(role)}
                    style={[styles.roleChip, currentUser.role === role && styles.roleChipActive]}>
                    <Text
                      style={[
                        styles.roleChipText,
                        currentUser.role === role && styles.roleChipTextActive,
                      ]}>
                      {role.toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.toolbarRow}>
              <Pressable
                onPress={() => setShowPortability((v) => !v)}
                style={styles.toolbarBtn}>
                <Text style={styles.toolbarBtnText}>
                  {showPortability ? 'Hide Import / Export' : 'Import / Export (Secret-Free)'}
                </Text>
              </Pressable>
              <Pressable onPress={openCreateForm} style={styles.toolbarPrimaryBtn}>
                <Text style={styles.toolbarPrimaryText}>+ Quick / Advanced Builder</Text>
              </Pressable>
            </View>

            <Text style={styles.securityStrip}>
              Security: HTTPS-only · Private/localhost/cloud-metadata IPs blocked · 64 KB req / 1
              MB res limits · Redirects blocked · Zero code execution · No plaintext secrets stored
            </Text>
          </View>

          {showPortability ? (
            <View style={styles.portabilityCard}>
              <Text style={styles.sectionTitle}>SECRET-FREE CONFIGURATION PORTABILITY</Text>
              <Text style={styles.hintText}>
                Exports never include API keys or tokens. Imported configs validate against SSRF and
                schema safety checks before loading.
              </Text>
              <TextInput
                value={portabilityJson}
                onChangeText={setPortabilityJson}
                multiline
                numberOfLines={5}
                placeholder='Click "Generate Export JSON" or paste an aniflix-provider-export-v1 JSON bundle...'
                placeholderTextColor={AniFlixColors.textMuted}
                style={styles.portabilityInput}
              />
              <View style={styles.portabilityActions}>
                <Pressable onPress={handleExport} style={styles.toolbarBtn}>
                  <Text style={styles.toolbarBtnText}>Generate Export JSON</Text>
                </Pressable>
                <Pressable onPress={handleImport} style={styles.toolbarPrimaryBtn}>
                  <Text style={styles.toolbarPrimaryText}>Validate & Import Bundle</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {actionNotice ? (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeText}>{actionNotice}</Text>
            </View>
          ) : null}

          {builderVisible ? (
            <ProviderBuilderForm
              isGuest={isGuest}
              editingProvider={editingProvider}
              initialPreset={selectedPreset}
              onCancel={() => {
                setBuilderVisible(false);
                setEditingProvider(null);
                setSelectedPreset(null);
                setFormError(null);
              }}
              onSubmit={handleBuilderSubmit}
              formError={formError}
            />
          ) : null}

          {/* Latest Connection Test Results */}
          {lastProviderTest ? (
            <View style={styles.testResultCard}>
              <View style={styles.testResultHeader}>
                <Text style={styles.testResultTitle}>
                  Connection Test · {lastProviderTest.providerName}
                </Text>
                <ProviderStatusBadge status={lastProviderTest.result.status} />
              </View>
              <Text style={styles.testResultMessage}>{lastProviderTest.result.message}</Text>
              <View style={styles.testMetaRow}>
                <Text style={styles.testMetaText}>
                  Latency: {lastProviderTest.result.latencyMs}ms
                </Text>
                <Text style={styles.testMetaText}>
                  HTTP: {lastProviderTest.result.httpStatus ?? 'N/A'}
                </Text>
                <Text style={styles.testMetaText}>
                  Content-Type: {lastProviderTest.result.contentType}
                </Text>
                <Text style={styles.testMetaText}>
                  Mapped Items: {lastProviderTest.result.validatedSampleCount}
                </Text>
              </View>
              {lastProviderTest.result.sampleTitles.length > 0 ? (
                <Text style={styles.sampleTitlesText}>
                  Validated Titles: {lastProviderTest.result.sampleTitles.join(' · ')}
                </Text>
              ) : null}
              {lastProviderTest.result.missingFields.length > 0 ? (
                <Text style={styles.missingFieldsText}>
                  Missing Fields: {lastProviderTest.result.missingFields.join(', ')}
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Built-in Provider Presets Gallery */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>BUILT-IN PROVIDER GALLERY</Text>
              <Text style={styles.sectionSub}>
                Documented presets start Not Configured — never faking live connections
              </Text>
            </View>
            <View style={styles.presetGrid}>
              {BUILT_IN_PROVIDER_PRESETS.map((preset) => {
                const installed = providers.find((p) => p.presetId === preset.id);
                return (
                  <View key={preset.id} style={styles.presetCard}>
                    <View style={styles.presetTop}>
                      <View style={styles.presetTitleRow}>
                        <View style={styles.shortCodeBadge}>
                          <Text style={styles.shortCodeText}>{preset.shortCode}</Text>
                        </View>
                        <View style={styles.presetTitleCol}>
                          <Text style={styles.presetName}>{preset.name}</Text>
                          <Text style={styles.presetProtocol}>
                            {preset.protocolType} · {preset.documentationUrl}
                          </Text>
                        </View>
                      </View>
                      <ProviderStatusBadge
                        status={installed ? installed.health.status : 'not_configured'}
                      />
                    </View>

                    <View style={styles.presetBadges}>
                      <ProviderCategoryBadge category={preset.category} />
                      {preset.isInformationalOnly ? (
                        <View style={styles.infoOnlyTag}>
                          <Text style={styles.infoOnlyText}>METADATA REF ONLY</Text>
                        </View>
                      ) : null}
                    </View>

                    <Text style={styles.presetSummary}>{preset.summary}</Text>
                    <Text style={styles.presetCompliance}>{preset.complianceNote}</Text>

                    <View style={styles.presetActions}>
                      {installed ? (
                        <Pressable
                          onPress={() => router.push(`/providers/${installed.id}`)}
                          style={styles.presetBtnPrimary}>
                          <Text style={styles.presetBtnPrimaryText}>Open Details →</Text>
                        </Pressable>
                      ) : (
                        <>
                          <Pressable
                            onPress={() => handleInstallPresetQuick(preset)}
                            style={styles.presetBtnSecondary}>
                            <Text style={styles.presetBtnSecondaryText}>Add as Not Configured</Text>
                          </Pressable>
                          {!preset.isInformationalOnly ? (
                            <Pressable
                              onPress={() => openPresetForm(preset)}
                              style={styles.presetBtnPrimary}>
                              <Text style={styles.presetBtnPrimaryText}>Configure →</Text>
                            </Pressable>
                          ) : null}
                        </>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Custom & Configured API List */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                YOUR CONFIGURED PROVIDERS ({providers.length})
              </Text>
              <View style={styles.scenarioRow}>
                <Text style={styles.scenarioLabel}>Test Scenario:</Text>
                {SCENARIOS.map((sc) => (
                  <Pressable
                    key={sc.key}
                    onPress={() => setScenario(sc.key)}
                    style={[
                      styles.scenarioChip,
                      scenario === sc.key && styles.scenarioChipActive,
                    ]}>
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
            </View>

            {providers.length === 0 ? (
              <StateFeedback
                variant="empty"
                title="No Providers Configured"
                message={
                  isGuest
                    ? 'As Guest, add a public non-secret API or AniList preset locally, or switch to Member/Admin for authenticated providers.'
                    : 'Install a Built-in Preset above or create a Custom API Provider.'
                }
                actionLabel="Add Custom Provider"
                onAction={openCreateForm}
              />
            ) : (
              <View style={styles.providerList}>
                {providers.map((provider, idx) => {
                  const isTesting = testingProviderId === provider.id;
                  return (
                    <View key={provider.id} style={styles.providerCard}>
                      <View style={styles.providerTop}>
                        <View style={styles.providerIdentity}>
                          <View style={styles.priorityCol}>
                            <Text style={styles.priorityNum}>#{provider.priority}</Text>
                            <View style={styles.priorityArrows}>
                              <Pressable
                                disabled={idx === 0}
                                onPress={() => moveProviderPriority(provider.id, 'up')}
                                style={[styles.arrowBtn, idx === 0 && styles.disabledBtn]}>
                                <Text style={styles.arrowText}>▲</Text>
                              </Pressable>
                              <Pressable
                                disabled={idx === providers.length - 1}
                                onPress={() => moveProviderPriority(provider.id, 'down')}
                                style={[
                                  styles.arrowBtn,
                                  idx === providers.length - 1 && styles.disabledBtn,
                                ]}>
                                <Text style={styles.arrowText}>▼</Text>
                              </Pressable>
                            </View>
                          </View>
                          <View style={styles.providerTextCol}>
                            <View style={styles.providerNameRow}>
                              <Text style={styles.providerName}>{provider.name}</Text>
                              <ProviderStatusBadge status={provider.health.status} />
                              <ProviderCategoryBadge category={provider.category} />
                            </View>
                            <Text style={styles.providerUrl} numberOfLines={1}>
                              {provider.protocolType} ·{' '}
                              {provider.baseUrl || '(No Base URL configured)'} ·{' '}
                              {provider.timeoutMs}ms timeout
                            </Text>
                          </View>
                        </View>

                        <View style={styles.enableWrap}>
                          <Text style={styles.enableLabel}>
                            {provider.isInformationalOnly
                              ? 'Ref Only'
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

                      <Text style={styles.statusMsgText}>{provider.health.lastStatusMessage}</Text>

                      <View style={styles.providerFooter}>
                        <View style={styles.authMeta}>
                          <Text style={styles.authMetaText}>
                            Auth: {provider.auth.type.toUpperCase()}
                            {provider.auth.secretHint ? ` (${provider.auth.secretHint})` : ''} ·
                            Schema: {provider.responseSchema}
                          </Text>
                        </View>
                        <View style={styles.cardActions}>
                          <Pressable
                            onPress={() => router.push(`/providers/${provider.id}`)}
                            style={styles.cardBtn}>
                            <Text style={styles.cardBtnText}>Details →</Text>
                          </Pressable>
                          <Pressable
                            disabled={isTesting}
                            onPress={() => testProviderConnection(provider.id, scenario)}
                            style={[styles.cardBtnAccent, isTesting && styles.disabledBtn]}>
                            <Text style={styles.cardBtnAccentText}>
                              {isTesting ? 'Testing…' : 'Test Connection'}
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={() => openEditForm(provider)}
                            style={styles.cardBtn}>
                            <Text style={styles.cardBtnText}>Edit</Text>
                          </Pressable>
                          <Pressable
                            onPress={() => removeProvider(provider.id)}
                            style={styles.cardBtnDanger}>
                            <Text style={styles.cardBtnDangerText}>Delete</Text>
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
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
  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  headerAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: AniFlixColors.accent,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.md,
  },
  headerAddBtnText: {
    color: AniFlixColors.bg,
    fontSize: 12,
    fontWeight: '800',
  },
  dashboardCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: Spacing.three,
    gap: 12,
  },
  dashboardTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 14,
  },
  dashboardTitleWrap: {
    flex: 1,
    minWidth: 240,
    gap: 4,
  },
  dashboardLead: {
    color: AniFlixColors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  statGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minWidth: 82,
    alignItems: 'center',
  },
  statValue: {
    color: AniFlixColors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: AniFlixColors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  isolationBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: AniFlixColors.glassBorderSubtle,
  },
  isolationInfo: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  boldWhite: {
    color: AniFlixColors.text,
    fontWeight: '700',
  },
  roleChips: {
    flexDirection: 'row',
    gap: 6,
  },
  roleChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  roleChipActive: {
    backgroundColor: AniFlixColors.accentMuted,
    borderColor: AniFlixColors.accent,
  },
  roleChipText: {
    color: AniFlixColors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
  },
  roleChipTextActive: {
    color: AniFlixColors.accent,
  },
  toolbarRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toolbarBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  toolbarBtnText: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  toolbarPrimaryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.accent,
  },
  toolbarPrimaryText: {
    color: AniFlixColors.bg,
    fontSize: 12,
    fontWeight: '800',
  },
  securityStrip: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
  },
  portabilityCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: Spacing.three,
    gap: 8,
  },
  hintText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  portabilityInput: {
    backgroundColor: AniFlixColors.bg,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: 10,
    color: AniFlixColors.text,
    fontSize: 12,
    minHeight: 110,
    textAlignVertical: 'top',
  },
  portabilityActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  noticeBanner: {
    backgroundColor: AniFlixColors.accentMuted,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
    borderRadius: Radii.md,
    padding: 10,
  },
  noticeText: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  testResultCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: Spacing.three,
    gap: 8,
  },
  testResultHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  testResultTitle: {
    color: AniFlixColors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  testResultMessage: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  testMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  testMetaText: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  sampleTitlesText: {
    color: AniFlixColors.success,
    fontSize: 12,
  },
  missingFieldsText: {
    color: AniFlixColors.warning,
    fontSize: 12,
  },
  sectionContainer: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    color: AniFlixColors.text,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  sectionSub: {
    color: AniFlixColors.textMuted,
    fontSize: 12,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  presetCard: {
    flex: 1,
    minWidth: 290,
    backgroundColor: AniFlixColors.bgElevated,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: Spacing.three,
    gap: 8,
  },
  presetTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  presetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  shortCodeBadge: {
    width: 34,
    height: 34,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortCodeText: {
    color: AniFlixColors.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  presetTitleCol: {
    flex: 1,
  },
  presetName: {
    color: AniFlixColors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  presetProtocol: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
  },
  presetBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  infoOnlyTag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  infoOnlyText: {
    color: AniFlixColors.warning,
    fontSize: 10,
    fontWeight: '700',
  },
  presetSummary: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  presetCompliance: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  presetActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  presetBtnSecondary: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  presetBtnSecondaryText: {
    color: AniFlixColors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  presetBtnPrimary: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.accent,
  },
  presetBtnPrimaryText: {
    color: AniFlixColors.bg,
    fontSize: 11,
    fontWeight: '800',
  },
  scenarioRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  scenarioLabel: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  scenarioChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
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
    fontSize: 10,
    fontWeight: '700',
  },
  scenarioChipTextActive: {
    color: AniFlixColors.accent,
  },
  providerList: {
    gap: 10,
  },
  providerCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: Spacing.three,
    gap: 8,
  },
  providerTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  providerIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 250,
  },
  priorityCol: {
    alignItems: 'center',
    gap: 2,
  },
  priorityNum: {
    color: AniFlixColors.accent,
    fontSize: 11,
    fontWeight: '800',
  },
  priorityArrows: {
    flexDirection: 'row',
    gap: 2,
  },
  arrowBtn: {
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  arrowText: {
    color: AniFlixColors.textSecondary,
    fontSize: 9,
  },
  providerTextCol: {
    flex: 1,
    gap: 3,
  },
  providerNameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  providerName: {
    color: AniFlixColors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  providerUrl: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
  },
  enableWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  enableLabel: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  statusMsgText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  providerFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: AniFlixColors.glassBorderSubtle,
  },
  authMeta: {
    flex: 1,
    minWidth: 200,
  },
  authMetaText: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cardBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  cardBtnText: {
    color: AniFlixColors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  cardBtnAccent: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    backgroundColor: AniFlixColors.accentMuted,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
  },
  cardBtnAccentText: {
    color: AniFlixColors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  cardBtnDanger: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  cardBtnDangerText: {
    color: '#FCA5A5',
    fontSize: 11,
    fontWeight: '700',
  },
  disabledBtn: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.85,
  },
});
