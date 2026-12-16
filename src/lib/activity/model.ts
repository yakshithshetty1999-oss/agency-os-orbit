import type { ActivityEvent } from "./useActivityEvents";

export type ActivityEntry = ActivityEvent & {
  actor_name: string;
  client_name?: string;
  project_name?: string;
  task_name?: string;
  demo?: boolean;
};

export type ActivityFilters = {
  category: string;
  actor: string;
  role: string;
  client: string;
  project: string;
  task: string;
  module: string;
  eventType: string;
  status: string;
  from: string;
  to: string;
  search: string;
  view: "activity" | "audit";
};

export const emptyActivityFilters: ActivityFilters = {
  category: "all", actor: "all", role: "all", client: "all", project: "all", task: "all",
  module: "all", eventType: "all", status: "all", from: "", to: "", search: "", view: "activity",
};

export const activityCategories = [
  ["all", "All Activities"], ["team", "Team"], ["messages", "Messages"], ["follow_ups", "Follow-ups"],
  ["meetings", "Meetings"], ["ai", "AI Intelligence"], ["marketing", "Marketing"], ["approvals", "Approvals"], ["crm", "CRM"],
  ["projects", "Projects"], ["documents", "Documents"], ["finance", "Finance"], ["automation", "Automation"],
  ["security", "Security"], ["system", "System"],
] as const;

export const summaryCategories = [
  ["all", "Total Activities"], ["team", "Team Activities"], ["messages", "Client Communications"],
  ["follow_ups", "Follow-ups"], ["meetings", "Meetings"], ["ai", "AI Interactions"],
  ["marketing", "Marketing Activities"], ["approvals", "Approval Activities"], ["system", "System Events"],
] as const;

const systemCategories = new Set(["system", "automation", "security", "finance"]);

export function matchesSummary(entry: ActivityEntry, category: string) {
  if (category === "all") return true;

  if (category === "system") {
    return systemCategories.has(entry.category);
  }

  if (category === "approvals") {
    return (
      entry.category === "approvals" ||
      entry.source_module === "approvals"
    );
  }

  if (category === "projects") {
    return (
      entry.category === "projects" ||
      (entry.category === "team" && !!entry.project_id)
    );
  }

  return entry.category === category;
}

export function filterActivity(entries: ActivityEntry[], filters: ActivityFilters) {
  const q = filters.search.trim().toLowerCase();
  return entries.filter((entry) => {
    if (entry.demo) return false;
    if (filters.view === "audit" ? !entry.is_audit : entry.is_audit) return false;
    if (!matchesSummary(entry, filters.category)) return false;
    if (filters.actor !== "all" && entry.actor_id !== filters.actor) return false;
    if (filters.role !== "all" && entry.actor_role !== filters.role) return false;
    if (filters.client !== "all" && entry.client_id !== filters.client) return false;
    if (filters.project !== "all" && entry.project_id !== filters.project) return false;
    if (filters.task !== "all" && entry.task_id !== filters.task) return false;
    if (filters.module !== "all" && entry.source_module !== filters.module) return false;
    if (filters.eventType !== "all" && entry.event_type !== filters.eventType) return false;
    if (filters.status !== "all" && entry.status !== filters.status) return false;
    const day = entry.occurred_at.slice(0, 10);
    if (filters.from && day < filters.from) return false;
    if (filters.to && day > filters.to) return false;
    if (!q) return true;
    return `${entry.title} ${entry.description} ${entry.actor_name} ${entry.actor_role} ${entry.client_name ?? ""} ${entry.project_name ?? ""} ${entry.task_name ?? ""} ${entry.entity_type} ${entry.entity_id} ${entry.source_module} ${entry.event_type}`.toLowerCase().includes(q);
  });
}

const dayKey = (date: Date) => date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export function chronologicalGroup(occurredAt: string, now = new Date()) {
  const eventDay = dayKey(new Date(occurredAt));
  const today = dayKey(now);
  const yesterday = dayKey(new Date(now.getTime() - 86_400_000));
  if (eventDay === today) return "Today";
  if (eventDay === yesterday) return "Yesterday";
  const weekStart = new Date(now);
  weekStart.setUTCDate(weekStart.getUTCDate() - 6);
  return eventDay >= dayKey(weekStart) ? "This week" : "Earlier";
}

export function uniqueValues(entries: ActivityEntry[], value: (entry: ActivityEntry) => string | null | undefined) {
  return Array.from(new Set(entries.filter((entry) => !entry.demo).map(value).filter((item): item is string => !!item))).sort();
}
