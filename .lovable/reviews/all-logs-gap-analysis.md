# All Logs gap analysis

## What already works
- Agency OS All Logs supports search, user/action filtering, message entries and automatic refresh.
- Agency tasks, projects, team members, roles, marketing insights and report submissions have database logging triggers.
- Task activity, internal team messages, task files and AI conversation records are persisted.
- Brand OS All Logs supports local search, filtering and CSV export.

## What captures events correctly now
- Task and project changes have backend records.
- Task reviews, assignments, files and internal comments have dedicated task history.
- Marketing review workflows have database guards and history.
- AI prompt and response records exist in per-user conversation tables.

## Frontend/demo-only tracking
- Communication Hub and Agency meetings use the browser demo store.
- Brand OS workspace activity and messages use browser-local stores.
- AI action-history panels use separate local assistant logs.
- Current All Logs pages merge several sources in the browser rather than querying a shared event stream.

## Missing capabilities
- Central event schema and consistent metadata.
- Real summary cards and chronological grouping.
- Complete filters, sorting, pagination and reset controls.
- Activity detail drawer and original-record links.
- Separate operational timeline and append-only audit view.
- Backend follow-up, meeting, client-message, AI-action, export, finance and system events.
- Contextual timelines driven by the same central records.

## Backend persistence required
- Client communications and meetings need real records before they can survive logout/login across devices.
- CRM activity permissions need agency/client scoping for shared audit visibility.
- Brand OS needs backend workspace membership before brand-wide activity permissions can be enforced.
- Existing real history can be adapted/backfilled; demo records must not become real audit metrics.

## Permission and reliability fixes
- Brand and Agency event visibility must remain isolated through backend policies.
- Exports, search, direct URLs and original-record links need the same permission checks as the timeline.
- Event metadata must exclude secrets, full message content and full AI prompts/responses.
- The current team-change logger catches and hides all logging errors; important audit writes must instead fail reliably with the business transaction.
