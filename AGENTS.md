
<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Agency OS architecture
- Demo state lives in one persisted zustand store (`src/lib/demo/store.ts`) seeded after sign-in from server-only `src/lib/demo/seed.server.ts` (and `src/lib/brand/seed.server.ts`) via `seed.functions.ts`, so sample records never ship in the public bundle; `data.ts` keeps only types and constants; pages read/write only through it so a real backend can replace it later.
- Brand Portal pages under `/brand/*` must read data only via `useBrand()` (`src/components/app/brand.ts`), which scopes to one client and strips internal notes, costs and drafts.
- Money/metric formulas (ROAS, contribution, margin) live in `src/lib/format.ts` with tests; never inline them in pages.
- Shared UI building blocks are in `src/components/app/`; route files export only `Route`.
- Import Data owns overview and history tabs; the existing history URL opens that combined page on history, preserving bookmarked and session-return links.

## Brand OS architecture
- Product B uses an isolated persisted Zustand store and typed demo API in `src/lib/brand/`; never change Product A records to satisfy Product B, because its existing data and workflows must remain intact.
- New Brand OS pages read active-workspace data only through `src/components/brand/useBrand.ts`; workspace switching scopes all collections and no private agency record is imported.
- The root selects BrandShell only for `/brand` URLs; old Brand Portal URLs remain available as compatibility pages and Agency OS keeps AppShell.
- Brand demo role checks are UI previews, not security; a production API must validate membership, separate role grants and agency-specific sharing on every request.
- Brand analytical formulas and deterministic sample series live in `src/lib/brand/analytics.ts`, with money formulas in `src/lib/format.ts`, so filtered charts and KPI totals are consistent.
- Brand route wrappers export only Route with unique Brand OS metadata; domain pages and reusable controls live in `src/components/brand/`.
- Real Brand OS identity and own-user profiles use Cloud Auth and `public.profiles` with signup-trigger creation and own-row policies; workspace/team/billing previews remain isolated local demo state, so no client role grants real privileges.
- One BrandAccountProvider owns the auth listener and recovery state; account profile queries use the authenticated browser client and RLS, never the privileged client.
- Brand drill-down search scopes record/agency filters through useBrand; shared detail dialogs keep data accessible without widening permissions.

## Brand OS AI Assistant (Product C)
- Assistant logic (plan gates, action risk, goals, alert rules, retrieval, role-scoped context) lives in pure `src/lib/assistant/engine.ts` with tests, so a server service can reuse it unchanged.
- Model calls run only in `assistant.server.ts` behind the signed-in `askAssistant` server function; the AI proposes actions as structured output and never executes — the UI runs them only after user confirmation and records each outcome.
- Conversations are stored per user in `assistant_threads`/`assistant_messages` with own-row RLS, scoped by workspace id; tasks, goals, documents, memory, rules and settings stay in the per-workspace local store until Brand OS workspaces move to the backend.
- Demo context is built client-side from role-scoped workspace data; production must build it server-side after verifying workspace membership.

## Agency OS AI Assistant (Product C)
- Agency assistant logic (client access scoping, client health, alerts, plan gates, context, message-based scope via `detectAgencyScope`) lives in pure `src/lib/agency-assistant/engine.ts` with tests; the chat context includes only clients the acting team member is assigned to.
- It reuses the per-user `assistant_threads` tables (workspace id `agency-os`) and writes confirmed tasks, meetings, approvals and portal messages into the existing Agency OS demo store; ad-platform changes are never applied while no ad account is connected.
- Agency OS has one unified assistant screen at `/ai` (threads via `?t=`); specialised capabilities are orchestrated internally, never as user-selectable agents. Attachments go to the private `assistant-uploads` bucket under the user's id folder; voice uses server-side transcription/speech in `voice.server.ts`.
- CRM Import Centre: pure rules in `src/lib/imports/engine.ts` (tested); sessions/files/row-level provenance in `import_sessions`/`import_files`/`import_records` (unique file+row key makes retries idempotent); originals in the private `crm-imports` bucket under the user's id. Contacts, leads and activities are backend tables; imported clients and tasks go into the existing demo store until those modules move to the backend. Updates only fill empty fields.
- Agency Knowledge Library RAG: files in private `agency-knowledge` bucket, sections + 3072-dim embeddings in `kb_documents`/`kb_chunks` (own-row RLS, cascade delete); text is extracted in the browser (pdfjs per page), chunked/embedded/OCR'd server-side in `src/lib/knowledge/rag.server.ts`, and retrieved inside the signed-in assistant server function via `match_kb_chunks` (auth.uid()-scoped) so the assistant only ever sees the caller's own agency knowledge; Brand OS never queries these tables.
- Navigation is product-specific: Agency OS menu lives only in `src/components/app/nav.ts` (`agencyNav`), Brand OS menu only in `src/lib/brand/nav.ts` (`brandNavigation`, with per-item permissions and `soon` for unbuilt modules); BrandShell blocks direct URLs via `brandRoutePermission`. Tests in `src/lib/brand/nav.test.ts` keep the menus from mixing.
- Team workspace (real backend): agencies/agency_members/agency_roles (custom roles = permission arrays) with `team_has_perm`/`team_can_see_task` security-definer helpers; team_tasks/projects/milestones/messages/files/activity/notifications/leave are RLS-scoped (employees see only tasks they're assigned/reviewing/created; `tasks.view_all` sees all). Review authority, completion-after-approval, versions, audit log and notifications are enforced by DB triggers, not the UI. Team invitations use hashed single-use seven-day tokens; only `accept_invitation` or `team_create_agency` may insert memberships. Pure workflow rules in `src/lib/team/model.ts` (tested); assistant gets RLS-scoped team context from `src/lib/team/context.server.ts`. New UI added in this phase is marked with the red `--new` token.

## My Marketing Workspace (Agency OS)
- Marketing workflow rules (metric null guards, edit/approve transitions, client scoping) live in pure `src/lib/marketing/model.ts` with tests; pages read workspace data only through `src/components/marketing/useMarketing.ts`, and approval, reviewer reassignment, submitted-content locking and approved-only brand sharing are enforced by the `marketing_insight_guard`/`marketing_report_guard` DB triggers, not the UI, because the app must never be able to approve its own work.

## Shared role-based demo accounts
- Demo identities are registered in protected `demo_accounts`; restrictive tenant policies and membership triggers enforce isolation independently of frontend role choices.
- Public demo sign-in was retired in Phase 1: sign-in always uses the user's own Cloud email and password. Only the environment provisioner may create identities (with an unguessable password that is never shared), and SQL seeds the workspace.
- `DemoAccessProvider` swaps the existing demo store into per-account storage with writes suspended during identity changes, preserving the original workspace; role routes share tested rules in `demo-access/model.ts`.
- Shared demo accounts cannot call paid AI, voice or document-processing functions; `requireNonDemoAccount` checks the protected registration before any paid request.

## OR-E account setup and waitlist (Phase 2 and Phase 2.1)
- One central Account Setup page (`/account-setup`, `src/components/waitlist/AccountSetupPage.tsx`) is the only new-user path. It is a waitlist application, never a registration form: submitting it creates no Auth user, password, session, profile, agency, brand workspace or membership.
- Pure waitlist rules (approved options, validation, email normalisation, WhatsApp link, status transitions) live in `src/lib/waitlist/model.ts` with tests. Phase 2.1 splits the security rules into focused modules: `src/lib/waitlist/audit.ts` (audit events), `src/lib/waitlist/authorization.ts` (platform administrator gate), `src/lib/waitlist/identity.ts` (complete Auth identity lookup), `src/lib/waitlist/provisioning.ts` (cross-tenant approval validation) and `src/lib/waitlist/service.ts` (the workflow, tested against injected storage). `src/lib/waitlist/functions.ts` only wires that workflow to Supabase.
- Anonymous submission runs through `public.submit_access_request` (SECURITY DEFINER, migration 0030), which validates every field, rate limits the address, the connection and the queue, and returns a generic acknowledgement: a repeated submission for an address that is already pending is indistinguishable from a first submission, so an applicant never learns whether an account exists or whether somebody else applied with that address.
- Reading and reviewing applications is platform-level, not tenant-level: `public.platform_admins` lists the OR-E platform administrators and `public.is_platform_admin()` is the only authorisation used by RLS and by every server function. Agency ownership never grants access to another applicant's data. The table has no grant for anon or authenticated, so only the database owner and the server-side service role can read or write it; the first administrator is added by the documented one-time bootstrap in `drizzle/migrations/BOOTSTRAP_platform_admin.sql` (not a migration, not journaled, not executed). Until that bootstrap runs the console fails closed.
- The waitlist tables have no direct client write policy and no INSERT/UPDATE/DELETE grant for anon or authenticated: submissions go through the RPC, review and audit writes go through the server functions. Audit rows are written to `access_request_events` with a closed `event_type` set (`request_submitted`, `request_approved`, `request_rejected`, `request_kept_pending`, `admin_note_updated`, `account_provisioned`).
- Approval provisions access. A new applicant receives a Supabase account invitation and sets their own password: no shared default password and no invitation token leaves the server. An existing Auth user keeps their credentials and only receives the approved membership. The identity lookup walks the whole Auth user list and fails closed when the answer is uncertain, so an existing user is never mistaken for a new applicant. Approval is idempotent: the status guard, the membership upserts and the resolved-identity cache together make a retry safe.
- Brand OS self-registration was retired: `/brand/register` redirects to `/account-setup`, the Brand auth page has no register mode, and a signed-in identity without an approved membership is sent to Account Setup instead of a workspace.

## Permanent development workflow and QA handoff

For each user-approved development phase:

1. Read the relevant project context and phase requirements.
2. Inspect the relevant existing code before editing.
3. Identify dependencies and architectural risks.
4. Implement only the approved scope and preserve existing functionality and completed work.
5. Run appropriate targeted tests, the existing test suite, and a production build when relevant.
6. Review the Git diff, whitespace, status, and unexpected file changes.
7. Produce a complete implementation and QA report. Report failures accurately; never claim an unrun check passed.
8. Save reports, logs, and available screenshots to the external QA handoff directory described below.
9. Stop after reporting the result and wait for human review before beginning another phase.

### External QA handoff directory

Use `C:\Users\yaaks\Downloads\CRM-OS\qa-handoff` with these folders:

- `templates` — reusable report templates.
- `active` — current phase reports and artifacts.
- `completed` — reviewed and approved phase artifacts.

Use the existing report template at `C:\Users\yaaks\Downloads\CRM-OS\qa-handoff\templates\QA-REPORT-TEMPLATE.md`. For each phase, create a dedicated folder under `active` while work is in progress. Generate `implementation-report.md`, `test-results.txt`, `build-results.txt`, `git-diff-summary.txt`, and a `screenshots` folder when screenshots can actually be captured. Fill every applicable template section; label unavailable checks `NOT TESTED` rather than `PASS`.

Do not move a phase to `completed` or call it approved until the user has reviewed and approved it. If the stated handoff directory or template is unavailable, report that limitation rather than fabricating artifacts or silently substituting a location.

### Required QA report contents

Report exact files changed; implemented and incomplete features; business logic preserved or changed; targeted and full test results; production build results; lint results when relevant; Git branch, status, and diff summary; new and pre-existing failures separately; architectural dependencies and risks; and available desktop, tablet, and mobile screenshots. Do not fabricate screenshots, test results, or physical-device verification.

### Responsive and iOS review

For relevant UI changes, review desktop, tablet, and mobile layouts, including 320px, 375px, 417px, and larger widths where applicable. Check top status bar, Dynamic Island/notch, bottom home indicator, left/right safe-area insets, portrait and landscape layouts, sticky headers, drawers, dialogs, sheets, floating controls, and independent scrolling. Preserve existing `env(safe-area-inset-*)` handling and `viewport-fit=cover`. Browser emulation is not physical iPhone QA. Do not change Capacitor native configuration without explicit user approval.

### Project protection rules

- Never read, inspect, modify, stage, or delete `response.html`.
- Never commit, push, merge, publish, or deploy without explicit user approval.
- Never make the private repository or application public.
- Do not install packages unless explicitly approved.
- Do not modify authentication, Supabase, RLS, permissions, or integrations unless the approved task requires it.
- Do not invent data, metrics, or business rules.
- Do not change unrelated files or run repository-wide formatting without approval.
- Preserve existing uncommitted user work.
- Use `npm.cmd` in PowerShell where necessary.

At the end of each phase, generate the QA report from the existing template, save available logs and screenshots to the handoff folder, summarize the result in the Codex conversation, and state exactly one status: `PASS`, `FIX REQUIRED`, or `BLOCKED`. Wait for the user's review and approval before proceeding to another phase.

## Automated QA Handoff Workflow

After each approved implementation phase:

1. Finish only the approved implementation scope.
2. Review the source changes and Git diff.
3. Run the complete QA workflow in PowerShell:
   `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Users\yaaks\Downloads\CRM-OS\qa-handoff\scripts\complete-qa.ps1" -Phase "PHASE-NAME"`
4. Check that the QA logs and report folder were generated.
5. Complete `implementation-report.md` using the external QA template.
6. Include exact files changed, implementation details, test results, build results, Git status, risks, and incomplete work.
7. Save actual screenshots when browser screenshot capture is available. Never invent screenshots.
8. Mark physical iPhone QA as `NOT TESTED` unless it was physically performed.
9. Summarize the handoff folder path and results in the Codex response.
10. Stop for user and ChatGPT review before starting another phase.

### Automation location

Use `C:\Users\yaaks\Downloads\CRM-OS\qa-handoff` for generated reports and logs. Available scripts:

- `scripts\start-crm.ps1`
- `scripts\run-qa.ps1`
- `scripts\prepare-handoff.ps1`
- `scripts\complete-qa.ps1`

### Automation safety

- Never automatically commit, push, merge, or deploy.
- Never stage files.
- Never inspect, read, modify, or delete `response.html`.
- Preserve existing user changes and previous phase work.
- Do not run repository-wide formatting.
- Do not install packages or change application configuration.
- Use the external QA directory only for generated reports and logs.
- Do not report `PASS` if tests or the build fail.
- Separate existing failures from newly introduced failures.

## Workspace roles (CRM OS Part 1)
- Brand OS has exactly two roles (Brand Owner, Brand Manager); retired names in saved data map to Brand Manager via `normalizeBrandRole`, never Owner, so stale data cannot escalate.
- Agency Admin and SEO Specialist are retired from active options; their demo accounts and history are kept but `isActiveDemoSlug` excludes them. Public demo sign-in is retired, so sign-in always uses the user's own Cloud email and password. Communication Hub and the AI Assistant are member-shared pages; Agency Owner opens every Agency OS page.
