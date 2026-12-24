# Roadmap — OR-E public website
- [x] Remove repeated operating-flow and audience sections from Product; preserve About
- [x] Add top-left Back navigation to Sign In and Account Setup
- [x] Verify Back navigation, public content and phone layouts; run regression tests (478 passed; Windows handoff and physical-device QA unavailable)
- [x] Add shared Product, About and Contact Developer navigation with an accessible module dropdown
- [x] Build the Product, About and Contact Developer public pages from the approved content
- [x] Add the public navigation to Sign In without changing authentication or Account Setup behaviour
- [x] Verify public routes, contact destinations, dropdown interactions and responsive web layouts
- [x] Run targeted and full tests, review the diff and record QA limitations (Windows handoff unavailable; physical iPhone and real sign-in/submission not tested)

# Roadmap — OR-E authentication UI redesign
- [x] Inspect existing Login, Account Setup, logo assets and preserved form behaviour
- [x] Apply the supplied monochrome OR-E design to the existing Login page only
- [x] Apply the supplied monochrome OR-E design to the existing Account Setup page only
- [x] Verify sign-in, recovery, request navigation, waitlist submission and WhatsApp behaviour
- [x] Review laptop and mobile layouts, run tests and record QA limitations

# Roadmap — Brand OS Personal AI Assistant (Product C)
- [x] Assistant engine (plans, risk, goals, alerts, retrieval, context) + tests
- [x] Conversations saved to the signed-in user's account (per workspace)
- [x] Live AI chat with action confirmation cards
- [x] Home, Intelligence, Knowledge Base, Tasks, Goals, Alerts, History, Settings pages
- [x] Navigation group + floating assistant button
- [x] Verify end-to-end signed in

# Roadmap — Agency OS Personal AI Assistant
- [x] Agency engine (multi-client context, client isolation, alerts, goals, gates) + tests
- [x] Agency AI chat with client selector, saved per account
- [x] AI Home, Marketing/Client/Creative intelligence, Knowledge, Tasks, Communication, Goals, Alerts, History, Settings
- [x] Nav + floating button; verify signed in

# Roadmap — Brand OS naming cleanup
- [x] Remove the redundant Brand Portal header button and unify visible labels under Brand OS
- [x] Verify product switching and desktop/mobile headers

# Roadmap — Import Data consolidation
- [x] Move Import History inside Import Data and remove its separate navigation entry
- [x] Verify the combined page and existing history access

# Roadmap — Assistant entry-point cleanup
- [x] Move both floating assistant buttons into the product headers
- [x] Verify assistant access and unobstructed dashboard controls on desktop and mobile

# Roadmap — Agency sidebar scrolling
- [x] Keep Agency OS sidebar scrolling independent and hide its scrollbar
- [x] Verify sidebar and main-page scrolling on desktop and mobile

# Roadmap — Interactive Agency dashboards
- [x] Inventory every actionable widget on Agency Dashboard, My Workspace, and Team Dashboard
- [x] Map each widget to an existing route and matching filter
- [x] Add accessible click behavior without changing dashboard design
- [x] Verify counts, filters, browser navigation, and desktop/mobile interactions

# Roadmap — Brand OS clickable pages
- [x] Audit dashboard and category controls for inactive or missing data destinations
- [x] Connect cards and record options to scoped data views without changing permissions
- [x] Verify Brand OS interactions on desktop and mobile

# Roadmap — CRM OS Part 2 authentication
- [ ] Add unified CRM OS sign-in, validation, password visibility and recovery
- [ ] Centralise persistent session handling and protect every CRM page
- [ ] Enforce separate Agency and Brand memberships and product switching
- [ ] Preserve demo accounts, profiles and role rules; isolate Brand demo data per account
- [ ] Verify authentication, workspace access, desktop/mobile QA, tests and production build

# Roadmap — Current fixes
- [x] Restrict demo Brand OS access and product switching to Agency Owner only
- [ ] Verify Owner switching and Manager denial on desktop and mobile (blocked: demo sign-in controls are retired)
- [x] Match the Brand OS header layout and controls to Agency OS and verify both products
- [x] Remove red from Agency OS page headers only
- [x] Restore visible labelled demo entries in Agency OS All Logs and verify the page
- [x] Remove the Workspace Brand OS header text and verify the product switcher remains
- [x] Change red Agency OS sidebar category names to normal light/dark menu text
- [x] Include Communication Hub messages in Agency OS and Brand OS All Logs with a Message filter
- [x] Auto-refresh Agency OS All Logs so new announcements appear without manual refresh

# Roadmap — My Marketing Workspace
- [x] Build role-based workspace, reporting centre, insights and review screens under /my-marketing
- [x] Store insights and report submissions in the backend with per-client access rules
- [x] Enforce review workflow in the database: no self-approval, submitted work locked, approved-only sharing
- [x] Mark every new screen, menu entry and control in red so the changes are easy to spot
- [x] Verify submit, approve, share and the no-self-approval guard in the preview

# Roadmap — Secure team invitations
- [x] Replace email-based acceptance with hashed, single-use, seven-day invitation tokens
- [x] Remove direct membership inserts and invitation-by-email access paths
- [x] Verify invitation creation, wrong-email/invalid-token rejection and transactional rollback
- [ ] Verify successful acceptance after the pre-existing All Logs trigger supplies an event ID (currently rolls back every new membership)

# Roadmap — Complete All Logs system
- [x] Audit existing Agency OS and Brand OS activity capture, persistence and permissions
- [ ] Phase 1: central backend event schema and append-only audit logging
- [ ] Phase 2: team, CRM, communication, follow-up and meeting events
- [ ] Phase 3: AI, marketing, document, finance and system events
- [ ] Phase 4: unified dashboard, filters, detail drawer and contextual timelines
- [ ] Phase 5: audit view, privacy, exports and permission verification
- [ ] Phase 6: end-to-end acceptance tests for both products

# Roadmap — Isolated role-based demo accounts
- [x] Add demo tenant isolation and safe provisioning controls
- [x] Create six working demo identities with separate agency roles and display names
- [x] Add Agency login, role choices, session-driven navigation and sign-out
- [x] Seed fictional projects, tasks, reports and notifications
- [ ] Verify task updates, approvals and per-role database permissions as each role (sign-in, dashboards, page blocks and sign-out verified)

# Roadmap — Mobile authentication fit
- [x] Keep desktop Sign In unchanged and show only its form on compact screens
- [x] Compact Request Access spacing and preserve Back and safe areas
- [x] Run one focused browser layout check and review build errors

# Roadmap — Side menu position memory
- [x] Remember separate Agency OS and Brand OS menu positions through refreshes and remounts
- [x] Keep active links visible on new navigation and restore the phone menu when reopened
- [x] Run focused tests and signed-in browser checks; review existing build failures

# Roadmap — Workspace continuity and faster loading
- [x] Remember tabs, filters and interrupted form edits during refreshes
- [x] Avoid workspace teardown on same-user Chrome focus sign-in events
- [x] Overlap demo access lookup and keep Brand hydration keyed to the person
- [x] Share cached team and marketing requests across page visits
- [x] Focused continuity/cache tests and signed-in browser checks
- [x] Clear the Brand OS typecheck blockers and reconcile affected test fixtures
- [x] Final verification: 1,084 tests passed; production build passed
- Windows QA handoff automation and physical iPhone checks are unavailable in this environment; no artifacts were written to the external Windows folder.
