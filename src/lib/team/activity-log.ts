import type { Tables } from "@/integrations/supabase/types";
import type { Client, Message } from "@/lib/demo/data";

export type ActivityLog = Tables<"agency_activity_log">;
export type AllLogEntry = ActivityLog & { actorName?: string; demo?: boolean };
type Member = Pick<Tables<"agency_members">, "user_id">;
type NamedMember = Pick<Tables<"agency_members">, "user_id" | "display_name">;
type SampleEntry = Pick<ActivityLog, "action" | "target" | "detail" | "path">;

const SAMPLE_ACTIVITY: SampleEntry[] = [
  { action: "viewed", target: "Agency Dashboard · Agency OS", detail: "", path: "/" },
  { action: "clicked", target: "Revenue & Profitability", detail: "", path: "/" },
  { action: "changed", target: "Task: Evolving Apes Diwali reel", detail: "Status Review → Approved", path: "/team-tasks" },
  { action: "viewed", target: "All Clients & Brands · Agency OS", detail: "", path: "/clients" },
  { action: "clicked", target: "Send for approval", detail: "", path: "/approvals" },
  { action: "created", target: "Task: Monthly report – Evolving Apes", detail: "Added to client reporting", path: "/team-tasks" },
  { action: "viewed", target: "Communication Hub · Agency OS", detail: "", path: "/communication" },
  { action: "clicked", target: "Schedule meeting", detail: "", path: "/meetings" },
  { action: "viewed", target: "Performance Dashboard · Agency OS", detail: "", path: "/performance" },
  { action: "changed", target: "Project: Q4 Meta scale-up", detail: "Deadline and owner updated", path: "/team-projects" },
  { action: "clicked", target: "Export CSV", detail: "", path: "/performance" },
  { action: "viewed", target: "Campaigns · Agency OS", detail: "", path: "/campaigns" },
  { action: "created", target: "Client note: Kaveri Naturals", detail: "Renewal discussion added", path: "/clients" },
  { action: "viewed", target: "Team Dashboard · Agency OS", detail: "", path: "/team-dashboard" },
  { action: "clicked", target: "New task", detail: "", path: "/team-tasks" },
  { action: "changed", target: "Invoice: November retainer", detail: "Status Sent → Paid", path: "/invoices" },
  { action: "viewed", target: "AI Assistant · Agency OS", detail: "", path: "/ai" },
  { action: "deleted", target: "Draft: October client update", detail: "Removed obsolete draft", path: "/assistant/communication" },
  { action: "viewed", target: "All Logs · Agency OS", detail: "", path: "/logs" },
  { action: "clicked", target: "Refresh", detail: "", path: "/logs" },
];

/** Sample rows fill an empty agency only; they never mix with or replace real activity. */
export function makeDemoActivityLogs(
  agencyId: string,
  members: Member[],
  currentUserId: string,
  canSeeTeam: boolean,
  now = new Date(),
): ActivityLog[] {
  const visibleMembers = canSeeTeam ? members : members.filter((m) => m.user_id === currentUserId);
  const actors = visibleMembers.length ? visibleMembers : [{ user_id: currentUserId }];
  return SAMPLE_ACTIVITY.map((entry, index) => ({
    ...entry,
    id: `demo-${agencyId}-${index}`,
    agency_id: agencyId,
    actor_id: actors[index % actors.length]?.user_id ?? currentUserId,
    created_at: new Date(now.getTime() - index * 47 * 60_000).toISOString(),
  }));
}

export function activitySource(realLogs: ActivityLog[], sampleLogs: ActivityLog[], allowSamples: boolean): ActivityLog[] {
  return allowSamples && realLogs.length === 0 ? sampleLogs : realLogs;
}

/** RLS already limits these messages to tasks, projects and announcements the member may access. */
export function makeTeamMessageLogs(
  messages: Tables<"team_messages">[],
  tasks: Pick<Tables<"team_tasks">, "id" | "title">[],
  projects: Pick<Tables<"team_projects">, "id" | "name">[],
): AllLogEntry[] {
  return messages.map((message) => {
    const task = message.task_id ? tasks.find((item) => item.id === message.task_id) : undefined;
    const project = message.project_id ? projects.find((item) => item.id === message.project_id) : undefined;
    const target = message.kind === "announcement"
      ? `Team announcement${message.title ? `: ${message.title}` : ""}`
      : message.task_id
        ? `Task message · ${task?.title ?? "Linked task"}`
        : message.project_id
          ? `Project message · ${project?.name ?? "Linked project"}`
          : `Team message${message.title ? ` · ${message.title}` : ""}`;
    const path = message.task_id ? "/team-tasks" : message.project_id ? "/team-projects" : "/workspace";
    return {
      id: `team-message-${message.id}`,
      agency_id: message.agency_id,
      actor_id: message.author_id,
      action: "message",
      target,
      detail: message.body,
      path,
      created_at: message.created_at,
    };
  });
}

/** Communication Hub remains local demo data, including messages added by the user. */
export function makeCommunicationLogs(
  agencyId: string,
  messages: Message[],
  clients: Pick<Client, "id" | "name">[],
  members: NamedMember[],
): AllLogEntry[] {
  return messages.map((message) => {
    const client = clients.find((item) => item.id === message.clientId);
    const actor = members.find((member) => member.display_name === message.from);
    return {
      id: `communication-${message.id}`,
      agency_id: agencyId,
      actor_id: actor?.user_id ?? null,
      actorName: message.from,
      action: "message",
      target: `${message.channel} · ${client?.name ?? "Client communication"}`,
      detail: `${message.text} · Status: ${message.status}`,
      path: "/communication",
      created_at: message.at,
      demo: true,
    };
  });
}
