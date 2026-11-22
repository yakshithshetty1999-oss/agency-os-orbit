# Complete All Logs System — Agency OS + Brand OS

## Gap analysis

### Already working
- Agency OS All Logs has search, person/action filters, newest-first records, communication entries and automatic refresh.
- Agency tasks, projects, memberships, roles, marketing insights and report submissions have database history triggers.
- Tasks also have their own activity history; internal messages, files and AI conversations have real backend records.
- Brand OS All Logs has search, filters and CSV export.

### Demo-only or fragmented
- Agency Communication Hub messages and meetings are browser-local demo records, not shared backend activity.
- Brand OS workspaces, messages, meetings and logs are browser-local; there is no backend brand membership model for agency-wide or brand-wide audit visibility.
- AI conversations are persisted, but AI action history is separate and is not linked into All Logs.
- CRM tables exist, but their current own-user permissions do not provide agency/client-scoped audit visibility.
- The current All Logs pages combine sources in the browser instead of reading one central event stream.

### Missing from the specification
- Real summary cards, chronological groups, complete category/advanced filters, sorting and pagination.
- Activity detail drawer and authorised links back to original records.
- Separate operational Activity Timeline and append-only Audit Logs.
- Backend capture for follow-ups, meetings, client messages, AI events, exports, documents, finance and system events.
- Contextual timelines on client, employee, project and AI screens.
- Full event metadata, correlation IDs and duplicate prevention.

### Reliability and privacy fixes required
- The existing team-change logging function suppresses logging errors, so a business update can succeed while its log is silently lost.
- New event metadata must reference messages and AI conversations without copying complete contents, prompts or responses.
- Brand-wide audit visibility requires real backend workspace membership before it can be enforced safely.

## Implementation phases

### Phase 1 — Central event infrastructure
- Add a central append-only event table with tenant/product scope, actor and role, category/type, entity references, client/project/task/conversation links, source, UTC timestamp, status, correlation ID and safe metadata.
- Add indexes, row-level permissions and a uniqueness key for source record + event type to prevent duplicates.
- Preserve existing tables and workflows; adapt current triggers and historical real records without treating demo rows as real activity.
- Add backend brand workspace/membership records needed for authorised Brand OS event access.
- Make important logging transactional and remove silent error suppression.

### Phase 2 — Team, CRM, communication and calendar
- Connect existing task, project, review, file, role and internal-message history to the central stream.
- Persist Communication Hub messages and meetings through the existing screens, then log references to the original records.
- Connect CRM contacts, leads, calls and follow-ups with agency/client-aware access.
- Capture assignment, status, completion, scheduling, rescheduling, cancellation and follow-up outcomes.

### Phase 3 — AI, marketing, documents, finance and system events
- Link AI prompt/response events and confirmed action outcomes to existing conversation/message records without copying their full content.
- Connect marketing insights, reports, exports, approvals, knowledge documents, imports and integration results.
- Add finance, subscription, automation, security and permission events where those modules have real records; keep disconnected/demo actions explicitly labelled.

### Phase 4 — Unified All Logs experience
- Build clickable real-count summary cards and Today/Yesterday/This week/Earlier timeline groups.
- Add category, user, role, client, project, task, date, module, event type, status and product filters.
- Add newest/oldest sorting, pagination, reset/clear controls and authorised CSV export.
- Add an activity detail drawer with safe metadata and permission-checked links to original records.
- Reuse the same event query for client, employee, project and AI contextual timelines.

### Phase 5 — Activity versus Audit Logs
- Provide separate Activity Timeline and Audit Logs views.
- Keep page visits out of business-change audit records.
- Show previous/new values only for authorised audit fields; keep audit entries append-only for ordinary users.
- Verify search, direct links, contextual timelines and exports all enforce the same permissions.

### Phase 6 — Acceptance verification
- Test task updates, client messages, follow-ups, meetings, AI interactions, report exports, approvals and permission changes.
- Verify original-record links, filters, sorting, pagination and CSV results.
- Verify persistence after logout/login, duplicate prevention and Agency/Brand isolation.
- Run existing tests plus focused event/permission tests and signed-in browser checks for both products.

## Technical approach
- Use Lovable Cloud backend tables, triggers and authenticated server functions for important events; frontend tracking remains supplementary.
- Do not create a parallel application or replace working modules.
- Do not use sample data in real summary counts or claim a category is complete before it is persisted and tested.
- Deliver in reviewable phases so existing All Logs functionality remains available throughout.
