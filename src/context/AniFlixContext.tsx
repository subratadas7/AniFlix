import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  INITIAL_CONTINUE_WATCHING,
  type ContinueWatchingItem,
} from '@/data/mockAnime';
import { DEMO_USERS } from '@/services/communityService';
import { AuthenticationManager } from '@/services/engine/AuthenticationManager';
import { ProviderSettingsService } from '@/services/engine/ProviderSettingsService';
import {
  createPrivateProvider,
  createProviderFromPreset,
  deletePrivateProvider,
  ensureUserProvidersInitialized,
  listPrivateProvidersForUser,
  moveProviderPriority as reorderProviderPriority,
  testPrivateProviderConnection,
  updatePrivateProvider,
  type RegistryActionResult,
  type SaveProviderInput,
} from '@/services/providerRegistry';
import { supabaseAuthService, type SupabaseAuthSession } from '@/services/supabase/authService';
import { privacyService } from '@/services/supabase/privacyService';
import { supabaseProviderSyncService } from '@/services/supabase/providerSyncService';
import { getSupabaseConfigStatus } from '@/services/supabase/supabaseConfig';
import { supabaseWatchlistService } from '@/services/supabase/watchlistService';
import type { CommunityUser, UserRole } from '@/types/community';
import type {
  BuiltInProviderPreset,
  MockFixtureScenario,
  ProviderConnectionResult,
  ProviderRecord,
} from '@/types/providerEngine';
import { readStoredJson, removeStoredKeys, writeStoredJson } from '@/utils/storage';

const STORAGE_KEYS = {
  myList: 'aniflix:v1:myList',
  continueWatching: 'aniflix:v1:continueWatching',
  settings: 'aniflix:v1:settings',
  userRole: 'aniflix:v1:userRole',
  providerConfigsV3: 'aniflix:v3:providerConfigs',
} as const;

const DEFAULT_MY_LIST = [
  'kurotsuki-eclipse',
  'crimson-blade-chronicles',
  'movie-solstice-zero',
];

const DEFAULT_SETTINGS: AniFlixSettings = {
  preferredQuality: 'Auto (4K)',
  preferredAudio: 'Japanese',
  autoSkipIntro: true,
  autoPlayNext: true,
  wifiOnlyDownloads: true,
  episodeAlerts: true,
  adBannerEnabled: false,
  consentPreferencesStorage: true,
  consentOptionalAnalytics: false,
};

export interface AniFlixSettings {
  preferredQuality: 'Auto (4K)' | '1080p' | '720p';
  preferredAudio: 'Japanese' | 'English';
  autoSkipIntro: boolean;
  autoPlayNext: boolean;
  wifiOnlyDownloads: boolean;
  episodeAlerts: boolean;
  adBannerEnabled: boolean;
  consentPreferencesStorage: boolean;
  consentOptionalAnalytics: boolean;
}

interface ProviderTestBanner {
  providerId: string;
  providerName: string;
  result: ProviderConnectionResult;
}

interface AniFlixContextValue {
  storageLoading: boolean;
  storageError: string | null;
  retryStorageLoad: () => void;
  resetLocalStorage: () => Promise<void>;

  supabaseMode: 'supabase' | 'mock';
  supabaseStatusReason: string;
  supabaseAccessToken: string | null;
  signInWithSupabase: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithSupabase: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ ok: boolean; needsEmailVerification?: boolean; error?: string }>;
  signOutSupabase: () => Promise<void>;

  myListIds: string[];
  toggleMyList: (animeId: string) => void;
  clearMyList: () => void;
  isInMyList: (animeId: string) => boolean;

  continueWatching: ContinueWatchingItem[];
  recordWatchProgress: (item: ContinueWatchingItem) => void;
  removeContinueWatching: (animeId: string) => void;

  /** Providers isolated to the active user (`ownerUserId === currentUser.id`). */
  providers: ProviderRecord[];
  toggleProvider: (providerId: string) => void;
  addProvider: (input: SaveProviderInput) => RegistryActionResult<ProviderRecord>;
  installPresetProvider: (preset: BuiltInProviderPreset) => RegistryActionResult<ProviderRecord>;
  updateProvider: (
    providerId: string,
    input: SaveProviderInput
  ) => RegistryActionResult<ProviderRecord>;
  removeProvider: (providerId: string) => RegistryActionResult<void>;
  moveProviderPriority: (providerId: string, direction: 'up' | 'down') => void;
  updateProviderOfficialChannels: (
    providerId: string,
    channels: string[]
  ) => RegistryActionResult<void>;
  exportProvidersJson: () => string;
  importProvidersJson: (rawJson: string) => RegistryActionResult<ProviderRecord[]>;
  testingProviderId: string | null;
  lastProviderTest: ProviderTestBanner | null;
  testProviderConnection: (
    providerId: string,
    scenario?: MockFixtureScenario
  ) => Promise<void>;

  settings: AniFlixSettings;
  updateSetting: <K extends keyof AniFlixSettings>(key: K, value: AniFlixSettings[K]) => void;

  discoverGenreFilter: string | null;
  setDiscoverGenreFilter: (genre: string | null) => void;

  currentUser: CommunityUser;
  switchUserRole: (role: UserRole) => void;
}

const AniFlixContext = createContext<AniFlixContextValue | null>(null);

export function AniFlixProvider({ children }: { children: React.ReactNode }) {
  const supabaseStatus = useMemo(() => getSupabaseConfigStatus(), []);

  const [storageLoading, setStorageLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);

  const [myListIds, setMyListIds] = useState<string[]>(DEFAULT_MY_LIST);
  const [continueWatching, setContinueWatching] = useState<ContinueWatchingItem[]>(
    INITIAL_CONTINUE_WATCHING
  );
  const [userRole, setUserRole] = useState<UserRole>('member');
  const [authSession, setAuthSession] = useState<SupabaseAuthSession | null>(null);
  const [authenticatedUser, setAuthenticatedUser] = useState<CommunityUser | null>(null);

  const [allProviders, setAllProviders] = useState<ProviderRecord[]>(() =>
    ensureUserProvidersInitialized([], DEMO_USERS.member)
  );
  const [testingProviderId, setTestingProviderId] = useState<string | null>(null);
  const [lastProviderTest, setLastProviderTest] = useState<ProviderTestBanner | null>(null);
  const [discoverGenreFilter, setDiscoverGenreFilter] = useState<string | null>(null);
  const [settings, setSettings] = useState<AniFlixSettings>(DEFAULT_SETTINGS);

  const applyLoadedProviders = useCallback(
    (storedProviders: ProviderRecord[] | null, role: UserRole) => {
      const user = DEMO_USERS[role];
      if (Array.isArray(storedProviders) && storedProviders.length > 0) {
        const validRecords = storedProviders.filter(
          (p) => p && typeof p.id === 'string' && p.health && p.endpoints && p.auth
        );
        const sanitized = validRecords.map((p) => {
          const hasSecret = AuthenticationManager.hasStoredCredential(p.ownerUserId, p.auth);
          return {
            ...p,
            auth: {
              ...p.auth,
              hasStoredSecret: hasSecret,
            },
          };
        });
        setAllProviders(ensureUserProvidersInitialized(sanitized, user));
      } else {
        setAllProviders((prev) => ensureUserProvidersInitialized(prev, user));
      }
    },
    []
  );

  const syncRemoteStateForSession = useCallback(
    async (session: SupabaseAuthSession, user: CommunityUser) => {
      const [remoteWatch, remoteProviders] = await Promise.all([
        supabaseWatchlistService.loadUserWatchlistAndHistory(session.userId, session.accessToken),
        supabaseProviderSyncService.listProviders(session.userId, session.accessToken),
      ]);

      if (remoteWatch.ok) {
        if (remoteWatch.myListIds) setMyListIds(remoteWatch.myListIds);
        if (remoteWatch.continueWatching) setContinueWatching(remoteWatch.continueWatching);
      }
      if (remoteProviders) {
        setAllProviders((prev) => [
          ...remoteProviders,
          ...prev.filter((p) => p.ownerUserId !== user.id),
        ]);
      }
    },
    []
  );

  const hydrateFromStorage = useCallback(async () => {
    try {
      const [storedList, storedCw, storedProviders, storedSettings, storedRole, session] =
        await Promise.all([
          readStoredJson<string[]>(STORAGE_KEYS.myList),
          readStoredJson<ContinueWatchingItem[]>(STORAGE_KEYS.continueWatching),
          ProviderSettingsService.loadNonSecretConfigs(),
          readStoredJson<AniFlixSettings>(STORAGE_KEYS.settings),
          readStoredJson<UserRole>(STORAGE_KEYS.userRole),
          supabaseAuthService.loadStoredSession(),
        ]);

      const resolvedRole: UserRole =
        storedRole === 'guest' || storedRole === 'member' || storedRole === 'admin'
          ? storedRole
          : 'member';

      if (Array.isArray(storedList)) setMyListIds(storedList);
      if (Array.isArray(storedCw)) setContinueWatching(storedCw);
      if (storedSettings && typeof storedSettings === 'object') {
        setSettings((prev) => ({ ...prev, ...storedSettings }));
      }
      setUserRole(resolvedRole);
      applyLoadedProviders(storedProviders, resolvedRole);

      if (session) {
        const profile = await supabaseAuthService.fetchUserProfile(
          session.userId,
          session.accessToken,
          session.email
        );
        setAuthSession(session);
        setAuthenticatedUser(profile);
        await syncRemoteStateForSession(session, profile);
      }

      setStorageError(null);
      setHasHydrated(true);
      setStorageLoading(false);
    } catch {
      setStorageError('Unable to read local storage.');
      setHasHydrated(true);
      setStorageLoading(false);
    }
  }, [applyLoadedProviders, syncRemoteStateForSession]);

  useEffect(() => {
    let active = true;
    Promise.all([
      readStoredJson<string[]>(STORAGE_KEYS.myList),
      readStoredJson<ContinueWatchingItem[]>(STORAGE_KEYS.continueWatching),
      ProviderSettingsService.loadNonSecretConfigs(),
      readStoredJson<AniFlixSettings>(STORAGE_KEYS.settings),
      readStoredJson<UserRole>(STORAGE_KEYS.userRole),
      supabaseAuthService.loadStoredSession(),
    ])
      .then(async ([storedList, storedCw, storedProviders, storedSettings, storedRole, session]) => {
        if (!active) return;
        const resolvedRole: UserRole =
          storedRole === 'guest' || storedRole === 'member' || storedRole === 'admin'
            ? storedRole
            : 'member';
        if (Array.isArray(storedList)) setMyListIds(storedList);
        if (Array.isArray(storedCw)) setContinueWatching(storedCw);
        if (storedSettings && typeof storedSettings === 'object') {
          setSettings((prev) => ({ ...prev, ...storedSettings }));
        }
        setUserRole(resolvedRole);
        applyLoadedProviders(storedProviders, resolvedRole);

        if (session) {
          const profile = await supabaseAuthService.fetchUserProfile(
            session.userId,
            session.accessToken,
            session.email
          );
          if (!active) return;
          setAuthSession(session);
          setAuthenticatedUser(profile);
          await syncRemoteStateForSession(session, profile);
        }

        if (!active) return;
        setStorageError(null);
        setHasHydrated(true);
        setStorageLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setStorageError('Unable to read local storage.');
        setHasHydrated(true);
        setStorageLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyLoadedProviders, syncRemoteStateForSession]);

  useEffect(() => {
    if (!hasHydrated) return;
    writeStoredJson(STORAGE_KEYS.myList, myListIds);
  }, [hasHydrated, myListIds]);

  useEffect(() => {
    if (!hasHydrated) return;
    writeStoredJson(STORAGE_KEYS.continueWatching, continueWatching);
  }, [hasHydrated, continueWatching]);

  useEffect(() => {
    if (!hasHydrated) return;
    ProviderSettingsService.saveNonSecretConfigs(allProviders);
  }, [hasHydrated, allProviders]);

  useEffect(() => {
    if (!hasHydrated) return;
    writeStoredJson(STORAGE_KEYS.settings, settings);
  }, [hasHydrated, settings]);

  useEffect(() => {
    if (!hasHydrated) return;
    writeStoredJson(STORAGE_KEYS.userRole, userRole);
  }, [hasHydrated, userRole]);

  const retryStorageLoad = useCallback(() => {
    setStorageLoading(true);
    setStorageError(null);
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  const resetLocalStorage = useCallback(async () => {
    await removeStoredKeys(Object.values(STORAGE_KEYS));
    setMyListIds(DEFAULT_MY_LIST);
    setContinueWatching(INITIAL_CONTINUE_WATCHING);
    setSettings(DEFAULT_SETTINGS);
    setUserRole('member');
    setAuthSession(null);
    setAuthenticatedUser(null);
    setAllProviders(ensureUserProvidersInitialized([], DEMO_USERS.member));
    setLastProviderTest(null);
  }, []);

  const switchUserRole = useCallback((nextRole: UserRole) => {
    setAuthSession(null);
    setAuthenticatedUser(null);
    setUserRole(nextRole);
    setLastProviderTest(null);
    setAllProviders((prev) => ensureUserProvidersInitialized(prev, DEMO_USERS[nextRole]));
  }, []);

  const signInWithSupabase = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const res = await supabaseAuthService.signInWithEmail(email, password);
      if (!res.ok || !res.session || !res.user) {
        return { ok: false, error: res.error ?? 'Sign in failed.' };
      }
      setAuthSession(res.session);
      setAuthenticatedUser(res.user);
      await syncRemoteStateForSession(res.session, res.user);
      return { ok: true };
    },
    [syncRemoteStateForSession]
  );

  const signUpWithSupabase = useCallback(
    async (
      email: string,
      password: string,
      displayName: string
    ): Promise<{ ok: boolean; needsEmailVerification?: boolean; error?: string }> => {
      const res = await supabaseAuthService.signUpWithEmail(email, password, displayName);
      if (!res.ok) {
        return { ok: false, error: res.error ?? 'Sign up failed.' };
      }
      if (res.needsEmailVerification || !res.session || !res.user) {
        return { ok: true, needsEmailVerification: true };
      }
      setAuthSession(res.session);
      setAuthenticatedUser(res.user);
      await syncRemoteStateForSession(res.session, res.user);
      return { ok: true };
    },
    [syncRemoteStateForSession]
  );

  const signOutSupabase = useCallback(async () => {
    await supabaseAuthService.signOut(authSession?.accessToken);
    setAuthSession(null);
    setAuthenticatedUser(null);
    setUserRole('guest');
  }, [authSession?.accessToken]);

  const currentUser: CommunityUser = authenticatedUser ?? DEMO_USERS[userRole];
  const supabaseAccessToken = authSession?.accessToken ?? null;

  const userProviders = useMemo(
    () => listPrivateProvidersForUser(allProviders, currentUser),
    [allProviders, currentUser]
  );

  const value = useMemo<AniFlixContextValue>(() => {
    const toggleMyList = (animeId: string) => {
      const currentlyIn = myListIds.includes(animeId);
      setMyListIds((prev) =>
        currentlyIn ? prev.filter((id) => id !== animeId) : [animeId, ...prev]
      );
      if (authSession) {
        if (currentlyIn) {
          void supabaseWatchlistService.removeFromWatchlist(
            authSession.userId,
            authSession.accessToken,
            animeId
          );
        } else {
          void supabaseWatchlistService.addToWatchlist(
            authSession.userId,
            authSession.accessToken,
            animeId
          );
        }
      }
    };

    const clearMyList = () => setMyListIds([]);
    const isInMyList = (animeId: string) => myListIds.includes(animeId);

    const recordWatchProgress = (item: ContinueWatchingItem) => {
      setContinueWatching((prev) => [
        item,
        ...prev.filter((existing) => existing.animeId !== item.animeId),
      ]);
      if (authSession) {
        void supabaseWatchlistService.upsertWatchProgress(
          authSession.userId,
          authSession.accessToken,
          item
        );
      }
    };

    const removeContinueWatching = (animeId: string) => {
      setContinueWatching((prev) => prev.filter((item) => item.animeId !== animeId));
      if (authSession) {
        void supabaseWatchlistService.removeWatchProgress(
          authSession.userId,
          authSession.accessToken,
          animeId
        );
      }
    };

    const toggleProvider = (providerId: string) => {
      let updatedTarget: ProviderRecord | null = null;
      setAllProviders((prev) =>
        prev.map((provider) => {
          if (provider.id !== providerId || provider.ownerUserId !== currentUser.id) {
            return provider;
          }
          if (provider.isInformationalOnly) {
            return provider;
          }
          updatedTarget = {
            ...provider,
            enabled: !provider.enabled,
            updatedAt: new Date().toISOString(),
          };
          return updatedTarget;
        })
      );
      if (authSession && updatedTarget) {
        void supabaseProviderSyncService.upsertProviderConfig(
          updatedTarget,
          authSession.accessToken
        );
      }
    };

    const addProvider = (input: SaveProviderInput): RegistryActionResult<ProviderRecord> => {
      const res = createPrivateProvider(allProviders, currentUser, input);
      if (!res.ok || !res.data) {
        return { ok: false, error: res.error };
      }
      setAllProviders(res.data.nextAll);
      if (authSession) {
        const created = res.data.created;
        void supabaseProviderSyncService
          .upsertProviderConfig(created, authSession.accessToken, input.apiKey)
          .then((syncRes) => {
            if (syncRes.ok && syncRes.savedId) {
              setAllProviders((prev) =>
                prev.map((p) =>
                  p.id === created.id
                    ? {
                        ...p,
                        id: syncRes.savedId!,
                        auth: {
                          ...p.auth,
                          secretHint: syncRes.secretHint ?? p.auth.secretHint,
                          hasStoredSecret: Boolean(syncRes.secretHint),
                        },
                      }
                    : p
                )
              );
            }
          });
      }
      return { ok: true, data: res.data.created };
    };

    const installPresetProvider = (
      preset: BuiltInProviderPreset
    ): RegistryActionResult<ProviderRecord> => {
      const res = createProviderFromPreset(allProviders, currentUser, preset);
      if (!res.ok || !res.data) {
        return { ok: false, error: res.error };
      }
      setAllProviders(res.data.nextAll);
      if (authSession) {
        const created = res.data.created;
        void supabaseProviderSyncService.upsertProviderConfig(created, authSession.accessToken);
      }
      return { ok: true, data: res.data.created };
    };

    const updateProvider = (
      providerId: string,
      input: SaveProviderInput
    ): RegistryActionResult<ProviderRecord> => {
      const res = updatePrivateProvider(allProviders, currentUser, providerId, input);
      if (!res.ok || !res.data) {
        return { ok: false, error: res.error };
      }
      setAllProviders(res.data.nextAll);
      if (authSession) {
        void supabaseProviderSyncService.upsertProviderConfig(
          res.data.updated,
          authSession.accessToken,
          input.apiKey
        );
      }
      return { ok: true, data: res.data.updated };
    };

    const removeProvider = (providerId: string): RegistryActionResult<void> => {
      const res = deletePrivateProvider(allProviders, currentUser, providerId);
      if (!res.ok || !res.data) {
        return { ok: false, error: res.error };
      }
      setAllProviders(res.data);
      if (authSession) {
        void supabaseProviderSyncService.deleteProvider(providerId, authSession.accessToken);
      }
      return { ok: true };
    };

    const moveProviderPriority = (providerId: string, direction: 'up' | 'down') => {
      setAllProviders((prev) =>
        reorderProviderPriority(prev, currentUser, providerId, direction)
      );
    };

    const updateProviderOfficialChannels = (
      providerId: string,
      channels: string[]
    ): RegistryActionResult<void> => {
      const cleanChannels = channels
        .map((c) => c.trim())
        .filter((c) => Boolean(c) && !/[<>]/.test(c))
        .slice(0, 20);
      setAllProviders((prev) =>
        prev.map((p) =>
          p.id === providerId && p.ownerUserId === currentUser.id
            ? { ...p, officialChannels: cleanChannels, updatedAt: new Date().toISOString() }
            : p
        )
      );
      return { ok: true };
    };

    const exportProvidersJson = (): string => {
      return ProviderSettingsService.exportProvidersWithoutSecrets(userProviders);
    };

    const importProvidersJson = (rawJson: string): RegistryActionResult<ProviderRecord[]> => {
      const res = ProviderSettingsService.parseAndValidateImport(
        rawJson,
        currentUser,
        userProviders.length + 1
      );
      if (!res.ok || !res.imported) {
        return { ok: false, error: res.error };
      }
      setAllProviders((prev) => [...res.imported!, ...prev]);
      return { ok: true, data: res.imported };
    };

    const testProviderConnection = async (
      providerId: string,
      scenario: MockFixtureScenario = 'auto'
    ) => {
      const target = allProviders.find(
        (p) => p.id === providerId && p.ownerUserId === currentUser.id
      );
      if (!target) return;
      setTestingProviderId(providerId);

      // When signed into a real Supabase project & testing Auto, route outbound call through Edge Proxy
      if (
        authSession &&
        scenario === 'auto' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(providerId)
      ) {
        const edgeRes = await supabaseProviderSyncService.testConnectionViaEdgeProxy(
          providerId,
          authSession.accessToken
        );
        setTestingProviderId(null);
        if (edgeRes) {
          const checkedAt = edgeRes.checkedAt ?? new Date().toISOString();
          const connResult: ProviderConnectionResult = {
            status: edgeRes.status,
            latencyMs: edgeRes.latencyMs,
            contentType: edgeRes.contentType,
            httpStatus: edgeRes.httpStatus,
            message: edgeRes.message,
            validatedSampleCount: edgeRes.status === 'connected' ? 1 : 0,
            sampleTitles: [],
            missingFields: [],
            checkedAt,
          };
          setAllProviders((prev) =>
            prev.map((p) =>
              p.id === providerId
                ? {
                    ...p,
                    health: {
                      ...p.health,
                      status: connResult.status,
                      lastStatusMessage: connResult.message,
                      lastTestedAt: checkedAt,
                      lastLatencyMs: connResult.latencyMs,
                      consecutiveFailures:
                        connResult.status === 'connected' ? 0 : p.health.consecutiveFailures + 1,
                    },
                  }
                : p
            )
          );
          setLastProviderTest({
            providerId,
            providerName: target.name,
            result: connResult,
          });
          return;
        }
      }

      const res = await testPrivateProviderConnection(
        allProviders,
        currentUser,
        providerId,
        scenario
      );
      setTestingProviderId(null);
      if (res.ok && res.data) {
        setAllProviders(res.data.nextAll);
        setLastProviderTest({
          providerId,
          providerName: target.name,
          result: res.data.result,
        });
      }
    };

    const updateSetting = <K extends keyof AniFlixSettings>(
      key: K,
      val: AniFlixSettings[K]
    ) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: val };
        if (
          authSession &&
          (key === 'consentPreferencesStorage' || key === 'consentOptionalAnalytics')
        ) {
          void privacyService.saveConsentPreferences(authSession.userId, authSession.accessToken, {
            preferencesStorage: next.consentPreferencesStorage,
            optionalAnalytics: next.consentOptionalAnalytics,
          });
        }
        return next;
      });
    };

    return {
      storageLoading,
      storageError,
      retryStorageLoad,
      resetLocalStorage,
      supabaseMode: supabaseStatus.mode,
      supabaseStatusReason: supabaseStatus.reason,
      supabaseAccessToken,
      signInWithSupabase,
      signUpWithSupabase,
      signOutSupabase,
      myListIds,
      toggleMyList,
      clearMyList,
      isInMyList,
      continueWatching,
      recordWatchProgress,
      removeContinueWatching,
      providers: userProviders,
      toggleProvider,
      addProvider,
      installPresetProvider,
      updateProvider,
      removeProvider,
      moveProviderPriority,
      updateProviderOfficialChannels,
      exportProvidersJson,
      importProvidersJson,
      testingProviderId,
      lastProviderTest,
      testProviderConnection,
      settings,
      updateSetting,
      discoverGenreFilter,
      setDiscoverGenreFilter,
      currentUser,
      switchUserRole,
    };
  }, [
    storageLoading,
    storageError,
    retryStorageLoad,
    resetLocalStorage,
    supabaseStatus.mode,
    supabaseStatus.reason,
    supabaseAccessToken,
    signInWithSupabase,
    signUpWithSupabase,
    signOutSupabase,
    authSession,
    myListIds,
    continueWatching,
    userProviders,
    allProviders,
    testingProviderId,
    lastProviderTest,
    settings,
    discoverGenreFilter,
    currentUser,
    switchUserRole,
  ]);

  return <AniFlixContext.Provider value={value}>{children}</AniFlixContext.Provider>;
}

export function useAniFlix() {
  const ctx = useContext(AniFlixContext);
  if (!ctx) {
    throw new Error('useAniFlix must be used within AniFlixProvider');
  }
  return ctx;
}
