import { isSupabaseConfigured } from '@/services/supabase/supabaseConfig';
import { supabaseFetch } from '@/services/supabase/supabaseHttpClient';
import type { CommunityUser, UserRole } from '@/types/community';
import { readStoredJson, removeStoredKeys, writeStoredJson } from '@/utils/storage';

const SUPABASE_SESSION_KEY = 'aniflix:v1:supabaseSession';

// Client-side brute-force throttle (5 failed auth attempts -> 30s cooldown)
const AUTH_WINDOW_MS = 60_000;
const AUTH_COOLDOWN_MS = 30_000;
const MAX_FAILED_AUTH_ATTEMPTS = 5;
let failedAuthTimestamps: number[] = [];
let lockoutUntilMs = 0;

function checkAuthThrottle(): string | null {
  const now = Date.now();
  if (now < lockoutUntilMs) {
    const secs = Math.ceil((lockoutUntilMs - now) / 1000);
    return `Too many failed sign-in attempts. Wait ${secs}s before retrying.`;
  }
  failedAuthTimestamps = failedAuthTimestamps.filter((ts) => now - ts < AUTH_WINDOW_MS);
  return null;
}

function recordFailedAuthAttempt(): void {
  const now = Date.now();
  failedAuthTimestamps = failedAuthTimestamps
    .filter((ts) => now - ts < AUTH_WINDOW_MS)
    .concat(now);
  if (failedAuthTimestamps.length >= MAX_FAILED_AUTH_ATTEMPTS) {
    lockoutUntilMs = now + AUTH_COOLDOWN_MS;
  }
}

export interface SupabaseAuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  userId: string;
  email: string;
  aal: 'aal1' | 'aal2';
}

interface GoTrueAuthResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: {
    id: string;
    email?: string;
    user_metadata?: { display_name?: string };
  };
}

interface ProfileRow {
  id: string;
  display_name: string;
  handle: string;
  role: 'member' | 'moderator' | 'admin';
  avatar_initial: string;
}

function mapDbRoleToAppRole(dbRole?: string): Exclude<UserRole, 'guest'> {
  return dbRole === 'admin' || dbRole === 'moderator' ? 'admin' : 'member';
}

function parseJwtAal(accessToken: string): 'aal1' | 'aal2' {
  try {
    const parts = accessToken.split('.');
    if (parts.length !== 3 || typeof atob !== 'function') return 'aal1';
    const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(normalized)) as { aal?: string };
    return decoded.aal === 'aal2' ? 'aal2' : 'aal1';
  } catch {
    return 'aal1';
  }
}

export const supabaseAuthService = {
  async loadStoredSession(): Promise<SupabaseAuthSession | null> {
    if (!isSupabaseConfigured()) return null;
    const saved = await readStoredJson<SupabaseAuthSession>(SUPABASE_SESSION_KEY);
    if (!saved || !saved.accessToken || !saved.refreshToken) return null;

    if (Date.now() + 60_000 >= saved.expiresAt) {
      return this.refreshSession(saved.refreshToken);
    }
    return saved;
  },

  async refreshSession(refreshToken: string): Promise<SupabaseAuthSession | null> {
    const res = await supabaseFetch<GoTrueAuthResponse>('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: { refresh_token: refreshToken },
    });
    if (!res.ok || !res.data?.access_token) {
      await removeStoredKeys([SUPABASE_SESSION_KEY]);
      return null;
    }
    const next: SupabaseAuthSession = {
      accessToken: res.data.access_token,
      refreshToken: res.data.refresh_token,
      expiresAt: Date.now() + (res.data.expires_in ?? 3600) * 1000,
      userId: res.data.user.id,
      email: res.data.user.email ?? '',
      aal: parseJwtAal(res.data.access_token),
    };
    await writeStoredJson(SUPABASE_SESSION_KEY, next);
    return next;
  },

  async fetchUserProfile(
    userId: string,
    accessToken: string,
    fallbackEmail = ''
  ): Promise<CommunityUser> {
    const res = await supabaseFetch<ProfileRow[]>(
      `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,display_name,handle,role,avatar_initial`,
      { accessToken }
    );
    const row = res.ok && Array.isArray(res.data) ? res.data[0] : undefined;
    if (row) {
      return {
        id: row.id,
        displayName: row.display_name,
        handle: row.handle,
        role: mapDbRoleToAppRole(row.role),
        avatarInitial: row.avatar_initial,
      };
    }

    const baseName = fallbackEmail.split('@')[0] || 'Member';
    return {
      id: userId,
      displayName: baseName,
      handle: `@${baseName.toLowerCase().replace(/[^a-z0-9_]/g, '_')}`,
      role: 'member',
      avatarInitial: baseName.slice(0, 1).toUpperCase() || 'M',
    };
  },

  async signInWithEmail(
    email: string,
    password: string
  ): Promise<{ ok: boolean; session?: SupabaseAuthSession; user?: CommunityUser; error?: string }> {
    if (!isSupabaseConfigured()) {
      return {
        ok: false,
        error: 'Supabase environment variables are not configured. Running in mock session mode.',
      };
    }
    const throttleErr = checkAuthThrottle();
    if (throttleErr) {
      return { ok: false, error: throttleErr };
    }

    const res = await supabaseFetch<GoTrueAuthResponse>('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: { email: email.trim(), password },
    });
    if (!res.ok || !res.data?.access_token) {
      recordFailedAuthAttempt();
      return { ok: false, error: res.error ?? 'Sign in failed.' };
    }

    failedAuthTimestamps = [];
    const session: SupabaseAuthSession = {
      accessToken: res.data.access_token,
      refreshToken: res.data.refresh_token,
      expiresAt: Date.now() + (res.data.expires_in ?? 3600) * 1000,
      userId: res.data.user.id,
      email: res.data.user.email ?? email.trim(),
      aal: parseJwtAal(res.data.access_token),
    };
    await writeStoredJson(SUPABASE_SESSION_KEY, session);
    const user = await this.fetchUserProfile(session.userId, session.accessToken, session.email);
    return { ok: true, session, user };
  },

  async signUpWithEmail(
    email: string,
    password: string,
    displayName: string
  ): Promise<{
    ok: boolean;
    session?: SupabaseAuthSession;
    user?: CommunityUser;
    needsEmailVerification?: boolean;
    error?: string;
  }> {
    if (!isSupabaseConfigured()) {
      return {
        ok: false,
        error: 'Supabase environment variables are not configured. Running in mock session mode.',
      };
    }
    if (password.length < 10) {
      return { ok: false, error: 'Password must be at least 10 characters long.' };
    }

    const res = await supabaseFetch<Partial<GoTrueAuthResponse>>('/auth/v1/signup', {
      method: 'POST',
      body: {
        email: email.trim(),
        password,
        data: { display_name: displayName.trim() || email.split('@')[0] },
      },
    });
    if (!res.ok) {
      return { ok: false, error: res.error ?? 'Sign up failed.' };
    }
    if (!res.data?.access_token || !res.data.user) {
      return { ok: true, needsEmailVerification: true };
    }
    const session: SupabaseAuthSession = {
      accessToken: res.data.access_token,
      refreshToken: res.data.refresh_token ?? '',
      expiresAt: Date.now() + (res.data.expires_in ?? 3600) * 1000,
      userId: res.data.user.id,
      email: res.data.user.email ?? email.trim(),
      aal: parseJwtAal(res.data.access_token),
    };
    await writeStoredJson(SUPABASE_SESSION_KEY, session);
    const user = await this.fetchUserProfile(session.userId, session.accessToken, session.email);
    return { ok: true, session, user };
  },

  async resetPasswordForEmail(email: string): Promise<{ ok: boolean; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { ok: false, error: 'Password reset requires configured Supabase Auth.' };
    }
    const cleanEmail = email.trim();
    if (!cleanEmail) return { ok: false, error: 'Enter your account email address first.' };
    const res = await supabaseFetch('/auth/v1/recover', {
      method: 'POST',
      body: { email: cleanEmail },
    });
    return res.ok ? { ok: true } : { ok: false, error: res.error ?? 'Unable to send reset email.' };
  },

  async resendVerificationEmail(email: string): Promise<{ ok: boolean; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { ok: false, error: 'Email verification requires configured Supabase Auth.' };
    }
    const cleanEmail = email.trim();
    if (!cleanEmail) return { ok: false, error: 'Enter your account email address first.' };
    const res = await supabaseFetch('/auth/v1/resend', {
      method: 'POST',
      body: { type: 'signup', email: cleanEmail },
    });
    return res.ok ? { ok: true } : { ok: false, error: res.error ?? 'Unable to resend verification.' };
  },

  async hasAdminMfaVerified(accessToken: string): Promise<boolean> {
    return parseJwtAal(accessToken) === 'aal2';
  },

  async signOut(accessToken?: string | null): Promise<void> {
    if (accessToken && isSupabaseConfigured()) {
      await supabaseFetch('/auth/v1/logout', {
        method: 'POST',
        accessToken,
      });
    }
    await removeStoredKeys([SUPABASE_SESSION_KEY]);
  },
};
