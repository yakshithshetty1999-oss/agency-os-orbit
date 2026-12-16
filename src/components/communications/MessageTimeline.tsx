// Message timeline — displays conversation history for a client.

import { Mail, MessageCircle, Globe, Users, Phone, MessageSquare, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, EmptyState } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import type { NormalizedClientMessage, ClientMessageChannel } from "@/lib/communications/model";
import { getChannelDeliveryStatus } from "@/lib/communications/useWriteCommunications";
import React, { type ComponentType } from "react";

interface MessageTimelineProps {
  messages: NormalizedClientMessage[];
  currentUserId: string;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loading?: boolean;
}

export function MessageTimeline({
  messages,
  currentUserId,
  onLoadMore,
  hasMore,
  loading,
}: MessageTimelineProps) {
  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <EmptyState
          title="No conversation yet"
          hint="Select a client or send the first message below."
        />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 overflow-y-auto space-y-4 p-4" role="log" aria-live="polite">
        {messages.map((msg, index) => {
          const isOutbound = msg.direction === "outbound";
          const isCurrentUser = msg.createdBy === currentUserId;
          const channelIcon = getChannelIcon(msg.channel);
          const channelStatus = getChannelDeliveryStatus(msg.channel as ClientMessageChannel);

          return (
            <div
              key={msg.id}
              className={cn("flex gap-2.5 animate-fade-in", isOutbound && "flex-row-reverse")}
            >
              <Avatar name={msg.senderName} />
              <div
                className={cn(
                  "min-w-0 flex-1 max-w-[85%] rounded-lg border p-3",
                  isOutbound ? "bg-primary/5 border-primary/20" : "bg-muted/30",
                )}
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium">{msg.senderName}</span>
                  {isCurrentUser && <span className="text-primary text-[10px]">You</span>}
                  <Badge variant="outline" className="gap-1 font-normal h-4 px-1.5 text-[10px]">
                    <ChannelIconWrapper icon={channelIcon} size={2.5} />
                    {msg.channel}
                  </Badge>
                  <span className="text-muted-foreground">{fmtDate(msg.createdAt)}</span>
                  <Badge variant="secondary" className="ml-auto font-normal h-4 px-1.5 text-[10px]">
                    {msg.status}
                  </Badge>
                </div>
                <p className="mt-1.5 text-sm whitespace-pre-wrap break-words">{msg.body}</p>
                {!channelStatus.connected &&
                  msg.channel !== "Meeting note" && (
                    <div className="mt-2 flex items-center gap-1.5 text-[10px] text-warning">
                      <AlertCircle className="size-3" />
                      <span>
                        {msg.channel === "Email"
                          ? "Gmail"
                          : msg.channel === "WhatsApp"
                            ? "WhatsApp Business"
                            : "External"}{" "}
                        not connected — message logged only, not delivered
                      </span>
                    </div>
                  )}
              </div>
            </div>
          );
        })}
        {hasMore && !loading && onLoadMore && (
          <div className="text-center py-2">
            <Button variant="ghost" size="sm" onClick={onLoadMore}>
              Load earlier messages
            </Button>
          </div>
        )}
        {loading && <div className="text-center py-2 text-sm text-muted-foreground">Loading…</div>}
      </div>
    </div>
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
      return Phone;
    case "SMS":
      return MessageSquare;
    default:
      return MessageSquare;
  }
}
