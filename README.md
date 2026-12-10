# ANIFLIX

**ANIFLIX** is an exclusively anime streaming platform application (supporting anime series, anime movies, OVAs, ONAs, and specials) built with **Expo SDK 58**, **React Native**, and **Expo Router** for Web, Android, and iOS.

## Features
- **Anime Catalogue UI**: Home rails, featured hero banner, Discover filters, Search, Anime & Anime Movie details, My List, Profile, Settings, and minimal Video Player placeholder.
- **Custom API Engine & Built-in Presets**: Modular REST & GraphQL provider architecture (`AniList`, `OpenSubtitles`, `YouTube Official`, `Anime Tosho` informational reference, plus Quick/Advanced custom provider builders) with strict SSRF guards and metadata-vs-playback rights separation.
- **Community Discussions**: Anime reviews and episode-specific comments with replies, likes, spoiler tags, rate limiting, HTML/script sanitization, reporting, and moderation controls.
- **Supabase Backend Architecture (Ready for Deployment)**: Optional authentication, PostgreSQL migrations with Row Level Security (`supabase/migrations/`), server-side encrypted secret storage via Supabase Vault, and SSRF-hardened Edge Functions (`provider-secrets`, `provider-proxy`), with automatic guest & mock fallback mode.
- **Legal & Privacy Center**: Draft policies prepared for Indian privacy & consumer law review, plus in-app Privacy & Security controls (`/legal` and `/settings`).

## Development Commands
```bash
npm install
npx expo start
npx expo lint
npx tsc --noEmit
npx expo-doctor
npm run test:security
```

## Documentation
- [Supabase Setup Guide](docs/SUPABASE_SETUP.md)
- [GitHub Security & Repository Guide](docs/GITHUB_SECURITY.md)
- [Security Hardening Guide](docs/SECURITY_HARDENING.md)
- [Backup & Recovery Plan](docs/BACKUP_AND_RECOVERY.md)
- [ANIFLIX Proprietary License Notice](ANIFLIX_LICENSE_NOTICE.md)
- [Third-Party Notices](THIRD_PARTY_NOTICES.md)

## Repository Notice
- Verified Git remote `origin`: `https://github.com/subratadas7/AniFlix.git` (intended visibility: **PUBLIC**; never commit secrets, `.env.local`, or personal information, and do not push or change remote URLs without explicit approval).
