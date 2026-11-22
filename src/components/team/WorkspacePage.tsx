import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Bell, Megaphone } from "lucide-react";
import { Kpi, Panel, StatusBadge } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useDemo } from "@/lib/demo/store";
import { isOverdue, personalStats, todaysPriorities } from "@/lib/team/model";
import { useTeam, today, weekStart } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";
import { NewTaskButton } from "./TaskForm";

export function WorkspacePage() {
  const team = useTeam(); const d = team.data; const clients = useDemo((s) => s.clients);
  const [ann, setAnn] = useState({ title: "", body: "" });
  if (!d) return <TeamGate team={team} title="My Workspace">{null}</TeamGate>;
  const me = d.me.user_id, t0 = today();
  const mine = d.tasks.filter((t) => t.assignee_id === me);
  const open = mine.filter((t) => !["Completed", "Cancelled", "Approved"].includes(t.status));
  const upcoming = open.filter((t) => t.deadline && t.deadline >= t0).sort((a, b) => a.deadline!.localeCompare(b.deadline!)).slice(0, 6);
  const reviews = d.tasks.filter((t) => t.reviewer_id === me && t.status === "Review");
  const done = mine.filter((t) => t.status === "Completed").sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? "")).slice(0, 6);
  const projects = d.projects.filter((p) => !["Delivered", "Cancelled"].includes(p.status) && (p.owner_id === me || p.member_ids.includes(me) || mine.some((t) => t.project_id === p.id)));
  const myClients = team.can("clients.all") ? clients : clients.filter((c) => d.me.client_ids.includes(c.id) || mine.some((t) => t.client_id === c.id));
  const stats = personalStats(d.tasks, me, weekStart());
  const unread = d.notifications.filter((n) => !n.read);
  const Row = ({ id, title, sub, overdue }: { id: string; title: string; sub: string; overdue?: boolean }) => <Link to="/team-tasks" search={{ task: id }} className="flex w-full items-center justify-between border-b py-1.5 text-left text-sm last:border-0 transition hover:text-new focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><span>{title}</span><span className={`text-xs ${overdue ? "font-medium text-destructive" : "text-muted-foreground"}`}>{sub}</span></Link>;
  return (
    <TeamGate team={team} title="My Workspace">
      <NewHeader title={`My Workspace · ${d.me.display_name}`} description={`${d.role.name} · ${d.me.department} · ${d.agency.name}. Only work you're allowed to see appears here.`} actions={<NewTaskButton team={team} />} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="My open tasks" value={String(stats.open)} to="/team-tasks" search={{ scope: "mine", view: "open" }} /><Kpi label="Completed this week" value={String(stats.completedThisWeek)} to="/team-tasks" search={{ scope: "mine", view: "completed-week" }} />
        <Kpi label="On-time completion" value={stats.onTimeRate == null ? "No data yet" : `${stats.onTimeRate}%`} hint="Completed tasks with a deadline" to="/team-tasks" search={{ scope: "mine", view: "on-time" }} /><Kpi label="Pending my review" value={String(reviews.length)} to="/team-tasks" search={{ scope: "review", view: "review" }} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Today's priorities">{todaysPriorities(mine, t0).map((t) => <Row key={t.id} id={t.id} title={t.title} sub={isOverdue(t, t0) ? `Overdue ${t.deadline}` : `${t.priority}${t.deadline ? ` · ${t.deadline}` : ""}`} overdue={isOverdue(t, t0)} />)}{!open.length && <p className="text-xs text-muted-foreground">Nothing open — enjoy the calm.</p>}</Panel>
        <Panel title="My tasks" action={<Link to="/team-tasks" search={{ scope: "mine", view: "open" }} className="text-xs text-primary">Board</Link>}>{open.slice(0, 8).map((t) => <Row key={t.id} id={t.id} title={t.title} sub={t.status} />)}</Panel>
        <Panel title="Upcoming deadlines">{upcoming.map((t) => <Row key={t.id} id={t.id} title={t.title} sub={t.deadline!} />)}{!upcoming.length && <p className="text-xs text-muted-foreground">No upcoming deadlines.</p>}</Panel>
        <Panel title="Pending reviews">{reviews.map((t) => <Row key={t.id} id={t.id} title={t.title} sub={`${team.nameOf(t.assignee_id)} · v${t.version}`} />)}{!reviews.length && <p className="text-xs text-muted-foreground">Nothing waiting for your review.</p>}</Panel>
        <Panel title="Active projects">{projects.map((p) => <Link key={p.id} to="/team-projects" search={{ project: p.id, status: "open" }} className="flex justify-between border-b py-1.5 text-sm last:border-0 transition hover:text-new focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><span>{p.name}</span><StatusBadge status={p.status} /></Link>)}{!projects.length && <p className="text-xs text-muted-foreground">No active projects.</p>}</Panel>
        <Panel title="Assigned clients">{myClients.map((c) => <Link key={c.id} to="/clients/$clientId" params={{ clientId: c.id }} className="block rounded py-0.5 text-sm transition hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{c.name}</Link>)}{!myClients.length && <p className="text-xs text-muted-foreground">No clients assigned yet.</p>}</Panel>
        <Panel title="Completed deliverables">{done.map((t) => <Row key={t.id} id={t.id} title={t.title} sub={t.completed_at!.slice(0, 10)} />)}{!done.length && <p className="text-xs text-muted-foreground">Nothing completed yet.</p>}</Panel>
        <Panel title={<span className="flex items-center gap-1"><Bell className="size-4" />Notifications ({unread.length} new)</span>} action={unread.length > 0 && <button className="text-xs text-primary" onClick={async () => { await supabase.from("team_notifications").update({ read: true }).eq("user_id", me).eq("read", false); void team.reload(); }}>Mark all read</button>}>
          <div className="max-h-64 overflow-auto">{d.notifications.map((n) => <a key={n.id} href={n.link ?? "#"} onClick={() => void supabase.from("team_notifications").update({ read: true }).eq("id", n.id)} className={`block border-b py-1.5 text-xs last:border-0 ${n.read ? "text-muted-foreground" : ""}`}><b>{n.title}</b> — {n.body}<br /><span className="text-[10px] text-muted-foreground">{new Date(n.created_at).toLocaleString("en-IN")}</span></a>)}{!d.notifications.length && <p className="text-xs text-muted-foreground">No notifications.</p>}</div>
        </Panel>
        <Panel title={<span className="flex items-center gap-1"><Megaphone className="size-4" />Announcements</span>}>
          {d.announcements.map((a) => <div key={a.id} className="border-b py-1.5 text-xs last:border-0"><b>{a.title}</b> <span className="text-muted-foreground">· {team.nameOf(a.author_id)} · {new Date(a.created_at).toLocaleDateString("en-IN")}</span><p className="whitespace-pre-wrap">{a.body}</p></div>)}
          {!d.announcements.length && <p className="text-xs text-muted-foreground">No announcements.</p>}
          {team.can("announce") && <form className="mt-2 space-y-2" onSubmit={async (e) => { e.preventDefault(); const { error } = await supabase.from("team_messages").insert({ agency_id: d.agency.id, kind: "announcement", title: ann.title, body: ann.body }); if (error) toast.error(error.message); else { toast.success("Announcement posted to the team"); setAnn({ title: "", body: "" }); void team.reload(); } }}><Input className="h-8" required placeholder="Announcement title" value={ann.title} onChange={(e) => setAnn({ ...ann, title: e.target.value })} /><Textarea rows={2} required placeholder="Message to the whole team" value={ann.body} onChange={(e) => setAnn({ ...ann, body: e.target.value })} /><Button size="sm" variant="outline">Post</Button></form>}
        </Panel>
      </div>
          </TeamGate>
  );
}
