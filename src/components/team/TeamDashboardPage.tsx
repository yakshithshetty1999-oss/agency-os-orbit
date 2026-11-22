import { Link } from "@tanstack/react-router";
import { Bar, Kpi, Panel, StatusBadge } from "@/components/app/ui-bits";
import { isOverdue, personalStats, projectProgress, workload } from "@/lib/team/model";
import { useTeam, today, weekStart } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";

export function TeamDashboardPage() {
  const team = useTeam(); const d = team.data; const t0 = today();
  if (!d) return <TeamGate team={team} title="Team Dashboard">{null}</TeamGate>;
  const manager = team.can("dashboard.view");
  const members = manager ? d.members : d.members.filter((m) => m.user_id === d.me.user_id);
  const tasks = manager ? d.tasks : d.tasks.filter((t) => t.assignee_id === d.me.user_id);
  const wl = workload(tasks, members);
  const overdue = tasks.filter((t) => isOverdue(t, t0));
  const pending = tasks.filter((t) => t.status === "Review");
  const upcoming = tasks.filter((t) => t.deadline && t.deadline >= t0 && !["Completed", "Cancelled"].includes(t.status)).sort((a, b) => a.deadline!.localeCompare(b.deadline!)).slice(0, 8);
  const depts = [...new Set(members.map((m) => m.department))].map((dep) => { const ids = members.filter((m) => m.department === dep).map((m) => m.user_id); const s = ids.map((id) => personalStats(tasks, id, weekStart())); const rated = s.filter((x) => x.onTimeRate != null); return { dep, people: ids.length, open: s.reduce((a, x) => a + x.open, 0), week: s.reduce((a, x) => a + x.completedThisWeek, 0), onTime: rated.length ? Math.round(rated.reduce((a, x) => a + x.onTimeRate!, 0) / rated.length) : null }; });
  return (
    <TeamGate team={team} title="Team Dashboard">
      <NewHeader title={manager ? "Team Dashboard" : "My Dashboard"} description={manager ? "Capacity, workload, delivery and approvals across your team — calculated only from recorded tasks." : "Your own workload and metrics. Team-wide figures are visible to managers."} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Open tasks" value={String(tasks.filter((t) => !["Completed", "Cancelled", "Approved"].includes(t.status)).length)} /><Kpi label="Overdue" value={String(overdue.length)} />
        <Kpi label="Pending approvals" value={String(pending.length)} /><Kpi label="Active projects" value={String(d.projects.filter((p) => p.status === "Active" || p.status === "Planning").length)} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Capacity & workload" description="Open estimated hours vs weekly capacity">
          {wl.map((w) => <div key={w.user_id} className="py-1.5 text-sm"><div className="flex justify-between"><span>{team.nameOf(w.user_id)}</span><span className={w.utilisation > 100 ? "font-medium text-destructive" : "text-muted-foreground"}>{w.openTasks} tasks · {w.hours}h / {w.capacity}h ({w.utilisation}%)</span></div><Bar value={Math.min(100, w.utilisation)} /></div>)}
          {wl.every((w) => w.hours === 0) && <p className="text-xs text-muted-foreground">Add hour estimates to tasks to see capacity use.</p>}
        </Panel>
        <Panel title="Overdue tasks">{overdue.map((t) => <Link key={t.id} to="/team-tasks" className="flex justify-between border-b py-1.5 text-sm last:border-0"><span>{t.title}</span><span className="text-xs text-destructive">{team.nameOf(t.assignee_id)} · {t.deadline}</span></Link>)}{!overdue.length && <p className="text-xs text-muted-foreground">No overdue tasks.</p>}</Panel>
        <Panel title="Pending approvals">{pending.map((t) => <p key={t.id} className="flex justify-between border-b py-1.5 text-sm last:border-0"><span>{t.title}</span><span className="text-xs text-muted-foreground">reviewer {team.nameOf(t.reviewer_id)} · v{t.version}</span></p>)}{!pending.length && <p className="text-xs text-muted-foreground">Nothing awaiting review.</p>}</Panel>
        <Panel title="Project delivery">{d.projects.map((p) => <div key={p.id} className="py-1.5 text-sm"><div className="flex justify-between"><span>{p.name}</span><span className="flex items-center gap-2 text-xs">{p.deadline && p.deadline < t0 && !["Delivered", "Cancelled"].includes(p.status) && <span className="text-destructive">Delayed</span>}<StatusBadge status={p.status} /></span></div><Bar value={projectProgress(d.tasks, p.id)} /></div>)}{!d.projects.length && <p className="text-xs text-muted-foreground">No projects.</p>}</Panel>
        {manager && <Panel title="Department performance"><table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th>Department</th><th>People</th><th>Open</th><th>Done this week</th><th>On-time</th></tr></thead><tbody>{depts.map((x) => <tr key={x.dep} className="border-t"><td className="py-1">{x.dep}</td><td>{x.people}</td><td>{x.open}</td><td>{x.week}</td><td>{x.onTime == null ? "—" : `${x.onTime}%`}</td></tr>)}</tbody></table></Panel>}
        <Panel title="Upcoming deadlines">{upcoming.map((t) => <p key={t.id} className="flex justify-between border-b py-1.5 text-sm last:border-0"><span>{t.title}</span><span className="text-xs text-muted-foreground">{team.nameOf(t.assignee_id)} · {t.deadline}</span></p>)}{!upcoming.length && <p className="text-xs text-muted-foreground">None.</p>}</Panel>
      </div>
    </TeamGate>
  );
}
