# My Marketing Workspace — Agency OS (built, marked in red)

## What you'll see

A new **My Marketing Workspace** area in Agency OS. Every new or changed part is marked in **red** (red "NEW" chips, red sidebar dots, red section borders) so you can spot exactly what was added.

## Pages (all new, all red-marked)

1. **My Marketing Workspace** (`/my-marketing`) — role-aware dashboard
   - Clickable KPI cards: Assigned Tasks, Tasks Due Today, Upcoming Deadlines, Overdue Tasks, Tasks In Review, Assigned Clients, Active Projects
   - Panels: My Tasks, My Assigned Clients, Recent Marketing Performance, My Recent Activity
2. **Marketing Reporting Centre** (`/my-marketing/reports`)
   - Meta Ads hierarchy: account → campaign → ad set → ad, with Spend, Impressions, Reach, Frequency, CPM, Link Clicks, CTR, CPC, LPV, ATC, Initiate Checkout, Purchases, Purchase Conversion Value, CPA, ROAS
   - Google Ads and GA4 tabs
   - Date range, previous-period comparison, filters, trends, breakdowns, CSV export
   - Shows the real connection state — never invents live numbers; sample data is labelled
3. **Insights & Recommendations** (`/my-marketing/insights`)
   - Full field set (client, channel, campaign, observation, KPI, evidence, recommended action, expected outcome, priority), draft → submit for review → feedback → approve
4. **Report Reviews** (`/my-marketing/reviews`)
   - Reviewer queue: approve or request revisions; only approved reports can be shared with Brand OS; sharing is recorded with who and when

## Rules enforced

- Employees see only assigned clients; owners/managers see all
- No self-approval of your own submission
- ROAS is never shown when there is no data
- Brand OS only ever receives approved reports — no internal notes, costs or other clients
- New granular permissions: `reports.view_all`, `reports.export`, `insights.approve`, `brand.share_report`

## Technical details

- New backend tables `marketing_insights` and `marketing_report_submissions` with row-level security scoped to agency membership and client assignment; DB triggers notify reviewers and record history
- Pure workflow rules in `src/lib/marketing/model.ts` with tests
- Reuses existing auth, roles, clients, tasks and notifications — no duplicate systems
- Red marking uses the existing `--new` token so it matches the rest of the app
