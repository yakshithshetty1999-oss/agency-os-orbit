import { useMemo } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useDemo } from "@/lib/demo/store";
import { TASK_STATUSES, isOverdue, tasksForView } from "@/lib/team/model";
import { useTeam, today, weekStart, type TTask } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";
import { NewTaskButton } from "./TaskForm";
import { TaskDrawer } from "./TaskDrawer";

export function TaskCard({ t, team, onOpen }: { t: TTask; team: ReturnType<typeof useTeam>; onOpen: () => void }) {
  const clients = useDemo((s) => s.clients); const od = isOverdue(t, today());
  const client = clients.find((c) => c.id === t.client_id)?.name ?? "Internal";
  return (
    <button onClick={onOpen} aria-label={`Open task ${t.title}. Status: ${t.status}. Priority: ${t.priority}. Assignee: ${team.nameOf(t.assignee_id)}. Due: ${t.deadline ?? "not set"}.`} className="w-full min-w-0 rounded-md border bg-card p-3 text-left text-sm shadow-sm transition hover:border-new/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <p className="break-words font-medium text-foreground">{t.title}</p>
      <p className="mt-1 break-words text-sm leading-5 text-muted-foreground">{client} · {team.nameOf(t.assignee_id)}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs"><span className={cn("rounded px-2 py-1", t.priority === "Urgent" || t.priority === "High" ? "bg-destructive/10 text-destructive" : "bg-secondary")}>{t.priority}</span><span className="rounded bg-secondary px-2 py-1 text-foreground">{t.status}</span>{t.deadline && <span className={cn("break-words", od ? "font-medium text-destructive" : "text-muted-foreground")}>{od ? "Overdue · " : "Due "}{t.deadline}</span>}</div>
    </button>
  );
}
export function TeamTasksPage() {
  const team = useTeam();
  const nav = useNavigate();
  const search = useSearch({ from: "/team-tasks" });
  const clients = useDemo((s) => s.clients);
  const d = team.data;
  const requestedScope = search.scope === "review" || search.scope === "all" ? search.scope : "mine";
  const scope = requestedScope === "all" && !team.can("tasks.view_all") ? "mine" : requestedScope;
  const client = search.client ?? "", project = search.project ?? "", q = search.q ?? "";
  const setFilter = (key: "task" | "scope" | "view" | "client" | "project" | "member" | "department" | "q", value: string) => void nav({ to: "/team-tasks", search: (prev) => { const next = { ...prev }; if (value) next[key] = value; else delete next[key]; return next; }, replace: true });
  const departmentIds = search.department && d ? d.members.filter((m) => m.department === search.department).map((m) => m.user_id) : null;
  const tasks = useMemo(() => {
    const scoped = (d?.tasks ?? []).filter((t) => (scope === "all" || (scope === "mine" ? t.assignee_id === d!.me.user_id : t.reviewer_id === d!.me.user_id)) && (!client || t.client_id === client) && (!project || t.project_id === project) && (!search.member || t.assignee_id === search.member) && (!departmentIds || (!!t.assignee_id && departmentIds.includes(t.assignee_id))) && (!q || t.title.toLowerCase().includes(q.toLowerCase())));
    return tasksForView(scoped, search.view, today(), weekStart());
  }, [d, scope, client, project, q, search.member, search.view, departmentIds]);
  const sel = "h-8 rounded-md border bg-background px-2 text-xs";
  const openId = search.task ?? null;
  return (
    <TeamGate team={team} title="Team Tasks">
      {d && <>
        <NewHeader title="Team Tasks" description="Daily task workflow: To Do → In Progress → Review → Revision Required → Approved → Completed, plus Blocked and Cancelled. Saved for your whole team." actions={<NewTaskButton team={team} />} />
        <div className="mb-3 flex min-w-0 flex-wrap items-center gap-2">
          {(["mine", "review", "all"] as const).filter((s) => s !== "all" || team.can("tasks.view_all")).map((s) => <button key={s} onClick={() => setFilter("scope", s)} className={cn("rounded-md border px-2.5 py-1 text-xs", scope === s && "border-new bg-new/10 text-new")}>{s === "mine" ? "Assigned to me" : s === "review" ? "I'm reviewing" : "All team tasks"}</button>)}
          <select aria-label="Client filter" className={sel} value={client} onChange={(e) => setFilter("client", e.target.value)}><option value="">All clients</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select aria-label="Project filter" className={sel} value={project} onChange={(e) => setFilter("project", e.target.value)}><option value="">All projects</option>{d.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <input aria-label="Search tasks" className={sel} placeholder="Search" value={q} onChange={(e) => setFilter("q", e.target.value)} />
          {search.view && <span className="rounded-md border border-new bg-new/10 px-2.5 py-1 text-xs text-new">{search.view.replace("-", " ")}</span>}
        </div>
        <p className="mb-2 text-xs text-muted-foreground md:hidden">Task groups are stacked below. Open a task card to view or update it.</p>
        <p className="mb-2 hidden items-center gap-2 text-xs text-muted-foreground md:flex"><span aria-hidden="true" className="text-base">↔</span> Scroll horizontally to see all task statuses.</p>
        <div className="grid min-w-0 grid-cols-1 gap-3 pb-4 md:flex md:snap-x md:snap-proximity md:overflow-x-auto md:overscroll-x-contain md:pb-5">
          {TASK_STATUSES.map((s) => { const col = tasks.filter((t) => t.status === s); return (
            <section key={s} aria-label={`${s}, ${col.length} tasks`} className="min-w-0 rounded-lg bg-secondary/40 p-2 md:w-60 md:shrink-0 md:snap-start">
              <h2 className="mb-2 flex justify-between gap-2 px-1 text-sm font-semibold">{s}<span className="shrink-0 text-muted-foreground">{col.length}</span></h2>
              <div className="space-y-2">{col.map((t) => <TaskCard key={t.id} t={t} team={team} onOpen={() => setFilter("task", t.id)} />)}</div>
            </section>); })}
        </div>
        {!d.tasks.length && <p className="text-sm text-muted-foreground">No tasks yet — create the first one.</p>}
        {!!d.tasks.length && !tasks.length && <p className="text-sm text-muted-foreground">No tasks match this filter.</p>}
        <TaskDrawer team={team} task={d.tasks.find((t) => t.id === openId) ?? null} onClose={() => setFilter("task", "")} />
      </>}
    </TeamGate>
  );
}
