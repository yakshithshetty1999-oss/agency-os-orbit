# CRM OS Part 2 — Unified authentication

## What will change
- Add one CRM OS sign-in screen for Agency OS and Brand OS, with email/password validation, show/hide password, loading and clear errors, password recovery, and the existing active demo-role buttons.
- Require a valid session before any CRM page is shown. Keep sign-in, registration, forgotten-password and recovery pages public; preserve invitation acceptance after sign-in.
- Use one shared session provider for both products, including reload restoration, token refresh, multi-tab sign-in/sign-out, cache clearing and safe post-logout redirects.
- Validate Agency and Brand memberships separately. Send users to an authorised home, show a clear no-access state, and limit the product switcher to workspaces they belong to.
- Preserve existing Agency role rules, Brand Owner/Brand Manager rules, demo accounts, profile data and all current product pages.
- Keep Brand demo workspaces separate per signed-in account. During Brand onboarding, save the demo workspace and its Brand Owner membership to the existing backend tables before opening it.
- Reuse the existing recovery flow with unified CRM OS navigation; do not add registration to Agency OS.

## Existing architecture and necessary database change
- Existing `profiles`, `agency_members`, `agency_roles`, `brand_workspaces`, `brand_members` and `demo_accounts` records will be reused. No new tables, role storage, packages or authentication provider are needed.
- Existing protected server functions already require authenticated sessions; existing table policies remain the data-security boundary.
- One small migration is necessary because new Brand accounts currently cannot create their first backend workspace: allow an authenticated user to insert only a demo workspace owned by themselves. The existing membership policy then lets that owner create their own Brand Owner membership. No existing policies or saved records will be weakened or changed.

## Validation
- Add focused tests for public auth routes, authorised home selection, product access and membership isolation.
- Test missing/invalid credentials, demo login, session reload, direct URL blocking, product switching, sign-out and recovery UI in desktop and iPhone-sized browser viewports.
- Check backend membership reads and the new workspace-owner insert rule without exposing other workspaces.
- Run the relevant test suite and production build, then report changed files, test/build results, git diff summary and any remaining limitations. Physical iPhone testing will be marked NOT TESTED.
