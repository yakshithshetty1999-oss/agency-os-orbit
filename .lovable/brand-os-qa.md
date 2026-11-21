# Brand OS verification

- Brand OS is added at `/brand` and `/brand/dashboard`, with all requested navigation destinations and old Brand Portal URL compatibility.
- Agency OS app shell, agency routes, demo state, shared UI and existing data remain unchanged. The root chooses the appropriate shell by URL. A new additive formatting helper calculates brand marketing contribution.
- Personal identity and profiles use Lovable Cloud. Email, Google and Lovable sign-in providers are enabled. Signup creates private profiles. Email confirmation remains enabled.
- Brand workspaces, team roles, agency relationships, grants, reports, approvals, messages, payments, AI and subscription choices are explicitly local demo workflows. No production sharing/permission enforcement or live agency API is claimed.
- External integrations remain disconnected. File uploads save local demo file metadata; logos save in the browser. PDF reports and invoices download actual generated files.
- 27 tests passed. All primary brand URLs and compatibility pages rendered. 14 Agency OS routes passed regression checks. 17 Brand OS pages were checked at mobile and tablet widths. Desktop and dark mode were visually checked.
- Approval audit, comments, PDF download, persistent messages, invoice recording, agency acceptance, explicit agency grants, assistant approval requests, demo subscription changes, workspace creation/switching, channel filtering and role restrictions were exercised through the UI.
- A signed-in temporary account saved and reread a Cloud personal profile; RLS returned only its own profile. After sign-out, anonymous profile reads were denied. Database linter reported no findings.
- Hosted password update returned an internal auth service error with a server panic. Password-change, recovery and password-login end-to-end checks remain unverified; no auth setting was weakened to bypass this. Social-login provider round trips and email delivery were not browser-verified.

## Production integration boundary

Replace the typed demo API with authenticated workspace APIs backed by membership and separate role rows, explicit agency-resource grants, immutable audit records and scoped file storage. Never use the demo role selector as server authority. Account login alone does not make a local demo workspace a shared production workspace.