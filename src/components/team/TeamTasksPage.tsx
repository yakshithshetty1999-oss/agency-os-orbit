import { useMemo } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useDemo } from "@/lib/demo/store";
import { TASK_STATUSES, type TaskStatus, isOverdue, tasksForView, BOARD_COLUMNS, BoardColumnId, getColumnForStatus, getStatusesForColumn, getDragTargets, resolveDragTarget } from "@/lib/team/model";
import { useTeam, today, weekStart, type TTask } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";
import { NewTaskButton } from "./TaskForm";
import { TaskDrawer } from "./TaskDrawer";
import { WorkspaceNav } from "./WorkspaceNav";
import { TaskListView } from "./TaskListView";
import { MyTasksView } from "./MyTasksView";

export function TaskCard({
  t,
  team,
  onOpen,
  dragProps = {},
}: {
  t: TTask;
  team: ReturnType<typeof useTeam>;
  onOpen: () => void;
  dragProps?: React.HTMLAttributes<HTMLButtonElement>;
}) {
  const clients = useDemo((s) => s.clients);
  const od = isOverdue(t, today());
  const client = clients.find((c) => c.id === t.client_id)?.name ?? "Internal";
  const project = t.project_id ? team.data?.projects.find((p) => p.id === t.project_id)?.name : null;
  const reviewer = t.reviewer_id ? team.nameOf(t.reviewer_id) : null;

  return (
    <button
      onClick={onOpen}
      aria-label={`Open task ${t.title}. Status: ${t.status}. Priority: ${t.priority}. Assignee: ${team.nameOf(t.assignee_id)}. Due: ${t.deadline ?? "not set"}.`}
      className="w-full min-w-0 rounded-md border bg-card p-3 text-left text-sm shadow-sm transition hover:border-new/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      {...dragProps}
    >
      <p className="break-words font-medium text-foreground">{t.title}</p>
      <p className="mt-1 break-words text-sm leading-5 text-muted-foreground">
        {client} · {team.nameOf(t.assignee_id)}
        {project && <span> · {project}</span>}
        {reviewer && <span> · Review: {reviewer}</span>}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <span className={cn("rounded px-2 py-1", t.priority === "Urgent" || t.priority === "High" ? "bg-destructive/10 text-destructive" : "bg-secondary")}>
          {t.priority}
        </span>
        <span className="rounded bg-secondary px-2 py-1 text-foreground">{t.status}</span>
        {t.deadline && (
          <span className={cn("break-words", od ? "font-medium text-destructive" : "text-muted-foreground")}>
            {od ? "Overdue · " : "Due "}{t.deadline}
          </span>
        )}
      </div>
    </button>
  );
}

export function BoardView({
  tasks,
  team,
  setFilter,
}: {
  tasks: TTask[];
  team: ReturnType<typeof useTeam>;
  setFilter: (key: string, value: string) => void;
}) {
  const me = team.data?.me.user_id ?? "";
  const isAssignee = (t: TTask) => t.assignee_id === me;
  const isReviewer = (t: TTask) => t.reviewer_id === me;
  const isManager = team.can("tasks.create_any");

  const who = { isAssignee: false, isReviewer: false, isManager };

  return (
    <>
      <p className="mb-2 text-xs text-muted-foreground md:hidden">
        Task groups are stacked below. Open a task card to view or update it.
      </p>
      <p className="mb-2 hidden items-center gap-2 text-xs text-muted-foreground md:flex">
        <span aria-hidden="true" className="text-base">↔</span> Scroll horizontally to see all task statuses.
      </p>
      <div className="grid min-w-0 grid-cols-1 gap-3 pb-4 md:flex md:snap-x md:snap-proximity md:overflow-x-auto md:overscroll-x-contain md:pb-5">
        {BOARD_COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => getStatusesForColumn(col.id).includes(t.status as TaskStatus));
          return (
            <section
              key={col.id}
              aria-label={`${col.title}, ${colTasks.length} tasks`}
              className="min-w-0 rounded-lg bg-secondary/40 p-2 md:w-60 md:shrink-0 md:snap-start transition-colors"
            >
              <h2 className="mb-2 flex justify-between gap-2 px-1 text-sm font-semibold">
                {col.title}
                <span className="shrink-0 text-muted-foreground">{colTasks.length}</span>
              </h2>
              <div className="space-y-2">
                {colTasks.map((t) => {
                  who.isAssignee = isAssignee(t);
                  who.isReviewer = isReviewer(t);
                  who.isManager = isManager;
                  return (
                    <TaskCard
                      key={t.id}
                      t={t}
                      team={team}
                      onOpen={() => setFilter("task", t.id)}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      {!tasks.length && <p className="text-sm text-muted-foreground">No tasks match this filter.</p>}
    </>
  );
}

interface TeamTasksSearch {
  client?: string;
  project?: string;
  q?: string;
  member?: string;
  department?: string;
  view?: string;
  mode?: string;
  scope?: string;
  task?: string;
  [key: string]: string | undefined;
}

function FilterBar({
  search,
  clients,
  projects,
  members,
  departments,
  setFilter,
  team,
  scope,
  hideSearch,
  hideScope,
}: {
  search: TeamTasksSearch;
  clients: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  members: { user_id: string; display_name: string }[];
  departments: string[];
  setFilter: (key: string, value: string) => void;
  team: ReturnType<typeof useTeam>;
  scope: string;
  hideSearch?: boolean;
  hideScope?: boolean;
}) {
  const client = search.client ?? "";
  const project = search.project ?? "";
  const q = search.q ?? "";
  const sel = "h-8 rounded-md border bg-background px-2 text-xs";

  return (
    <div className="mb-3 flex min-w-0 flex-wrap items-center gap-2">
      {!hideScope && (["mine", "review", "all"] as const).filter((s) => s !== "all" || team.can("tasks.view_all")).map((s) => (
        <button key={s} onClick={() => setFilter("scope", s)} className={cn("rounded-md border px-2.5 py-1 text-xs", scope === s && "border-new bg-new/10 text-new")}>
          {s === "mine" ? "Assigned to me" : s === "review" ? "I'm reviewing" : "All team tasks"}
        </button>
      ))}
      <select aria-label="Client filter" className={sel} value={client} onChange={(e) => setFilter("client", e.target.value)}>
        <option value="">All clients</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <select aria-label="Project filter" className={sel} value={project} onChange={(e) => setFilter("project", e.target.value)}>
        <option value="">All projects</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <select aria-label="Team member filter" className={sel} value={search.member ?? ""} onChange={(e) => setFilter("member", e.target.value)}>
        <option value="">All members</option>{members.map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}
      </select>
      <select aria-label="Department filter" className={sel} value={search.department ?? ""} onChange={(e) => setFilter("department", e.target.value)}>
        <option value="">All departments</option>{departments.map((d) => <option key={d} value={d}>{d}</option>)}
      </select>
      {!hideSearch && <input aria-label="Search tasks" className={sel} placeholder="Search" value={q} onChange={(e) => setFilter("q", e.target.value)} />}
      {search.view && <span className="rounded-md border border-new bg-new/10 px-2.5 py-1 text-xs text-new">{search.view.replace("-", " ")}</span>}
    </div>
  );
}

export function TeamTasksPage() {
  const team = useTeam();
  const nav = useNavigate({ from: "/team-tasks" });
  const search = useSearch({ from: "/team-tasks" }) as TeamTasksSearch;
  const clients = useDemo((s) => s.clients);
  const d = team.data;
  const mode = search.mode ?? "board";

  const requestedScope = search.scope === "review" || search.scope === "all" ? search.scope : "mine";
  const scope = requestedScope === "all" && !team.can("tasks.view_all") ? "mine" : requestedScope;

  const client = search.client ?? "";
  const project = search.project ?? "";
  const q = search.q ?? "";
  const setFilter = (key: string, value: string) =>
    void nav({
      to: "/team-tasks",
      search: (prev) => {
        const next: Record<string, string | undefined> = { ...prev };
        if (value) next[key] = value;
        else delete next[key];
        return next;
      },
      replace: true,
    });

  const departmentIds = search.department && d ? d.members.filter((m) => m.department === search.department).map((m) => m.user_id) : null;

  const baseTasks = useMemo(() => {
    return (d?.tasks ?? []).filter((t) =>
      (scope === "all" || (scope === "mine" ? t.assignee_id === d!.me.user_id : t.reviewer_id === d!.me.user_id)) &&
      (!client || t.client_id === client) &&
      (!project || t.project_id === project) &&
      (!search.member || t.assignee_id === search.member) &&
      (!departmentIds || (!!t.assignee_id && departmentIds.includes(t.assignee_id))) &&
      (!q || t.title.toLowerCase().includes(q.toLowerCase()))
    );
  }, [d, scope, client, project, q, search.member, departmentIds]);

  const tasks = useMemo(() => tasksForView(baseTasks, search.view, today(), weekStart()), [baseTasks, search.view]);

  const departments = useMemo(() => [...new Set(d?.members.map((m) => m.department).filter(Boolean))], [d?.members]);
  const openId = search.task ?? null;

  const selectedTask = openId ? d?.tasks.find((t) => t.id === openId) ?? null : null;

  if (!d) return <TeamGate team={team} title="Team Tasks">{null}</TeamGate>;

  return (
    <TeamGate team={team} title="Team Tasks">
      <WorkspaceNav active={mode as "board" | "list" | "my-tasks" | "calendar" | "workload"} />
      <NewHeader title="Team Tasks" description="Daily task workflow: To Do → In Progress → Review → Revision Required → Approved → Completed, plus Blocked and Cancelled. Saved for your whole team." actions={<NewTaskButton team={team} />} />
      <FilterBar
        search={search}
        clients={clients}
        projects={d.projects}
        members={d.members}
        departments={departments}
        setFilter={setFilter}
        team={team}
        scope={scope}
        hideSearch={false}
        hideScope={mode === "my-tasks"}
      />
      {mode === "board" && <BoardView tasks={tasks} team={team} setFilter={setFilter} />}
      {mode === "list" && <TaskListView tasks={tasks} onTaskSelect={(id) => setFilter("task", id)} projects={d.projects} members={d.members} />}
      {mode === "my-tasks" && <MyTasksView tasks={baseTasks} currentUserId={d.me.user_id} onTaskSelect={(id) => setFilter("task", id)} projects={d.projects} members={d.members} />}
      {!d.tasks.length && mode === "board" && <p className="text-sm text-muted-foreground">No tasks yet — create the first one.</p>}
      <TaskDrawer team={team} task={selectedTask} onClose={() => setFilter("task", "")} />
    </TeamGate>
  );
}