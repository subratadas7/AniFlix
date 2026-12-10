# ANIFLIX GitHub Repository & Security Hardening Guide

## 1. Repository Visibility
- **Configured repository (`subratadas7/AniFlix`) visibility: PUBLIC** (do not change repository visibility automatically).
- Because the repository is public, never commit `.env.local`, API keys, service role keys, private certificates, local databases, personal data, or private machine paths.
- Never force-push or bypass GitHub push protection if a secret warning appears.

## 2. GitHub Security Features & Plan Availability
GitHub feature availability varies by plan and repository visibility:
- **Dependabot alerts & Dependabot security updates**: Available on public repositories (configured in `.github/dependabot.yml`).
- **Secret scanning & Push protection**: Available on **public repositories** to detect leaked credentials and block accidental secret pushes before commits reach `origin`.
- **Code scanning (CodeQL)**: Available for public repositories to scan TypeScript/JavaScript workflows alongside CI checks.
- **Branch protection rules (`main`)**: Recommended once ready for team collaboration (exact ruleset options vary by GitHub plan):
  - Require pull request before merging.
  - Require status checks to pass (`Lint, Typecheck, Security Tests & Web Export` in `.github/workflows/security-ci.yml`).
  - Block force pushes and branch deletions on `main`.

## 3. Pre-Push Verification & Remote Commands (Do Not Execute Until Approved)
Current verified remote:
- `origin`: `https://github.com/subratadas7/AniFlix.git` (`main` currently points to `dd6bb23 first commit`).

When you explicitly approve committing and pushing:
```bash
# 1. Confirm no .env or secret files appear in untracked/staged output
git status

# 2. Stage project files
git add .

# 3. Review diff carefully before committing
git diff --cached --stat

# 4. Create commit and push to main (no force push)
git commit -m "feat: ANIFLIX API engine, Supabase architecture, security hardening & legal center"
git push origin main
```
