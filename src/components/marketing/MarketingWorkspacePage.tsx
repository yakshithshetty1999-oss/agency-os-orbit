import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Activity, Bell, Megaphone } from "lucide-react";
import { Kpi, Panel, StatusBadge } from "@/components/app/ui-bits";
import { useDemo } from "@/lib/demo/store";
import { isOverdue, personalStats } from "@/lib/team/model";
import { fmtRoas, inr, roas } from "@/lib/format";
import { useMarketing } from "./useMarketing";
import { MarketingGate, MarketingHeader, NewTag, RedRow } from "./ui";

/** Role-aware employee dashboard: every card opens the matching filtered view. */
export function MarketingWorkspacePage() {
  const m = useMarketing();
  const d = m.data;
  const campaigns = useDemo((s) => s.campaigns);
  const t0 = m.today;

  const mine = useMemo(() => (d ? d.tasks.filter((t) => t.assignee_id === d.me.user_id) : []), [d]);
  const open = mine.filter((t) => !["Completed", "Cancelled", "Approved"].includes(t.status));
  const dueToday = open.filter((t) => t.deadline === t0);
  const upcoming = open.filter((t) => t.deadline && t.deadline > t0).sort((a, b) => a.deadline!.localeCompare(b.deadline!));
  const overdue = open.filter((t) => isOverdue(t, t0));
  const reviews = d ? d.tasks.filter((t) => t.reviewer_id === d.me.user_id && t.status === "Review") : [];
  const projects = d
    ? d.projects.filter((p) => !["Delivered", "Cancelled"].includes(p.status) && (p.owner_id === d.me.user_id || p.member_ids.includes(d.me.user_id) || mine.some((t) => t.project_id === p.id)))
    : [];
  const myCampaigns = campaigns.filter((c) => m.clientIds.includes(c.clientId));
  const spend = myCampaigns.reduce((a, c) => a + c.spend, 0);
  const revenue = myCampaigns.reduce((a, c) => a + c.revenue, 0);
  const unread = d ? d.notifications.filter((n) => !n.read) : [];
  const myInsights = m.insights.filter((i) => i.created_by === d?.me.user_id);
  const myReports = m.reports.filter((r) => r.created_by === d?.me.user_id);
  const stats = d ? personalStats(d.tasks, d.me.user_id, m.today) : null;

  if (!d) return <MarketingGate title="My Marketing Workspace" state={m.team.state} error={m.team.error} onRetry={() => void m.team.reload()}>{null}</MarketingGate>;

  const activity = [
    ...myInsights.map((i) => ({ at: i.created_at, title: `Insight · ${i.observation.slice(0, 60)}`, to: "/my-marketing/insights", search: { insight: i.id } })),
    ...myReports.map((r) => ({ at: r.updated_at, title: `Report · ${r.title}`, to: "/my-marketing/reviews", search: { report: r.id } })),
    ...d.tasks.filter((t) => t.assignee_id === d.me.user_id).map((t) => ({ at: t.updated_at, title: `Task · ${t.title}`, to: "/team-tasks", search: { task: t.id } })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8);

  return (
    <MarketingGate title="My Marketing Workspace" state={m.team.state} error={m.team.error} onRetry={() => void m.team.reload()}>
      <MarketingHeader
        title={`My Marketing Workspace · ${d.me.display_name}`}
        description={`${d.role.name} · ${d.me.department}. You see ${m.clientIds.length} client${m.clientIds.length === 1 ? "" : "s"} — the ones assigned to you or that you have work on.`}
        actions={
          <Link to="/my-marketing/insights" search={{ new: "1" }} className="inline-flex h-8 items-center gap-1 rounded-md bg-new px-3 text-xs font-medium text-destructive-foreground transition hover:bg-new/90">
            <NewTag className="border-destructive-foreground/40 bg-destructive-foreground/15 text-destructive-foreground" />
            New insight
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Assigned tasks" value={String(open.length)} to="/team-tasks" search={{ scope: "mine", view: "open" }} />
        <Kpi label="Due today" value={String(dueToday.length)} to="/team-tasks" search={{ scope: "mine", view: "upcoming" }} hint={dueToday.length ? "Finish these first" : "Nothing due today"} />
        <Kpi label="Upcoming deadlines" value={String(upcoming.length)} to="/team-tasks" search={{ scope: "mine", view: "upcoming" }} hint={upcoming[0]?.deadline ? `Next ${upcoming[0].deadline}` : "None scheduled"} />
        <Kpi label="Overdue tasks" value={String(overdue.length)} to="/team-tasks" search={{ scope: "mine", view: "overdue" }} hint={overdue.length ? "Needs attention" : "All on time"} />
        <Kpi label="Tasks in my review" value={String(reviews.length)} to="/team-tasks" search={{ scope: "review", view: "review" }} />
        <Kpi label="Assigned clients" value={String(m.clientIds.length)} to="/my-marketing/reports" search={{ client: m.clientIds[0] }} />
        <Kpi label="Active projects" value={String(projects.length)} to="/team-projects" search={{ status: "open" }} />
        <Kpi label="Completed this week" value={String(stats?.completedThisWeek ?? 0)} to="/team-tasks" search={{ scope: "mine", view: "completed-week" }} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="My tasks" description="Assigned to you and still open" action={<Link to="/team-tasks" search={{ scope: "mine", view: "open" }} className="text-xs text-primary">Open board</Link>}>
          {open.slice(0, 8).map((t) => <RedRow key={t.id} to="/team-tasks" search={{ task: t.id }} title={t.title} sub={`${t.status}${t.deadline ? ` · ${t.deadline}` : ""}`} danger={isOverdue(t, t0)} />)}
          {!open.length && <p className="text-xs text-muted-foreground">Nothing open — enjoy the calm.</p>}
        </Panel>

        <Panel title="My assigned clients" description="Only clients you are allowed to see">
          {m.clients.map((c) => <RedRow key={c.id} to="/my-marketing/reports" search={{ client: c.id }} title={c.name} sub={c.status} />)}
          {!m.clients.length && <p className="text-xs text-muted-foreground">No clients assigned yet.</p>}
        </Panel>

        <Panel title={<span className="flex items-center gap-1"><Megaphone className="size-4" />Recent marketing performance</span>} description="Sample data for your clients — not a live platform export">
          <div className="mb-2 flex items-baseline justify-between text-sm">
            <span className="text-muted-foreground">Spend</span>
            <span className="font-semibold tabular-nums">{inr(spend)}</span>
          </div>
          <div className="mb-2 flex items-baseline justify-between text-sm">
            <span className="text-muted-foreground">Attributed revenue</span>
            <span className="font-semibold tabular-nums">{inr(revenue)}</span>
          </div>
          <div className="mb-3 flex items-baseline justify-between text-sm">
            <span className="text-muted-foreground">Blended ROAS</span>
            <span className="font-semibold tabular-nums">{spend > 0 ? fmtRoas(roas(revenue, spend)) : "No data"}</span>
          </div>
          {myCampaigns.slice(0, 5).map((c) => <RedRow key={c.id} to="/my-marketing/reports" search={{ client: c.clientId, campaign: c.id }} title={c.name} sub={c.spend > 0 ? fmtRoas(roas(c.revenue, c.spend)) : "No data"} />)}
          {!myCampaigns.length && <p className="text-xs text-muted-foreground">No campaigns for your clients yet.</p>}
        </Panel>

        <Panel title={<span className="flex items-center gap-1"><Activity className="size-4" />My recent activity</span>} description="Insights, reports and tasks you touched">
          {activity.map((a, i) => <RedRow key={`${a.to}-${i}`} to={a.to} search={a.search} title={a.title} sub={new Date(a.at).toLocaleDateString("en-IN")} />)}
          {!activity.length && <p className="text-xs text-muted-foreground">Nothing yet — create your first insight.</p>}
        </Panel>

        <Panel title={<span className="flex items-center gap-1"><Bell className="size-4" />Notifications ({unread.length} new)</span>} description="Assignments, reviews and approvals">
          <div className="max-h-64 overflow-auto">
            {d.notifications.slice(0, 10).map((n) => (
              <a key={n.id} href={n.link ?? "#"} className={`block border-b py-1.5 text-xs last:border-0 ${n.read ? "text-muted-foreground" : ""}`}>
                <b>{n.title}</b> — {n.body}
                <br />
                <span className="text-[10px] text-muted-foreground">{new Date(n.created_at).toLocaleString("en-IN")}</span>
              </a>
            ))}
            {!d.notifications.length && <p className="text-xs text-muted-foreground">No notifications.</p>}
          </div>
        </Panel>

        <Panel title="My insights and reports" description="What you have recorded in this workspace">
          {myInsights.slice(0, 4).map((i) => <RedRow key={i.id} to="/my-marketing/insights" search={{ insight: i.id }} title={i.observation.slice(0, 48)} sub={i.status} />)}
          {myReports.slice(0, 4).map((r) => (
            <div key={r.id} className="flex items-center justify-between border-b py-1.5 text-sm last:border-0">
              <Link to="/my-marketing/reviews" search={{ report: r.id }} className="min-w-0 truncate transition hover:text-new">{r.title}</Link>
              <StatusBadge status={r.status} />
            </div>
          ))}
          {!myInsights.length && !myReports.length && <p className="text-xs text-muted-foreground">No insights or reports recorded yet.</p>}
        </Panel>
      </div>
    </MarketingGate>
  );
}
