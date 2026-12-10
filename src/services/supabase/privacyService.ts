import { isSupabaseConfigured } from '@/services/supabase/supabaseConfig';
import { supabaseFetch } from '@/services/supabase/supabaseHttpClient';
import { sanitizeAndValidateComment } from '@/utils/moderation';

export type ProblemCategory = 'bug' | 'security' | 'privacy' | 'copyright' | 'abuse' | 'appeal';

export const privacyService = {
  async saveConsentPreferences(
    userId: string,
    accessToken: string | null,
    consents: { preferencesStorage: boolean; optionalAnalytics: boolean }
  ): Promise<void> {
    if (!isSupabaseConfigured() || !accessToken) return;
    await supabaseFetch('/rest/v1/user_consents?on_conflict=user_id', {
      method: 'POST',
      accessToken,
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: {
        user_id: userId,
        essential_storage: true,
        preferences_storage: consents.preferencesStorage,
        optional_analytics: consents.optionalAnalytics,
        accepted_policy_version: 'draft-v1',
      },
    });
  },

  async exportMyAccountData(
    accessToken: string | null,
    localSnapshot: unknown
  ): Promise<{ ok: boolean; json: string; source: 'supabase' | 'local' }> {
    if (isSupabaseConfigured() && accessToken) {
      const res = await supabaseFetch<unknown>('/rest/v1/rpc/export_my_user_data', {
        method: 'POST',
        accessToken,
        body: {},
      });
      if (res.ok && res.data) {
        return {
          ok: true,
          json: JSON.stringify(res.data, null, 2),
          source: 'supabase',
        };
      }
    }

    return {
      ok: true,
      json: JSON.stringify(localSnapshot, null, 2),
      source: 'local',
    };
  },

  async submitAccountDeletionRequest(
    userId: string,
    accessToken: string | null,
    reason: string
  ): Promise<{ ok: boolean; message: string }> {
    const cleanReason = reason.trim().slice(0, 400);
    if (!isSupabaseConfigured() || !accessToken) {
      return {
        ok: true,
        message:
          'Local session mode: use "Clear Local Data" to erase your device-stored watchlist, watch history, and non-secret configs immediately.',
      };
    }

    const res = await supabaseFetch('/rest/v1/account_deletion_requests', {
      method: 'POST',
      accessToken,
      body: {
        user_id: userId,
        reason: cleanReason,
        status: 'pending',
      },
    });
    if (!res.ok) {
      return {
        ok: false,
        message: res.error ?? 'Could not submit account deletion request.',
      };
    }
    return {
      ok: true,
      message:
        'Deletion request logged in Supabase (`account_deletion_requests`). Encrypted Vault credentials can also be revoked individually in Providers.',
    };
  },

  async submitProblemReport(params: {
    userId: string;
    accessToken: string | null;
    category: ProblemCategory;
    subject: string;
    details: string;
  }): Promise<{ ok: boolean; message: string }> {
    const subCheck = sanitizeAndValidateComment(params.subject);
    if (!subCheck.valid) {
      return { ok: false, message: subCheck.error ?? 'Invalid subject.' };
    }
    const detCheck = sanitizeAndValidateComment(params.details);
    if (!detCheck.valid) {
      return { ok: false, message: detCheck.error ?? 'Invalid details.' };
    }

    if (!isSupabaseConfigured() || !params.accessToken) {
      return {
        ok: true,
        message:
          'Report validated cleanly (mock mode). When Supabase is configured, reports persist to `problem_reports` with owner RLS.',
      };
    }

    const res = await supabaseFetch('/rest/v1/problem_reports', {
      method: 'POST',
      accessToken: params.accessToken,
      body: {
        reporter_id: params.userId,
        category: params.category,
        subject: subCheck.sanitized.slice(0, 160),
        details: detCheck.sanitized.slice(0, 2000),
      },
    });
    if (!res.ok) {
      return { ok: false, message: res.error ?? 'Unable to submit problem report.' };
    }
    return { ok: true, message: 'Report submitted cleanly to `problem_reports`.' };
  },
};
