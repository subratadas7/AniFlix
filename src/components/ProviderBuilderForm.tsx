import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AniFlixColors, Radii, Spacing } from '@/constants/theme';
import {
  DEFAULT_PROVIDER_ENDPOINTS,
  EMPTY_CAPABILITIES,
  PROVIDER_CATEGORY_LABELS,
  SCHEMA_DEFAULT_MAPPINGS,
} from '@/data/builtInPresets';
import { QUICK_FIXTURE_PRESETS, type QuickFixturePreset } from '@/data/mockProviderFixtures';
import { RequestValidator } from '@/services/engine/RequestValidator';
import type { SaveProviderInput } from '@/services/providerRegistry';
import type {
  AllowedHttpMethod,
  BuiltInProviderPreset,
  KeyValuePair,
  ProviderAuthType,
  ProviderCapabilities,
  ProviderCategory,
  ProviderEndpoints,
  ProviderFieldMapping,
  ProviderProtocolType,
  ProviderRecord,
  ResponseSchemaPreset,
} from '@/types/providerEngine';

type SetupMode = 'quick' | 'advanced';

interface ProviderBuilderFormProps {
  isGuest: boolean;
  editingProvider: ProviderRecord | null;
  initialPreset: BuiltInProviderPreset | null;
  onCancel: () => void;
  onSubmit: (input: SaveProviderInput, runTestAfterSave: boolean) => void;
  formError: string | null;
}

const CATEGORIES = Object.keys(PROVIDER_CATEGORY_LABELS) as ProviderCategory[];
const PROTOCOL_TYPES: ProviderProtocolType[] = ['REST', 'GRAPHQL'];
const AUTH_TYPES: { key: ProviderAuthType; label: string }[] = [
  { key: 'none', label: 'None' },
  { key: 'bearer', label: 'Bearer' },
  { key: 'api_key_header', label: 'API Key Header' },
  { key: 'query_param', label: 'Query Param' },
  { key: 'basic', label: 'Basic' },
];
const SCHEMAS: ResponseSchemaPreset[] = [
  'aniflix-normalized-v1',
  'graphql-media-page',
  'nested-data-envelope',
  'custom-json-map',
];
const CAPABILITY_ITEMS: { key: keyof ProviderCapabilities; label: string }[] = [
  { key: 'animeMetadata', label: 'Anime Metadata' },
  { key: 'movieMetadata', label: 'Movie Metadata' },
  { key: 'search', label: 'Search' },
  { key: 'animeDetails', label: 'Anime Details' },
  { key: 'seasonsAndEpisodes', label: 'Seasons & Episodes' },
  { key: 'releaseSchedule', label: 'Release Schedule' },
  { key: 'subtitleIntegration', label: 'Subtitle Tracks' },
  { key: 'officialVideoEmbed', label: 'Official Embed' },
  { key: 'playbackSourceMetadata', label: 'Playback Sources' },
];

const ENDPOINT_ROWS: { key: keyof ProviderEndpoints; label: string }[] = [
  { key: 'search', label: 'Search' },
  { key: 'animeDetails', label: 'Anime Details' },
  { key: 'movieDetails', label: 'Movie Details' },
  { key: 'episodes', label: 'Episodes' },
  { key: 'schedule', label: 'Schedule' },
  { key: 'subtitles', label: 'Subtitles' },
  { key: 'playbackSources', label: 'Playback Sources' },
];

const MAPPING_FIELDS: { key: keyof ProviderFieldMapping; label: string; required?: boolean }[] = [
  { key: 'itemsPath', label: 'Items Array Path' },
  { key: 'idField', label: 'ID Field', required: true },
  { key: 'titleField', label: 'Title Field', required: true },
  { key: 'typeField', label: 'Media Type Field' },
  { key: 'posterField', label: 'Poster URL Field' },
  { key: 'synopsisField', label: 'Synopsis Field' },
  { key: 'scoreField', label: 'Score Field' },
  { key: 'yearField', label: 'Year Field' },
  { key: 'episodesPath', label: 'Episodes Path' },
  { key: 'streamUrlField', label: 'Stream URL Field' },
];

export function ProviderBuilderForm({
  isGuest,
  editingProvider,
  initialPreset,
  onCancel,
  onSubmit,
  formError,
}: ProviderBuilderFormProps) {
  const [setupMode, setSetupMode] = useState<SetupMode>(
    editingProvider?.setupMode ?? (initialPreset ? 'advanced' : 'quick')
  );
  const [name, setName] = useState(editingProvider?.name ?? initialPreset?.name ?? '');
  const [baseUrl, setBaseUrl] = useState(
    editingProvider?.baseUrl ?? initialPreset?.defaultBaseUrl ?? ''
  );
  const [category, setCategory] = useState<ProviderCategory>(
    editingProvider?.category ?? initialPreset?.category ?? 'anime_metadata'
  );
  const [protocolType, setProtocolType] = useState<ProviderProtocolType>(
    editingProvider?.protocolType ?? initialPreset?.protocolType ?? 'REST'
  );
  const [region, setRegion] = useState(editingProvider?.region ?? 'Global');
  const [authType, setAuthType] = useState<ProviderAuthType>(
    editingProvider?.auth.type ??
      (isGuest ? 'none' : initialPreset?.defaultAuthType ?? 'bearer')
  );
  const [headerName, setHeaderName] = useState(
    editingProvider?.auth.headerName ?? initialPreset?.defaultHeaderName ?? 'Authorization'
  );
  const [queryParamName, setQueryParamName] = useState(
    editingProvider?.auth.queryParamName ?? initialPreset?.defaultQueryParamName ?? 'api_key'
  );
  const [apiKey, setApiKey] = useState('');
  const [endpoints, setEndpoints] = useState<ProviderEndpoints>(
    editingProvider?.endpoints ?? initialPreset?.defaultEndpoints ?? DEFAULT_PROVIDER_ENDPOINTS
  );
  const [headers, setHeaders] = useState<KeyValuePair[]>(
    editingProvider?.headers ?? [{ key: 'Accept', value: 'application/json' }]
  );
  const [queryParams, setQueryParams] = useState<KeyValuePair[]>(
    editingProvider?.queryParams ?? []
  );
  const [requestBodyTemplate, setRequestBodyTemplate] = useState(
    editingProvider?.requestBodyTemplate ?? initialPreset?.defaultRequestBodyTemplate ?? ''
  );
  const [timeoutInput, setTimeoutInput] = useState(
    String(editingProvider?.timeoutMs ?? 8000)
  );
  const [maxRetriesInput, setMaxRetriesInput] = useState(
    String(editingProvider?.retryPolicy.maxRetries ?? 1)
  );
  const [responseSchema, setResponseSchema] = useState<ResponseSchemaPreset>(
    editingProvider?.responseSchema ??
      initialPreset?.defaultResponseSchema ??
      'aniflix-normalized-v1'
  );
  const [fieldMapping, setFieldMapping] = useState<ProviderFieldMapping>(
    editingProvider?.fieldMapping ??
      SCHEMA_DEFAULT_MAPPINGS[initialPreset?.defaultResponseSchema ?? 'aniflix-normalized-v1']
  );
  const [capabilities, setCapabilities] = useState<ProviderCapabilities>(
    editingProvider?.capabilities ??
      initialPreset?.capabilities ?? {
        ...EMPTY_CAPABILITIES,
        animeMetadata: true,
        search: true,
        animeDetails: true,
      }
  );
  const [officialChannelsRaw, setOfficialChannelsRaw] = useState(
    (editingProvider?.officialChannels ?? []).join(', ')
  );

  const loadQuickFixture = (fixture: QuickFixturePreset) => {
    setName(fixture.name);
    setBaseUrl(fixture.baseUrl);
    setCategory(fixture.category);
    setProtocolType(fixture.protocolType);
    setRegion(fixture.region);
    setAuthType(isGuest && fixture.authType !== 'none' ? 'none' : fixture.authType);
    setHeaderName(fixture.headerName);
    setQueryParamName(fixture.queryParamName);
    setApiKey(isGuest ? '' : fixture.demoApiKey);
    setRequestBodyTemplate(fixture.requestBodyTemplate);
    setResponseSchema(fixture.responseSchema);
    setFieldMapping(SCHEMA_DEFAULT_MAPPINGS[fixture.responseSchema]);
  };

  // Live security & field validation preview
  const urlCheck = baseUrl.trim()
    ? RequestValidator.validateUrl(baseUrl)
    : { valid: false, error: 'HTTPS Base URL required before connection test.' };
  const parsedTimeout = Number(timeoutInput) || 8000;
  const timeoutCheck = RequestValidator.validateTimeout(parsedTimeout);
  const bodyCheck = RequestValidator.validateBodyTemplate(requestBodyTemplate, protocolType);
  const mappingValid =
    Boolean(fieldMapping.idField.trim()) &&
    Boolean(fieldMapping.titleField.trim()) &&
    !/__proto__|constructor|prototype/.test(JSON.stringify(fieldMapping));

  const buildInput = (): SaveProviderInput => {
    const parsedChannels = officialChannelsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      name,
      baseUrl,
      category,
      protocolType,
      streamProtocol: editingProvider?.streamProtocol ?? initialPreset?.streamProtocol,
      presetId: editingProvider?.presetId ?? initialPreset?.id ?? null,
      isBuiltInPreset: editingProvider?.isBuiltInPreset ?? Boolean(initialPreset),
      isInformationalOnly:
        editingProvider?.isInformationalOnly ?? Boolean(initialPreset?.isInformationalOnly),
      documentationUrl: editingProvider?.documentationUrl ?? initialPreset?.documentationUrl,
      complianceNote: editingProvider?.complianceNote ?? initialPreset?.complianceNote,
      officialChannels:
        category === 'official_video_provider' ? parsedChannels : editingProvider?.officialChannels,
      region,
      setupMode,
      authType,
      headerName,
      queryParamName,
      apiKey: apiKey.trim() || undefined,
      endpoints,
      headers: headers.filter((h) => h.key.trim().length > 0),
      queryParams: queryParams.filter((q) => q.key.trim().length > 0),
      requestBodyTemplate,
      timeoutMs: timeoutCheck.clampedMs,
      retryPolicy: {
        maxRetries: Math.max(0, Math.min(3, Number(maxRetriesInput) || 1)),
        backoffMs: 300,
      },
      responseSchema,
      fieldMapping,
      capabilities,
    };
  };

  return (
    <View style={styles.drawerCard}>
      <View style={styles.drawerHeader}>
        <View style={styles.drawerTitleGroup}>
          <Text style={styles.drawerTitle}>
            {editingProvider
              ? `Edit Provider · ${editingProvider.name}`
              : initialPreset
                ? `Configure Preset · ${initialPreset.name}`
                : 'Add Custom API Provider'}
          </Text>
          <Text style={styles.drawerSubtitle}>
            {setupMode === 'quick'
              ? 'Quick Setup Drawer · Essential endpoint, auth & category details.'
              : 'Advanced Setup · Custom endpoints, headers, query params, JSON mapper & timeout.'}
          </Text>
        </View>
        <View style={styles.modeSwitch}>
          {(['quick', 'advanced'] as SetupMode[]).map((mode) => (
            <Pressable
              key={mode}
              onPress={() => setSetupMode(mode)}
              style={[styles.modeBtn, setupMode === mode && styles.modeBtnActive]}>
              <Text style={[styles.modeBtnText, setupMode === mode && styles.modeBtnTextActive]}>
                {mode === 'quick' ? 'Quick Setup' : 'Advanced'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {initialPreset ? (
        <View style={styles.complianceBox}>
          <Text style={styles.complianceTitle}>Preset Notice · {initialPreset.documentationUrl}</Text>
          <Text style={styles.complianceText}>{initialPreset.complianceNote}</Text>
        </View>
      ) : null}

      {!editingProvider && !initialPreset ? (
        <View style={styles.sectionBlock}>
          <Text style={styles.label}>SAFE MOCK FIXTURE TEMPLATES</Text>
          <View style={styles.chipWrap}>
            {QUICK_FIXTURE_PRESETS.map((preset) => (
              <Pressable
                key={preset.id}
                onPress={() => loadQuickFixture(preset)}
                style={({ pressed }) => [styles.fixturePill, pressed && styles.pressed]}>
                <Text style={styles.fixturePillTitle}>{preset.name}</Text>
                <Text style={styles.fixturePillSub}>{preset.protocolType}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.gridRow}>
        <View style={styles.fieldCol}>
          <Text style={styles.label}>PROVIDER NAME</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. AniList Metadata"
            placeholderTextColor={AniFlixColors.textMuted}
            style={styles.input}
          />
        </View>
        <View style={styles.fieldCol}>
          <Text style={styles.label}>PROTOCOL</Text>
          <View style={styles.chipWrap}>
            {PROTOCOL_TYPES.map((p) => (
              <Pressable
                key={p}
                onPress={() => setProtocolType(p)}
                style={[styles.choicePill, protocolType === p && styles.choicePillActive]}>
                <Text
                  style={[
                    styles.choicePillText,
                    protocolType === p && styles.choicePillTextActive,
                  ]}>
                  {p}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.sectionBlock}>
        <Text style={styles.label}>API CATEGORY (RIGHTS ISOLATED)</Text>
        <View style={styles.chipWrap}>
          {CATEGORIES.map((cat) => (
            <Pressable
              key={cat}
              onPress={() => setCategory(cat)}
              style={[styles.choicePill, category === cat && styles.choicePillActive]}>
              <Text
                style={[
                  styles.choicePillText,
                  category === cat && styles.choicePillTextActive,
                ]}>
                {PROVIDER_CATEGORY_LABELS[cat].label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.hintText}>{PROVIDER_CATEGORY_LABELS[category].description}</Text>
      </View>

      <View style={styles.sectionBlock}>
        <Text style={styles.label}>BASE API URL (HTTPS ONLY · SSRF BLOCKED)</Text>
        <TextInput
          value={baseUrl}
          onChangeText={setBaseUrl}
          placeholder="https://api.anicore-fixture.mock/v2"
          placeholderTextColor={AniFlixColors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
        <Text style={[styles.validationText, urlCheck.valid ? styles.okText : styles.warnText]}>
          {urlCheck.valid ? '✓ HTTPS & SSRF check passed' : urlCheck.error}
        </Text>
      </View>

      {category === 'official_video_provider' ? (
        <View style={styles.sectionBlock}>
          <Text style={styles.label}>MANUALLY CONFIGURED OFFICIAL CHANNELS (COMMA-SEPARATED)</Text>
          <TextInput
            value={officialChannelsRaw}
            onChangeText={setOfficialChannelsRaw}
            placeholder="e.g. Muse Asia, Ani-One Official, Crunchyroll Official"
            placeholderTextColor={AniFlixColors.textMuted}
            style={styles.input}
          />
        </View>
      ) : null}

      <View style={styles.sectionBlock}>
        <Text style={styles.label}>
          AUTHENTICATION {isGuest ? '(GUEST: PUBLIC NON-SECRET ONLY)' : '(VOLATILE SESSION VAULT)'}
        </Text>
        <View style={styles.chipWrap}>
          {AUTH_TYPES.map((item) => {
            const disabledForGuest = isGuest && item.key !== 'none';
            return (
              <Pressable
                key={item.key}
                disabled={disabledForGuest}
                onPress={() => setAuthType(item.key)}
                style={[
                  styles.choicePill,
                  authType === item.key && styles.choicePillActive,
                  disabledForGuest && styles.disabledPill,
                ]}>
                <Text
                  style={[
                    styles.choicePillText,
                    authType === item.key && styles.choicePillTextActive,
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {authType !== 'none' ? (
          <View style={styles.gridRow}>
            {authType === 'api_key_header' || authType === 'bearer' || authType === 'basic' ? (
              <View style={styles.fieldCol}>
                <Text style={styles.subLabel}>HEADER NAME</Text>
                <TextInput
                  value={headerName}
                  onChangeText={setHeaderName}
                  placeholder="Authorization"
                  placeholderTextColor={AniFlixColors.textMuted}
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>
            ) : null}
            {authType === 'query_param' ? (
              <View style={styles.fieldCol}>
                <Text style={styles.subLabel}>QUERY PARAM NAME</Text>
                <TextInput
                  value={queryParamName}
                  onChangeText={setQueryParamName}
                  placeholder="api_key"
                  placeholderTextColor={AniFlixColors.textMuted}
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>
            ) : null}
            <View style={styles.fieldCol}>
              <Text style={styles.subLabel}>
                API KEY / TOKEN
                {editingProvider?.auth.secretHint ? ` (Saved ${editingProvider.auth.secretHint})` : ''}
              </Text>
              <TextInput
                value={apiKey}
                onChangeText={setApiKey}
                placeholder="Stored in volatile session vault only"
                placeholderTextColor={AniFlixColors.textMuted}
                secureTextEntry
                autoCapitalize="none"
                style={styles.input}
              />
            </View>
          </View>
        ) : null}
      </View>

      {setupMode === 'advanced' ? (
        <View style={styles.advancedBox}>
          <Text style={styles.advancedHeading}>ADVANCED ENGINE CONFIGURATION</Text>

          <View style={styles.gridRow}>
            <View style={styles.fieldCol}>
              <Text style={styles.subLabel}>TIMEOUT MS (1000–15000)</Text>
              <TextInput
                value={timeoutInput}
                onChangeText={setTimeoutInput}
                keyboardType="numeric"
                style={styles.input}
              />
              {!timeoutCheck.valid ? (
                <Text style={styles.warnText}>{timeoutCheck.error}</Text>
              ) : null}
            </View>
            <View style={styles.fieldCol}>
              <Text style={styles.subLabel}>RETRY POLICY MAX RETRIES (0–3)</Text>
              <TextInput
                value={maxRetriesInput}
                onChangeText={setMaxRetriesInput}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
          </View>

          <Text style={styles.subLabel}>CUSTOM ENDPOINTS (GET / POST)</Text>
          {ENDPOINT_ROWS.map((ep) => {
            const cfg = endpoints[ep.key];
            return (
              <View key={ep.key} style={styles.endpointRow}>
                <Text style={styles.endpointLabel}>{ep.label}</Text>
                <View style={styles.methodToggle}>
                  {(['GET', 'POST'] as AllowedHttpMethod[]).map((m) => (
                    <Pressable
                      key={m}
                      onPress={() =>
                        setEndpoints((prev) => ({
                          ...prev,
                          [ep.key]: { ...prev[ep.key], method: m },
                        }))
                      }
                      style={[styles.methodBtn, cfg.method === m && styles.methodBtnActive]}>
                      <Text
                        style={[
                          styles.methodBtnText,
                          cfg.method === m && styles.methodBtnTextActive,
                        ]}>
                        {m}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={cfg.path}
                  onChangeText={(txt) =>
                    setEndpoints((prev) => ({
                      ...prev,
                      [ep.key]: { ...prev[ep.key], path: txt },
                    }))
                  }
                  autoCapitalize="none"
                  style={[styles.input, styles.endpointInput]}
                />
              </View>
            );
          })}

          <Text style={styles.subLabel}>REQUEST BODY TEMPLATE (REST JSON / GRAPHQL)</Text>
          <TextInput
            value={requestBodyTemplate}
            onChangeText={setRequestBodyTemplate}
            multiline
            numberOfLines={3}
            placeholder={
              protocolType === 'GRAPHQL'
                ? 'query ($search: String) { Page { media(search: $search) { id title { romaji } } } }'
                : '{"query": "{{query}}"}'
            }
            placeholderTextColor={AniFlixColors.textMuted}
            style={[styles.input, styles.multilineInput]}
          />
          {!bodyCheck.valid ? <Text style={styles.warnText}>{bodyCheck.error}</Text> : null}

          <View style={styles.gridRow}>
            <View style={styles.fieldCol}>
              <Text style={styles.subLabel}>CUSTOM HEADERS</Text>
              {headers.map((pair, idx) => (
                <View key={`hdr-${idx}`} style={styles.kvRow}>
                  <TextInput
                    value={pair.key}
                    onChangeText={(k) =>
                      setHeaders((prev) => prev.map((it, i) => (i === idx ? { ...it, key: k } : it)))
                    }
                    placeholder="Header"
                    placeholderTextColor={AniFlixColors.textMuted}
                    style={[styles.input, styles.kvInput]}
                  />
                  <TextInput
                    value={pair.value}
                    onChangeText={(v) =>
                      setHeaders((prev) => prev.map((it, i) => (i === idx ? { ...it, value: v } : it)))
                    }
                    placeholder="Value"
                    placeholderTextColor={AniFlixColors.textMuted}
                    style={[styles.input, styles.kvInput]}
                  />
                </View>
              ))}
              <Pressable
                onPress={() => setHeaders((prev) => [...prev, { key: '', value: '' }])}
                style={styles.smallLinkBtn}>
                <Text style={styles.smallLinkText}>+ Add Header</Text>
              </Pressable>
            </View>

            <View style={styles.fieldCol}>
              <Text style={styles.subLabel}>QUERY PARAMETERS</Text>
              {queryParams.map((pair, idx) => (
                <View key={`qp-${idx}`} style={styles.kvRow}>
                  <TextInput
                    value={pair.key}
                    onChangeText={(k) =>
                      setQueryParams((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, key: k } : it))
                      )
                    }
                    placeholder="Param"
                    placeholderTextColor={AniFlixColors.textMuted}
                    style={[styles.input, styles.kvInput]}
                  />
                  <TextInput
                    value={pair.value}
                    onChangeText={(v) =>
                      setQueryParams((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, value: v } : it))
                      )
                    }
                    placeholder="Value"
                    placeholderTextColor={AniFlixColors.textMuted}
                    style={[styles.input, styles.kvInput]}
                  />
                </View>
              ))}
              <Pressable
                onPress={() => setQueryParams((prev) => [...prev, { key: '', value: '' }])}
                style={styles.smallLinkBtn}>
                <Text style={styles.smallLinkText}>+ Add Query Param</Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.subLabel}>JSON RESPONSE MAPPING EDITOR & FIELD VALIDATION</Text>
          <View style={styles.chipWrap}>
            {SCHEMAS.map((s) => (
              <Pressable
                key={s}
                onPress={() => {
                  setResponseSchema(s);
                  setFieldMapping(SCHEMA_DEFAULT_MAPPINGS[s]);
                }}
                style={[styles.choicePill, responseSchema === s && styles.choicePillActive]}>
                <Text
                  style={[
                    styles.choicePillText,
                    responseSchema === s && styles.choicePillTextActive,
                  ]}>
                  {s}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.mappingGrid}>
            {MAPPING_FIELDS.map((mf) => (
              <View key={mf.key} style={styles.mappingItem}>
                <Text style={styles.mappingLabel}>
                  {mf.label}
                  {mf.required ? ' *' : ''}
                </Text>
                <TextInput
                  value={fieldMapping[mf.key]}
                  onChangeText={(txt) =>
                    setFieldMapping((prev) => ({ ...prev, [mf.key]: txt }))
                  }
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>
            ))}
          </View>
          <Text style={[styles.validationText, mappingValid ? styles.okText : styles.warnText]}>
            {mappingValid
              ? '✓ Field Validation: Required idField & titleField dot-paths valid (prototype-safe)'
              : '✕ Field Validation: idField and titleField are required without prototype tokens'}
          </Text>

          <Text style={styles.subLabel}>DECLARED CAPABILITIES</Text>
          <View style={styles.capabilityGrid}>
            {CAPABILITY_ITEMS.map((cap) => (
              <View key={cap.key} style={styles.capabilitySwitch}>
                <Text style={styles.capabilityLabel}>{cap.label}</Text>
                <Switch
                  value={capabilities[cap.key]}
                  onValueChange={(val) =>
                    setCapabilities((prev) => ({ ...prev, [cap.key]: val }))
                  }
                  trackColor={{ false: AniFlixColors.surfaceHighlight, true: AniFlixColors.accent }}
                  thumbColor={AniFlixColors.text}
                />
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {formError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{formError}</Text>
        </View>
      ) : null}

      <View style={styles.footerActions}>
        <Pressable onPress={onCancel} style={styles.cancelBtn}>
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={() => onSubmit(buildInput(), false)}
          style={({ pressed }) => [styles.secondarySaveBtn, pressed && styles.pressed]}>
          <Text style={styles.secondarySaveText}>
            {editingProvider ? 'Save Changes' : 'Save Provider'}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onSubmit(buildInput(), true)}
          style={({ pressed }) => [styles.primarySaveBtn, pressed && styles.pressed]}>
          <Text style={styles.primarySaveText}>Save & Test Connection</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  drawerCard: {
    backgroundColor: AniFlixColors.bgElevated,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: AniFlixColors.accentBorder,
    padding: Spacing.three,
    gap: 12,
  },
  drawerHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  drawerTitleGroup: {
    flex: 1,
    minWidth: 220,
    gap: 2,
  },
  drawerTitle: {
    color: AniFlixColors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  drawerSubtitle: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: AniFlixColors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: 3,
  },
  modeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.sm,
  },
  modeBtnActive: {
    backgroundColor: AniFlixColors.accent,
  },
  modeBtnText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  modeBtnTextActive: {
    color: AniFlixColors.bg,
  },
  complianceBox: {
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    borderRadius: Radii.md,
    padding: 10,
    gap: 4,
  },
  complianceTitle: {
    color: AniFlixColors.info,
    fontSize: 11,
    fontWeight: '700',
  },
  complianceText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  sectionBlock: {
    gap: 6,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  fieldCol: {
    flex: 1,
    minWidth: 220,
    gap: 6,
  },
  label: {
    color: AniFlixColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  subLabel: {
    color: AniFlixColors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  hintText: {
    color: AniFlixColors.textMuted,
    fontSize: 11,
  },
  validationText: {
    fontSize: 11,
    fontWeight: '600',
  },
  okText: {
    color: AniFlixColors.success,
  },
  warnText: {
    color: AniFlixColors.warning,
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
  multilineInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  choicePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  choicePillActive: {
    backgroundColor: AniFlixColors.accentMuted,
    borderColor: AniFlixColors.accent,
  },
  disabledPill: {
    opacity: 0.4,
  },
  choicePillText: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  choicePillTextActive: {
    color: AniFlixColors.accent,
  },
  fixturePill: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    gap: 1,
  },
  fixturePillTitle: {
    color: AniFlixColors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  fixturePillSub: {
    color: AniFlixColors.accent,
    fontSize: 10,
    fontWeight: '700',
  },
  advancedBox: {
    backgroundColor: AniFlixColors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    padding: 12,
    gap: 10,
  },
  advancedHeading: {
    color: AniFlixColors.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  endpointRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  endpointLabel: {
    width: 112,
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  methodToggle: {
    flexDirection: 'row',
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    overflow: 'hidden',
  },
  methodBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    backgroundColor: AniFlixColors.bg,
  },
  methodBtnActive: {
    backgroundColor: AniFlixColors.accent,
  },
  methodBtnText: {
    color: AniFlixColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
  },
  methodBtnTextActive: {
    color: AniFlixColors.bg,
  },
  endpointInput: {
    flex: 1,
    minWidth: 160,
  },
  kvRow: {
    flexDirection: 'row',
    gap: 6,
  },
  kvInput: {
    flex: 1,
  },
  smallLinkBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  smallLinkText: {
    color: AniFlixColors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  mappingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  mappingItem: {
    width: '48%',
    minWidth: 160,
    gap: 4,
  },
  mappingLabel: {
    color: AniFlixColors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  capabilityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  capabilitySwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: AniFlixColors.bg,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 165,
  },
  capabilityLabel: {
    color: AniFlixColors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
    borderRadius: Radii.md,
    padding: 10,
  },
  errorBannerText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '600',
  },
  footerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 4,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  cancelBtnText: {
    color: AniFlixColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  secondarySaveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.surface,
    borderWidth: 1,
    borderColor: AniFlixColors.glassBorder,
  },
  secondarySaveText: {
    color: AniFlixColors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  primarySaveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radii.md,
    backgroundColor: AniFlixColors.accent,
  },
  primarySaveText: {
    color: AniFlixColors.bg,
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.85,
  },
});
