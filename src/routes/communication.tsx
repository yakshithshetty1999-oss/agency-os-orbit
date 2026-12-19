import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSessionState } from "@/hooks/useSessionState";
import { useMemo, useState } from "react";
import { z } from "zod";
import { PageHeader, Panel, EmptyState } from "@/components/app/ui-bits";
import {
  ClientConversationList,
  ClientMessageComposer,
  MessageTimeline,
  TeamMessagesView,
} from "@/components/communications";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTeam } from "@/components/team/useTeam";
import {
  CLIENT_MESSAGE_CHANNELS,
  CLIENT_MESSAGE_STATUSES,
} from "@/lib/communications/model";
import {
  useClientMessages,
  useTeamAnnouncements,
  useTeamMessages,
} from "@/lib/communications/useCommunications";
import { seo } from "@/lib/seo";

const searchSchema = z.object({
  tab: z.enum(["clients", "team"]).optional(),
  client: z.string().optional(),
  channel: z.enum(CLIENT_MESSAGE_CHANNELS).optional(),
  status: z.enum(CLIENT_MESSAGE_STATUSES).optional(),
});

export const Route = createFileRoute("/communication")({
  validateSearch: searchSchema,
  head: () =>
    seo(
      "Communication Hub",
      "Agency client-message records and internal team conversations.",
    ),
  component: CommunicationHub,
});

function CommunicationHub() {
  const team = useTeam();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [clientSearch, setClientSearch] = useSessionState("client-q", "");
  const agencyId = team.data?.agency.id;
  const userId = team.user?.id;
  const clientMessages = useClientMessages(agencyId, {
    ...(search.channel ? { channel: search.channel } : {}),
    ...(search.status ? { status: search.status } : {}),
  });
  const teamMessages = useTeamMessages(agencyId);
  const announcements = useTeamAnnouncements(agencyId);

  const clients = useMemo(() => {
    const ids = new Set([
      ...(team.data?.me.client_ids ?? []),
      ...(team.data?.tasks.map((task) => task.client_id) ?? []),
      ...(team.data?.projects.map((project) => project.client_id) ?? []),
      ...clientMessages.messages.map((message) => message.clientId),
    ]);
    return Array.from(ids)
      .filter((id): id is string => !!id)
      .sort()
      .map((id) => ({ id, name: id, color: "blue", status: "Active" }));
  }, [team.data?.me.client_ids, team.data?.tasks, team.data?.projects, clientMessages.messages]);

  const selectedClientId =
    search.client && clients.some((client) => client.id === search.client)
      ? search.client
      : clients[0]?.id;
  const conversation = selectedClientId
    ? clientMessages.groups.get(selectedClientId) ?? []
    : [];
  const tab = search.tab ?? "clients";

  const updateSearch = (patch: {
    tab?: "clients" | "team" | undefined;
    client?: string | undefined;
    channel?: (typeof CLIENT_MESSAGE_CHANNELS)[number] | undefined;
    status?: (typeof CLIENT_MESSAGE_STATUSES)[number] | undefined;
  }) => {
    void navigate({
      to: "/communication",
      search: { ...search, ...patch },
      replace: true,
    });
  };

  if (team.state === "loading") {
    return <p className="p-6 text-sm text-muted-foreground">Loading agency communication…</p>;
  }
  if (team.state === "signed-out" || team.state === "no-agency") {
    return <EmptyState title="Agency team required" hint="Join or create an agency team to view communications." />;
  }
  if (team.state === "error" || !team.data) {
    return <p role="alert" className="p-6 text-sm text-destructive">Unable to load agency context: {team.error ?? "Unknown error"}</p>;
  }

  return (
    <>
      <PageHeader
        title="Communication Hub"
        description="Client message records and internal team conversations, kept separate from demo browser data."
      />
      <p className="mb-4 rounded-md border border-dashed p-3 text-xs text-muted-foreground">
        Messages are recorded in Agency OS only. Email and WhatsApp are not delivered, and this hub is not connected to the separate Brand OS portal.
      </p>
      <Tabs
        value={tab}
        onValueChange={(value) => updateSearch({ tab: value as "clients" | "team" })}
        className="mb-4"
      >
        <TabsList>
          <TabsTrigger value="clients">Client conversations</TabsTrigger>
          <TabsTrigger value="team">Team messages</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "clients" ? (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <label htmlFor="client-message-status" className="text-sm text-muted-foreground">Status</label>
            <Select
              value={search.status ?? "all"}
              onValueChange={(value) =>
                updateSearch({
                  status: value === "all" ? undefined : (value as (typeof CLIENT_MESSAGE_STATUSES)[number]),
                })
              }
            >
              <SelectTrigger id="client-message-status" className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {CLIENT_MESSAGE_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>{status}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {clientMessages.error && (
            <p role="alert" className="mb-3 rounded-md border border-destructive/40 p-3 text-sm text-destructive">
              Unable to load client messages: {clientMessages.error}
            </p>
          )}
          {clients.length === 0 ? (
            <EmptyState
              title="No authorized client IDs available"
              hint="Client conversations appear here when the current account has assigned client records or existing messages."
            />
          ) : (
            <div className="grid min-h-[32rem] gap-4 lg:grid-cols-[minmax(15rem,0.8fr)_minmax(0,1.8fr)_minmax(15rem,0.8fr)]">
              <ClientConversationList
                clients={clients}
                messages={clientMessages.messages}
                selectedClientId={selectedClientId}
                onSelectClient={(clientId) => updateSearch({ client: clientId })}
                searchQuery={clientSearch}
                onSearchChange={setClientSearch}
                filterChannel={search.channel}
                onFilterChannel={(channel) =>
                  updateSearch({
                    channel: channel as (typeof CLIENT_MESSAGE_CHANNELS)[number] | undefined,
                  })
                }
                filterStatus={search.status}
              />
              <Panel title={selectedClientId ?? "Conversation"} bodyClass="flex min-h-[32rem] flex-col p-0">
                {clientMessages.loading && !clientMessages.loaded ? (
                  <p className="p-6 text-sm text-muted-foreground">Loading messages…</p>
                ) : (
                  <MessageTimeline
                    messages={conversation}
                    currentUserId={userId ?? ""}
                    loading={clientMessages.loading}
                  />
                )}
                <ClientMessageComposer
                  agencyId={agencyId}
                  userId={userId}
                  clientId={selectedClientId}
                  clientName={selectedClientId}
                  senderName={team.data.me.display_name || team.user?.email || "Agency member"}
                  onSuccess={() => void clientMessages.reload()}
                />
              </Panel>
              <Panel title="Delivery status">
                <p className="text-sm text-muted-foreground">
                  The current schema stores message records but has no external delivery connector or read-state field.
                </p>
                <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                  <li>Email, WhatsApp and SMS: log only</li>
                  <li>Portal: Agency OS record only</li>
                  <li>Meeting notes, calls: internal records</li>
                </ul>
              </Panel>
            </div>
          )}
        </>
      ) : (
        <>
          {(teamMessages.error || announcements.error) && (
            <p role="alert" className="mb-3 rounded-md border border-destructive/40 p-3 text-sm text-destructive">
              Unable to load team messages: {[teamMessages.error, announcements.error].filter(Boolean).join("; ")}
            </p>
          )}
          {(!teamMessages.loaded || !announcements.loaded) ? (
            <p className="p-6 text-sm text-muted-foreground">Loading team messages…</p>
          ) : (
            <Panel title="Team conversation" bodyClass="h-[min(70vh,48rem)] min-h-[28rem] p-0">
              <TeamMessagesView
                messages={teamMessages.messages}
                announcements={announcements.announcements}
                currentUserId={userId ?? ""}
                agencyId={agencyId}
                userId={userId}
                canAnnounce={team.can("announce")}
                nameOf={team.nameOf}
                onPostMessage={() => {
                  void teamMessages.reload();
                  void announcements.reload();
                }}
              />
            </Panel>
          )}
        </>
      )}
    </>
  );
}
