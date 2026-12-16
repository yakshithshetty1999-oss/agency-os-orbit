// Client conversation list — shows all clients with their latest message preview.

import { useMemo } from "react";
import { Search, MessageSquare, Mail, MessageCircle, Globe, Users, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ClientDot, Panel } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import type { NormalizedClientMessage, ClientMessageChannel } from "@/lib/communications/model";
import { getChannelDeliveryStatus } from "@/lib/communications/useWriteCommunications";
import React, { type ComponentType } from "react";

interface ClientConversationListProps {
  clients: { id: string; name: string; color: string; status: string }[];
  messages: NormalizedClientMessage[];
  selectedClientId: string | undefined;
  onSelectClient: (clientId: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filterChannel: string | undefined;
  onFilterChannel: (channel: string | undefined) => void;
  filterStatus?: string | undefined;
}

export function ClientConversationList({
  clients,
  messages,
  selectedClientId,
  onSelectClient,
  searchQuery,
  onSearchChange,
  filterChannel,
  onFilterChannel,
  filterStatus,
}: ClientConversationListProps) {
  const conversations = useMemo(() => {
    // Group messages by client
    const byClient = new Map<string, NormalizedClientMessage[]>();
    for (const msg of messages) {
      const existing = byClient.get(msg.clientId) ?? [];
      existing.push(msg);
      byClient.set(msg.clientId, existing);
    }

    // Sort each client's messages chronologically and get latest
    const result = clients
      .map((client) => {
        const allClientMessages = byClient.get(client.id) ?? [];
        const filteredMessages = allClientMessages.filter(
          (message) =>
            (!filterChannel || message.channel === filterChannel) &&
            (!filterStatus || message.status === filterStatus),
        );
        if ((filterChannel || filterStatus) && filteredMessages.length === 0) return null;
        const clientMessages =
          filterChannel || filterStatus ? filteredMessages : allClientMessages;
        clientMessages.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        const latest = clientMessages[clientMessages.length - 1];
        const awaitingReply = clientMessages.some(
          (message) => message.status === "Awaiting reply" && message.direction === "inbound",
        );
        return { client, latest, count: clientMessages.length, awaitingReply };
      })
      .filter((conversation): conversation is NonNullable<typeof conversation> => !!conversation)
      .filter(({ client }) => client.name.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => {
        // Sort: selected first, then awaiting reply, then by latest message date
        if (a.client.id === selectedClientId) return -1;
        if (b.client.id === selectedClientId) return 1;
        if (a.awaitingReply !== b.awaitingReply) return a.awaitingReply ? -1 : 1;
        const aDate = a.latest?.createdAt ?? "";
        const bDate = b.latest?.createdAt ?? "";
        return bDate.localeCompare(aDate);
      });

    return result;
  }, [clients, messages, searchQuery, selectedClientId, filterChannel, filterStatus]);

  const channels = ["Email", "WhatsApp", "Portal", "Meeting note", "Phone", "SMS"] as const;

  return (
    <Panel title="Conversations" bodyClass="p-0">
      <div className="border-b p-3">
        <Input
          aria-label="Search conversations"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search clients…"
        />
      </div>
      <div className="border-b px-3 py-2 text-xs text-muted-foreground flex flex-wrap gap-2">
        <span>Channel:</span>
        <Button
          variant={filterChannel === undefined ? "default" : "outline"}
          size="sm"
          className="h-7 px-2 text-[11px]"
          onClick={() => onFilterChannel(undefined)}
        >
          All
        </Button>
        {channels.map((ch) => (
          <Button
            key={ch}
            variant={filterChannel === ch ? "default" : "outline"}
            size="sm"
            className="h-7 px-2 text-[11px]"
            onClick={() => onFilterChannel(ch)}
          >
            {ch}
          </Button>
        ))}
      </div>
      <div className="max-h-[600px] overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">
            <MessageSquare className="size-8 mx-auto text-muted-foreground/50" />
            <p className="mt-2">No conversations found</p>
            <p className="text-xs">Try adjusting your search or filter</p>
          </div>
        ) : (
          conversations.map(({ client, latest, count, awaitingReply }) => {
            const isSelected = selectedClientId === client.id;
            const channelIcon = latest ? getChannelIcon(latest.channel) : MessageSquare;
            const channelStatus = latest
              ? getChannelDeliveryStatus(latest.channel as ClientMessageChannel)
              : { connected: false, label: "Unknown", description: "" };

            return (
              <button
                key={client.id}
                onClick={() => onSelectClient(client.id)}
                className={cn(
                  "flex w-full items-start gap-2.5 border-b px-3 py-2.5 text-left last:border-0 hover:bg-secondary transition-colors",
                  isSelected && "bg-accent/60",
                )}
              >
                <ClientDot color={client.color} name={client.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="block truncate text-sm font-medium">{client.name}</span>
                    {awaitingReply && (
                      <span className="size-2 rounded-full bg-warning" title="Awaiting reply" />
                    )}
                    {latest &&
                      latest.status === "Awaiting reply" &&
                      latest.direction === "inbound" && (
                        <Badge variant="secondary" className="text-[10px] ml-auto">
                          Awaiting reply
                        </Badge>
                      )}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <ChannelIconWrapper icon={channelIcon} size={3} />
                    <span className="truncate">
                      {latest?.body?.slice(0, 80) ?? "No messages yet"}
                    </span>
                  </div>
                  {latest && (
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span>{fmtDate(latest.createdAt)}</span>
                      <Badge variant="outline" className="gap-1 font-normal text-[10px] h-4 px-1.5">
                        <ChannelIconWrapper icon={channelIcon} size={2.5} />
                        {latest.channel}
                        {!channelStatus.connected && <span className="text-destructive">●</span>}
                      </Badge>
                    </div>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </Panel>
  );
}

function ChannelIconWrapper({
  icon,
  size,
}: {
  icon: React.ComponentType<{ className?: string }>;
  size: number;
}) {
  return React.createElement(icon, { className: `size-${size}` });
}

function getChannelIcon(channel: string) {
  switch (channel) {
    case "Email":
      return Mail;
    case "WhatsApp":
      return MessageCircle;
    case "Portal":
      return Globe;
    case "Meeting note":
      return Users;
    case "Phone":
      return Users;
    case "SMS":
      return MessageSquare;
    default:
      return MessageSquare;
  }
}
