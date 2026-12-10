# ANIFLIX Security Hardening & Threat Model Controls

## 1. Threat Model Coverage Summary
- **Authentication**: Optional guest browsing, Supabase email/password sign-in, email verification resend, password reset request, client-side auth attempt throttling, and admin MFA (`aal2`) verification helpers + Postgres `aal2` enforcement option.
- **Database Isolation**: Deny-by-default RLS on all private tables (`user_watchlist`, `user_watch_history`, `user_preferences`, `user_providers`, `provider_health_status`, `provider_health_logs`, `user_consents`, `account_deletion_requests`, `problem_reports`, `admin_audit_logs`), trigger-protected role & secret-flag columns, and `private` schema locking Vault refs to `service_role`.
- **Custom API Proxy**: Server-side SSRF checks + DNS A/AAAA resolution blocking loopback/private/link-local/cloud-metadata IPs, `redirect: 'manual'` blocking open redirects, HTTPS-only enforcement, 64 KB request / 1 MB response byte caps, JSON content-type checks, and 20 req/min rate limiting.
- **Web Hosting Security Headers**: Configure reverse proxy / CDN / Expo server responses with:
  - `Content-Security-Policy`: `default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.supabase.co; frame-ancestors 'none'; base-uri 'self'; object-src 'none';`
  - `Strict-Transport-Security`: `max-age=31536000; includeSubDomains`
  - `X-Content-Type-Options`: `nosniff`
  - `X-Frame-Options`: `DENY`
  - `Referrer-Policy`: `strict-origin-when-cross-origin`
  - `Permissions-Policy`: `camera=(), microphone=(), geolocation=()`

## 2. Remaining Production Pre-Conditions
- Replace `AsyncStorage` session persistence with `expo-secure-store` (native iOS Keychain / Android Keystore) and/or HttpOnly Secure SameSite cookies for Web SSR sessions before public release.
- Configure `ALLOWED_ORIGINS` secret in Supabase Edge Functions for production CORS origin restriction.
- Enable MFA (`aal2`) in Supabase Dashboard Auth settings for all admin/moderator accounts.

## 3. Dependency Audit Residual Risk (`minimatch@10.2.6`)
- **Affected Chain**: `expo@58.1.2` -> `@expo/fingerprint@0.22.0` -> `minimatch@10.2.6` (`^10.2.6`). (`eslint` and `eslint-config-expo` resolve nested `minimatch@3.1.5` and `minimatch@11.0.12`.)
- **Advisories**: `GHSA-g3hv-75wg-m249` (moderate, globparts amplification ReDoS, `<11.0.1`) and `GHSA-c859-jr93-m5j4` (moderate, `minimatch.escape()` mismatch, `<=11.0.7`).
- **Why No Safe Fix Is Applied Yet**: `npx expo install --check` confirms all Expo SDK 58 packages are at their latest compatible releases. Fixed `minimatch@11.0.8+` is a major semver bump outside `@expo/fingerprint@0.22.0`'s `^10.2.6` range, and `npm audit fix --force` proposes a breaking downgrade to `expo@52.0.49`.
- **Mitigation**: `@expo/fingerprint` executes only during local developer CLI / EAS build fingerprinting against repository files, not inside ANIFLIX runtime UI or Edge Functions against untrusted external input. Dependabot (`.github/dependabot.yml`) tracks upstream `@expo/fingerprint` / `expo` updates.
