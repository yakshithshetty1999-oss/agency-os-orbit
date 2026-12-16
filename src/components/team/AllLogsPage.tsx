import { useMemo } from "react";
import { useTeam } from "./useTeam";
import { ActivityDashboard } from "@/components/activity/ActivityDashboard";
import { useActivityEvents } from "@/lib/activity/useActivityEvents";
import { makeDemoActivityEntry, presentActivityEvent } from "@/lib/activity/presenters";
import { recordAgencyActivity } from "@/lib/activity/events";
import { useDemo } from "@/lib/demo/store";

export function AllLogsPage() {
  const team = useTeam();
  const clients = useDemo((state) => state.clients);
  const demoMessages = useDemo((state) => state.messages);
  const demoApprovals = useDemo((state) => state.approvals);
  const agencyId = team.data?.agency.id;
  const { events, loading, loaded, error, reload } = useActivityEvents({ product: "agency_os", agencyId });
  const names = useMemo(() => ({
    actors: Object.fromEntries(team.data?.members.map((member) => [member.user_id, member.display_name || member.email]) ?? []),
    clients: Object.fromEntries(clients.map((client) => [client.id, client.name])),
    projects: Object.fromEntries(team.data?.projects.map((project) => [project.id, project.name]) ?? []),
    tasks: Object.fromEntries(team.data?.tasks.map((task) => [task.id, task.title]) ?? []),
  }), [team.data?.members, team.data?.projects, team.data?.tasks, clients]);
  const entries = useMemo(() => {
    const real = events.map((event) => presentActivityEvent(event, names));
    const demos = demoMessages.map((message) => makeDemoActivityEntry({
      id: `demo-communication-${message.id}`,
      agency_id: agencyId ?? null,
      product_scope: "agency_os",
      actor_id: team.data?.members.find((member) => member.display_name === message.from)?.user_id ?? null,
      actor_name: message.from,
      category: "messages",
      event_type: "demo.communication",
      title: `${message.channel} · ${names.clients[message.clientId] ?? "Client communication"}`,
      description: `${message.text} · Status: ${message.status}`,
      entity_type: "demo_communication",
      entity_id: message.id,
      client_id: message.clientId,
      ...(names.clients[message.clientId] ? { client_name: names.clients[message.clientId]! } : {}),
      source_module: "communication",
      path: "/communication",
      occurred_at: message.at,
    }));
    const approvalDemos = demoApprovals.map((approval) =>
      makeDemoActivityEntry({
        id: `demo-approval-${approval.id}`,
        agency_id: agencyId ?? null,
        product_scope: "agency_os",
        actor_id:
          team.data?.members.find((member) => member.display_name === approval.requestedBy)
            ?.user_id ?? null,
        actor_name: approval.requestedBy,
        category: "approvals",
        event_type: "demo.approval",
        title: `${approval.type} approval - ${names.clients[approval.clientId] ?? approval.clientId}`,
        description: `${approval.description} - Status: ${approval.status}`,
        entity_type: "demo_approval",
        entity_id: approval.id,
        client_id: approval.clientId,
        ...(names.clients[approval.clientId]
          ? { client_name: names.clients[approval.clientId]! }
          : {}),
        source_module: "approvals",
        path: "/approvals",
        occurred_at: approval.submitted ?? new Date().toISOString(),
      }),
    );
    return [...real, ...demos, ...approvalDemos];
  }, [events, demoMessages, demoApprovals, names, agencyId, team.data?.members]);

  if (team.state === "signed-out") return <p className="p-6 text-sm text-muted-foreground">Sign in to see activity logs.</p>;
  if (team.state === "no-agency") return <p className="p-6 text-sm text-muted-foreground">Create or join an agency team first (My Workspace).</p>;
  if (!team.data) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;

  return <ActivityDashboard
    eyebrow="Agency OS"
    description={team.can("team.manage") ? "Real operational history, communications and append-only audit events across your authorised agency records." : "Your activity and the client, project and team records you are permitted to access."}
    entries={entries}
    loading={loading}
    loaded={loaded}
    error={error}
    onRefresh={() => void reload()}
    onExport={team.user ? () => void recordAgencyActivity(team.data!.agency.id, team.user!.id, {
      category: "system", event_type: "report.exported", title: "All Logs CSV exported",
      description: "Authorised activity records exported", source_module: "logs", path: "/logs", status: "Succeeded",
    }) : undefined}
  />;
}
