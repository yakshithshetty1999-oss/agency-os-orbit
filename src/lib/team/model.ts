// Pure team-workflow rules (tested). The database enforces the same review authority in a trigger.
export const TASK_STATUSES = ["To Do", "In Progress", "Review", "Revision Required", "Approved", "Completed", "Blocked", "Cancelled"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;
export type ProjectPriority = (typeof PRIORITIES)[number];
export const PROJECT_STATUSES = ["Planning", "Active", "On Hold", "Delivered", "Cancelled"] as const;
export const MILESTONE_STATUSES = ["Not Started", "In Progress", "Completed"] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export function isProjectPriority(value: unknown): value is ProjectPriority {
  return typeof value === "string" && PRIORITIES.some((priority) => priority === value);
}

export type ProjectFilters = {
  status?: string | undefined;
  priority?: string | undefined;
  startDateFrom?: string | undefined;
  startDateTo?: string | undefined;
};

type FilterableProject = {
  status: string;
  priority: string;
  start_date: string | null;
};

export function projectsForFilters<T extends FilterableProject>(
  projects: T[],
  filters: ProjectFilters,
): T[] {
  const priority = isProjectPriority(filters.priority) ? filters.priority : undefined;

  return projects.filter((project) => {
    if (
      filters.status === "active" &&
      !["Active", "Planning"].includes(project.status)
    ) {
      return false;
    }
    if (
      filters.status === "open" &&
      ["Delivered", "Cancelled"].includes(project.status)
    ) {
      return false;
    }
    if (priority && project.priority !== priority) return false;
    if (
      filters.startDateFrom &&
      (!project.start_date || project.start_date < filters.startDateFrom)
    ) {
      return false;
    }
    if (
      filters.startDateTo &&
      (!project.start_date || project.start_date > filters.startDateTo)
    ) {
      return false;
    }
    return true;
  });
}

export function isMilestoneStatus(value: unknown): value is MilestoneStatus {
  return typeof value === "string" && MILESTONE_STATUSES.some((status) => status === value);
}

/** Reads the new status column while retaining compatibility with older done-only rows. */
export function milestoneStatusFromValues(status: unknown, done: boolean): MilestoneStatus {
  if (isMilestoneStatus(status)) return status;
  return done ? "Completed" : "Not Started";
}

export function milestoneDoneFromStatus(status: MilestoneStatus): boolean {
  return status === "Completed";
}

export function milestoneStatusUpdate(status: MilestoneStatus) {
  return { status };
}

export const PERMISSIONS: { key: string; label: string }[] = [
  { key: "team.manage", label: "Manage members, invites and roles" },
  { key: "projects.manage", label: "Create and manage projects" },
  { key: "tasks.create_any", label: "Create and assign tasks to anyone" },
  { key: "tasks.view_all", label: "See all agency tasks and projects" },
  { key: "tasks.review", label: "Review any deliverable" },
  { key: "announce", label: "Post announcements" },
  { key: "dashboard.view", label: "See team dashboard (capacity, workload)" },
  { key: "clients.all", label: "Access all clients" },
];
export type Task = { id: string; status: string; approval_status: string; assignee_id: string | null; reviewer_id: string | null; created_by: string; deadline: string | null; start_date: string | null; completed_at: string | null; priority: string; estimate_hours: number | string; project_id: string | null; version: number };

/** Statuses a person may move a task to from its current status. */
export function nextStatuses(t: Pick<Task, "status" | "reviewer_id" | "approval_status">, who: { isAssignee: boolean; isReviewer: boolean; isManager: boolean }): TaskStatus[] {
  const canReview = who.isReviewer || who.isManager;
  const work = who.isAssignee || who.isManager;
  const out = new Set<TaskStatus>();
  switch (t.status) {
    case "To Do": if (work) out.add("In Progress"); break;
    case "In Progress": if (work) { out.add(t.reviewer_id ? "Review" : "Completed"); } break;
    case "Review": if (canReview) { out.add("Approved"); out.add("Revision Required"); } break;
    case "Revision Required": if (work) { out.add("In Progress"); out.add("Review"); } break;
    case "Approved": if (work) out.add("Completed"); break;
    case "Blocked": if (work) out.add("In Progress"); break;
    case "Cancelled": if (who.isManager) out.add("To Do"); break;
  }
  if (work && !["Completed", "Cancelled", "Blocked"].includes(t.status)) out.add("Blocked");
  if (who.isManager && !["Completed", "Cancelled"].includes(t.status)) out.add("Cancelled");
  return [...out];
}
const OPEN = (s: string) => !["Completed", "Cancelled", "Approved"].includes(s);
export const isOverdue = (t: Pick<Task, "status" | "deadline">, today: string) => !!t.deadline && t.deadline < today && OPEN(t.status);
/** Completion metrics use the agency's Indian workday, not the UTC date of the timestamp. */
const completionDate = (value: string) => new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** Today's priorities: overdue first, then due today, then urgency, then deadline. */
export function todaysPriorities<T extends Task>(tasks: T[], today: string, limit = 5): T[] {
  const rank: Record<string, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
  return tasks.filter((t) => OPEN(t.status) && t.status !== "Blocked" && (!t.start_date || t.start_date <= today))
    .sort((a, b) => Number(isOverdue(b, today)) - Number(isOverdue(a, today)) || Number(b.deadline === today) - Number(a.deadline === today) || (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9) || (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"))
    .slice(0, limit);
}
/** Open estimated hours per assignee vs weekly capacity; only from real task estimates. */
export function workload(tasks: Task[], members: { user_id: string; capacity_hours: number }[]) {
  return members.map((m) => {
    const open = tasks.filter((t) => t.assignee_id === m.user_id && OPEN(t.status));
    const hours = open.reduce((a, t) => a + Number(t.estimate_hours || 0), 0);
    return { user_id: m.user_id, openTasks: open.length, hours, capacity: m.capacity_hours, utilisation: m.capacity_hours ? Math.round((hours / m.capacity_hours) * 100) : 0 };
  });
}
/** Personal performance from recorded data only; null when nothing to measure. */
export function personalStats(tasks: Task[], userId: string, weekStart: string) {
  const mine = tasks.filter((t) => t.assignee_id === userId);
  const done = mine.filter((t) => t.status === "Completed" && t.completed_at);
  const withDeadline = done.filter((t) => t.deadline);
  const onTime = withDeadline.filter((t) => completionDate(t.completed_at!) <= t.deadline!);
  return {
    completedThisWeek: done.filter((t) => completionDate(t.completed_at!) >= weekStart).length,
    completedTotal: done.length,
    onTimeRate: withDeadline.length ? Math.round((onTime.length / withDeadline.length) * 100) : null,
    open: mine.filter((t) => OPEN(t.status)).length,
  };
}
export type TeamTaskView = "all" | "open" | "overdue" | "review" | "completed-week" | "on-time" | "upcoming";

/** URL-driven task drill-downs use the same definitions as the dashboard metrics. */
export function tasksForView<T extends Task>(tasks: T[], view: string | undefined, day: string, monday: string): T[] {
  if (view === "open") return tasks.filter((t) => OPEN(t.status));
  if (view === "overdue") return tasks.filter((t) => isOverdue(t, day));
  if (view === "review") return tasks.filter((t) => t.status === "Review");
  if (view === "completed-week") return tasks.filter((t) => t.status === "Completed" && !!t.completed_at && completionDate(t.completed_at) >= monday);
  if (view === "on-time") return tasks.filter((t) => t.status === "Completed" && !!t.completed_at && !!t.deadline && completionDate(t.completed_at) <= t.deadline);
  if (view === "upcoming") return tasks.filter((t) => t.deadline && t.deadline >= day && !["Completed", "Cancelled"].includes(t.status));
  return tasks;
}

export function projectProgress(tasks: Task[], projectId: string) {
  const p = tasks.filter((t) => t.project_id === projectId && t.status !== "Cancelled");
  return p.length ? Math.round((p.filter((t) => t.status === "Completed" || t.status === "Approved").length / p.length) * 100) : 0;
}
export function parseMentions(body: string, members: { user_id: string; display_name: string }[]) {
  return members.filter((m) => m.display_name && body.toLowerCase().includes("@" + m.display_name.toLowerCase())).map((m) => m.user_id);
}
