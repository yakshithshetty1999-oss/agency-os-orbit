import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { isOverdue, personalStats, workload } from "./model";

/** Team context built from the caller's RLS-scoped rows only — never invented metrics. */
export async function teamContext(db: SupabaseClient<Database>, userId: string): Promise<string> {
  const { data: me } = await db.from("agency_members").select("*").eq("user_id", userId).maybeSingle();
  if (!me) return "TEAM WORKSPACE: the user is not a member of an agency team yet, so no real task/project data exists. Say so if asked about team work.";
  const [roles, members, tasks, projects, ms, leave] = await Promise.all([
    db.from("agency_roles").select("id,name,permissions").eq("agency_id", me.agency_id),
    db.from("agency_members").select("user_id,display_name,department,capacity_hours,role_id").eq("agency_id", me.agency_id),
    db.from("team_tasks").select("id,title,status,approval_status,assignee_id,reviewer_id,created_by,priority,start_date,deadline,completed_at,estimate_hours,project_id,client_id,version").eq("agency_id", me.agency_id).limit(400),
    db.from("team_projects").select("id,name,status,deadline,owner_id,client_id").eq("agency_id", me.agency_id),
    db.from("team_milestones").select("title,due,done,project_id").eq("agency_id", me.agency_id),
    db.from("team_leave").select("user_id,start_date,end_date,kind").eq("agency_id", me.agency_id),
  ]);
  const role = roles.data?.find((r) => r.id === me.role_id);
  const name = (id: string | null) => members.data?.find((m) => m.user_id === id)?.display_name ?? "Unassigned";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const d = new Date(today); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); const week = d.toISOString().slice(0, 10);
  const T = tasks.data ?? []; const manager = !!role?.permissions.includes("dashboard.view");
  const line = (t: (typeof T)[number]) => `- "${t.title}" | ${t.status} | approval ${t.approval_status} v${t.version} | ${t.priority} | assignee ${name(t.assignee_id)} | reviewer ${t.reviewer_id ? name(t.reviewer_id) : "none"} | deadline ${t.deadline ?? "none"}${isOverdue(t, today) ? " (OVERDUE)" : ""}${t.completed_at ? ` | completed ${t.completed_at.slice(0, 10)}` : ""} | project ${projects.data?.find((p) => p.id === t.project_id)?.name ?? "—"} | client ${t.client_id ?? "internal"}`;
  const s = personalStats(T, userId, week);
  const wl = manager ? workload(T, members.data ?? []).map((w) => `- ${name(w.user_id)}: ${w.openTasks} open tasks, ${w.hours}h estimated of ${w.capacity}h capacity (${w.utilisation}%)`).join("\n") : "(workload of others is visible to managers only)";
  return `TEAM WORKSPACE (real database records visible to this user; today ${today}; week starts ${week}).
User: ${me.display_name}, role ${role?.name}, department ${me.department}. Only use these records for team/task/project answers; if a metric isn't derivable from them, say it isn't recorded. Never invent productivity numbers.
My stats: ${s.open} open, ${s.completedThisWeek} completed this week, on-time rate ${s.onTimeRate == null ? "not enough data" : s.onTimeRate + "%"}.
TASKS (${T.length}):\n${T.map(line).join("\n") || "none"}
PROJECTS:\n${(projects.data ?? []).map((p) => `- ${p.name} | ${p.status} | deadline ${p.deadline ?? "none"}${p.deadline && p.deadline < today && !["Delivered", "Cancelled"].includes(p.status) ? " (DELAYED)" : ""} | owner ${name(p.owner_id)}`).join("\n") || "none"}
MILESTONES:\n${(ms.data ?? []).map((m) => `- ${m.title} due ${m.due ?? "—"} ${m.done ? "done" : "open"}`).join("\n") || "none"}
WORKLOAD:\n${wl}
LEAVE:\n${(leave.data ?? []).map((l) => `- ${name(l.user_id)} ${l.kind} ${l.start_date}→${l.end_date}`).join("\n") || "none"}`;
}
