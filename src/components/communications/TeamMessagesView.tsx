// Team messages view — displays internal team messages and announcements.

import { useMemo, useState } from "react";
import { useSessionState } from "@/hooks/useSessionState";
import { Bell, MessageSquare, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Panel } from "@/components/app/ui-bits";
import { EmptyState } from "@/components/app/ui-bits";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import type { NormalizedTeamMessage } from "@/lib/communications/model";
import { TeamMessageComposer } from "./MessageComposer";
import React, { type ComponentType } from "react";

interface TeamMessagesViewProps {
  messages: NormalizedTeamMessage[];
  announcements: NormalizedTeamMessage[];
  currentUserId: string;
  agencyId: string | undefined;
  userId: string | undefined;
  projectId?: string | null;
  taskId?: string | null;
  onPostMessage?: () => void;
  canAnnounce?: boolean;
  nameOf?: (userId: string) => string;
}

export function TeamMessagesView({
  messages,
  announcements,
  currentUserId,
  agencyId,
  userId,
  projectId,
  taskId,
  onPostMessage,
  canAnnounce = false,
  nameOf = (userId) => userId,
}: TeamMessagesViewProps) {
  const [activeTab, setActiveTab] = useSessionState<"all" | "announcements" | "messages">("team-messages-tab", "all");
  const [searchQuery, setSearchQuery] = useSessionState("team-messages-q", "");
  const [filterKind, setFilterKind] = useSessionState<string>("team-messages-kind", "all");
  const setActiveTabString = (v: string) => setActiveTab(v as "all" | "announcements" | "messages");
  const setFilterKindString = (v: string) => setFilterKind(v);

  const allMessages = useMemo(
    () =>
      Array.from(new Map([...messages, ...announcements].map((message) => [message.id, message])).values())
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [messages, announcements],
  );

  const filteredMessages = useMemo(() => {
    const tabMessages = activeTab === "announcements"
      ? allMessages.filter((message) => message.kind === "announcement")
      : activeTab === "messages"
        ? allMessages.filter((message) => message.kind !== "announcement")
        : allMessages;
    return tabMessages.filter((msg) => {
      const matchesSearch =
        msg.body.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (msg.title?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
      const matchesKind = filterKind === "all" || msg.kind === filterKind;
      return matchesSearch && matchesKind;
    });
  }, [allMessages, activeTab, searchQuery, filterKind]);

  const kinds = Array.from(new Set(allMessages.map((m) => m.kind))).sort();

  return (
    <div className="flex flex-col h-full">
      <div className="border-b p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <Tabs value={activeTab} onValueChange={setActiveTabString} className="flex-1">
            <TabsList>
              <TabsTrigger value="all">All ({allMessages.length})</TabsTrigger>
              <TabsTrigger value="announcements">
                Announcements ({allMessages.filter((message) => message.kind === "announcement").length})
              </TabsTrigger>
              <TabsTrigger value="messages">
                Messages ({allMessages.filter((message) => message.kind !== "announcement").length})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search messages…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
          <Select value={filterKind} onValueChange={setFilterKindString}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {kinds.map((k) => (
                <SelectItem key={k} value={k}>
                  {k.charAt(0).toUpperCase() + k.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {(searchQuery || filterKind !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setFilterKind("all");
              }}
              className="gap-1"
            >
              <X className="size-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredMessages.length === 0 ? (
          <EmptyState
            title={
              searchQuery || filterKind !== "all" ? "No messages match" : "No team messages yet"
            }
            hint={
              searchQuery || filterKind !== "all"
                ? "Try adjusting your search or filter"
                : "Start the conversation with your team"
            }
          />
        ) : (
          filteredMessages.map((msg) => (
            <TeamMessageItem key={msg.id} message={msg} currentUserId={currentUserId} nameOf={nameOf} />
          ))
        )}
      </div>

      {agencyId && userId && (
        <TeamMessageComposer
          agencyId={agencyId}
          userId={userId}
          projectId={projectId ?? null}
          taskId={taskId ?? null}
          canAnnounce={canAnnounce}
          onSuccess={onPostMessage ?? undefined}
        />
      )}
    </div>
  );
}

function TeamMessageItem({
  message,
  currentUserId,
  nameOf,
}: {
  message: NormalizedTeamMessage;
  currentUserId: string;
  nameOf: (userId: string) => string;
}) {
  const isAnnouncement = message.kind === "announcement";
  const isCurrentUser = message.authorId === currentUserId;
  const kindIcon = isAnnouncement ? Bell : MessageSquare;
  const kindColor = isAnnouncement
    ? "text-amber-600 bg-amber-50 border-amber-200"
    : "text-primary bg-primary/5 border-primary/10";

  return (
    <div
      className={cn(
        "rounded-lg border p-4 animate-fade-in",
        isAnnouncement && "border-l-4 border-amber-400",
      )}
    >
      <div className="flex flex-wrap items-start gap-3">
        <div
          className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", kindColor)}
        >
          <ChannelIconWrapper icon={kindIcon} size={4} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {isAnnouncement && (
              <Badge variant="secondary" className="gap-1">
                <Bell className="size-2.5" />
                Announcement
              </Badge>
            )}
            <span className="font-medium">
              {message.authorId === currentUserId ? "You" : nameOf(message.authorId)}
            </span>
            {message.title && <span className="font-semibold text-primary">{message.title}</span>}
            <span className="text-muted-foreground text-xs">{fmtDate(message.createdAt)}</span>
            {message.projectId && (
              <Badge variant="outline" className="text-[10px]">
                Project: {message.projectId.slice(0, 8)}
              </Badge>
            )}
            {message.taskId && (
              <Badge variant="outline" className="text-[10px]">
                Task: {message.taskId.slice(0, 8)}
              </Badge>
            )}
            {message.mentions.length > 0 && (
              <Badge variant="outline" className="text-[10px]">
                Mentions: {message.mentions.join(", ")}
              </Badge>
            )}
          </div>
          <p className="mt-2 text-sm whitespace-pre-wrap break-words">{message.body}</p>
        </div>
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
