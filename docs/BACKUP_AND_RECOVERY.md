# ANIFLIX Backup, Recovery & Incident Response Plan

## 1. Database Backup Strategy (Supabase Postgres)
- **Automated Daily Backups**: Enable daily snapshots in Supabase Project Settings -> Database -> Backups (retention varies by plan).
- **Point-in-Time Recovery (PITR)**: Recommended before enabling live production traffic with user-generated comments and provider metadata.
- **Logical Export Snapshot (Pre-Migration)**:
  ```bash
  supabase db dump --schema public -f backup_public_$(date +%Y%m%d).sql
  ```
  *(Note: Vault encrypted secrets in `vault.secrets` require managed Supabase backups; never dump plaintext secrets into git or unencrypted storage.)*

## 2. Migration Recovery Strategy
- Treat `supabase/migrations/` as forward-only immutable history after deployment.
- Always preview changes against a staging branch/project before running `supabase db push` in production.
- Keep forward-fix rollback scripts ready to revert breaking schema or RLS policy changes safely without dropping user tables.

## 3. Credential Rotation Procedure
1. **Suspected `EXPO_PUBLIC_SUPABASE_ANON_KEY` or `SUPABASE_SERVICE_ROLE_KEY` leak**:
   - Rotate keys immediately in Supabase Dashboard -> Project Settings -> API.
   - Update Edge Function / hosting environment secrets and `.env.local` (never commit `.env.local`).
   - Revoke active refresh tokens if session compromise is suspected.
2. **Suspected User External API Key Leak**:
   - User triggers `Revoke` in ANIFLIX Providers UI (calls `provider-secrets` Edge Function -> `service_revoke_provider_secret`), then rotates the key at the upstream anime/subtitle API provider.
   - Review `provider_health_logs` and `admin_audit_logs` for anomalous activity.

## 4. Incident Response Checklist
1. **Contain**: Disable affected Edge Function or user account / provider node via `user_providers.enabled = false`.
2. **Preserve Evidence**: Export `admin_audit_logs`, `provider_health_logs`, and Edge Function invocation logs.
3. **Eradicate & Rotate**: Patch vulnerability, rotate impacted keys/JWT secrets, deploy audited migration/function.
4. **Notify**: Notify impacted users and relevant Indian CERT-In / DPDP contacts within applicable statutory timelines once legal counsel verifies obligations.

## 5. Quarterly Restore Testing Plan
1. Provision an isolated non-production Supabase project.
2. Apply migrations (`supabase db push`) and restore latest logical snapshot (`psql`).
3. Verify RLS isolation across two test accounts, confirm `private.provider_secret_refs` denies `anon`/`authenticated`, and verify `provider-proxy` SSRF blocks remain intact.
