// Message composer — handles client and team message creation with channel transparency.

import { useState } from "react";
import { useSessionState } from "@/hooks/useSessionState";
import { Send, AlertCircle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { ClientMessageChannel, TeamMessageKind } from "@/lib/communications/model";
import {
  useInsertClientMessage,
  useInsertTeamMessage,
  CLIENT_MESSAGE_CHANNELS,
  TEAM_MESSAGE_KINDS,
  getChannelLabel,
  getChannelDeliveryStatus,
  getKindLabel,
} from "@/lib/communications/useWriteCommunications";

interface ClientMessageComposerProps {
  agencyId: string | undefined;
  userId: string | undefined;
  clientId: string | undefined;
  clientName: string | undefined;
  senderName: string;
  onSuccess?: () => void;
}

export function ClientMessageComposer({
  agencyId,
  userId,
  clientId,
  clientName,
  senderName,
  onSuccess,
}: ClientMessageComposerProps) {
  const [body, setBody] = useSessionState(`client-message:${clientId}`, "");
  const [channel, setChannel] = useState<ClientMessageChannel>("Portal");
  const [status, setStatus] = useState("Awaiting reply");
  const [direction, setDirection] = useState<"inbound" | "outbound">("outbound");

  const { insert, inserting, error, rlsBlocked } = useInsertClientMessage(
    agencyId,
    userId,
  );

  const channelStatus = getChannelDeliveryStatus(channel);
  const canSubmit = body.trim().length > 0 && clientId && agencyId && userId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    const result = await insert({
      client_id: clientId!,
      body: body.trim(),
      channel,
      direction,
      sender_name: senderName,
      status,
    });

    if (result.success) {
      setBody("");
      setStatus("Awaiting reply");
      onSuccess?.();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t p-4 space-y-4">
      <div>
        <Label htmlFor="message-body" className="block text-sm font-medium mb-1.5">
          Message
        </Label>
        <Textarea
          id="message-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={`Write a message or log a ${channel === "Portal" ? "portal message" : channel.toLowerCase()}…`}
          className="min-h-20"
          disabled={!clientId || !agencyId || !userId}
          aria-describedby="channel-status"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="channel" className="block text-sm font-medium mb-1.5">
            Channel
          </Label>
          <Select
            value={channel}
            onValueChange={(v) => setChannel(v as ClientMessageChannel)}
            disabled={!clientId}
          >
            <SelectTrigger id="channel">
              <SelectValue placeholder="Select channel" />
            </SelectTrigger>
            <SelectContent>
              {CLIENT_MESSAGE_CHANNELS.map((ch) => (
                <SelectItem key={ch} value={ch}>
                  {getChannelLabel(ch)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="direction" className="block text-sm font-medium mb-1.5">
            Direction
          </Label>
          <Select
            value={direction}
            onValueChange={(v) => setDirection(v as "inbound" | "outbound")}
            disabled={!clientId}
          >
            <SelectTrigger id="direction">
              <SelectValue placeholder="Select direction" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="outbound">Outbound (agency → client)</SelectItem>
              <SelectItem value="inbound">Inbound (client → agency)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="status" className="block text-sm font-medium mb-1.5">
            Status
          </Label>
          <Select value={status} onValueChange={setStatus} disabled={!clientId}>
            <SelectTrigger id="status">
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Awaiting reply">Awaiting reply</SelectItem>
              <SelectItem value="Replied">Replied</SelectItem>
              <SelectItem value="Follow-up">Follow-up</SelectItem>
              <SelectItem value="Closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Channel transparency notice */}
      <div
        id="channel-status"
        className={cn(
          "p-3 rounded-lg text-sm",
          channelStatus.connected
            ? "bg-green-50 border border-green-200"
            : "bg-amber-50 border border-amber-200",
        )}
      >
        <div className="flex items-start gap-2">
          {channelStatus.connected ? (
            <Info className="size-4 text-green-600 mt-0.5" />
          ) : (
            <AlertCircle className="size-4 text-amber-600 mt-0.5" />
          )}
          <div>
            <p className="font-medium">{channelStatus.label}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{channelStatus.description}</p>
            {!channelStatus.connected && channel !== "Meeting note" && (
              <p className="text-xs text-amber-700 mt-1">
                This message will be logged in the database only. External delivery requires a
                connected integration.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Permission / RLS status */}
      {error && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
          <div className="flex items-start gap-2">
            <AlertCircle className="size-4 mt-0.5" />
            <div>
              <p className="font-medium">Unable to save message</p>
              <p className="text-xs mt-0.5">{error}</p>
              {rlsBlocked && (
                <p className="text-xs mt-1">
                  This appears to be a permission issue. Contact your agency administrator.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {!clientId && (
        <div className="p-3 rounded-lg bg-muted/50 border border-muted text-sm text-muted-foreground">
          Select a client to compose a message.
        </div>
      )}

      {!agencyId && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
          <AlertCircle className="size-4" />
          <span className="ml-2">Agency context not available. Cannot send messages.</span>
        </div>
      )}

      {!userId && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
          <AlertCircle className="size-4" />
          <span className="ml-2">User not authenticated. Cannot send messages.</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button type="submit" disabled={!canSubmit || inserting} className="gap-2">
          {inserting ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Saving…
            </>
          ) : (
            <>
              <Send className="size-3.5" />
              {direction === "outbound" ? "Log message" : "Log inbound message"}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

interface TeamMessageComposerProps {
  agencyId: string | undefined;
  userId: string | undefined;
  projectId?: string | null;
  taskId?: string | null;
  canAnnounce?: boolean;
  onSuccess?: (() => void) | undefined;
}

export function TeamMessageComposer({
  agencyId,
  userId,
  projectId,
  taskId,
  canAnnounce = false,
  onSuccess,
}: TeamMessageComposerProps) {
  const draftFor = projectId ?? taskId ?? "team";
  const [body, setBody] = useSessionState(`team-message:${draftFor}`, "");
  const [kind, setKind] = useSessionState<TeamMessageKind>(`team-message-kind:${draftFor}`, "message");
  const [title, setTitle] = useSessionState(`team-message-title:${draftFor}`, "");
  const [mentions, setMentions] = useState<string[]>([]);

  const { insert, inserting, error, rlsBlocked } = useInsertTeamMessage(
    agencyId,
    userId,
  );

  const canSubmit =
    body.trim().length > 0 &&
    agencyId &&
    userId &&
    (kind !== "announcement" || title.trim().length > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    const result = await insert({
      body: body.trim(),
      kind,
      title: title.trim() || null,
      mentions,
      project_id: projectId ?? null,
      task_id: taskId ?? null,
    });

    if (result.success) {
      setBody("");
      setKind("message");
      setTitle("");
      setMentions([]);
      onSuccess?.();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t p-4 space-y-4">
      <div>
        <Label htmlFor="team-message-body" className="block text-sm font-medium mb-1.5">
          Message
        </Label>
        <Textarea
          id="team-message-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a team message or announcement…"
          className="min-h-20"
          disabled={!agencyId || !userId}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="team-message-kind" className="block text-sm font-medium mb-1.5">
            Type
          </Label>
          <Select
            value={kind}
            onValueChange={(v) => setKind(v as TeamMessageKind)}
            disabled={!agencyId}
          >
            <SelectTrigger id="team-message-kind">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {TEAM_MESSAGE_KINDS.filter((k) => k !== "announcement" || canAnnounce).map((k) => (
                <SelectItem key={k} value={k}>
                  {getKindLabel(k)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {(kind === "announcement" || kind === "project") && (
          <div>
            <Label htmlFor="team-message-title" className="block text-sm font-medium mb-1.5">
              Title (required for announcements)
            </Label>
            <input
              id="team-message-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement title"
              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
              disabled={!agencyId}
            />
          </div>
        )}
      </div>

      {projectId && (
        <div className="p-2 rounded bg-blue-50 border border-blue-200 text-xs text-blue-700">
          Linked to project: {projectId}
        </div>
      )}

      {taskId && (
        <div className="p-2 rounded bg-green-50 border border-green-200 text-xs text-green-700">
          Linked to task: {taskId}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
          <div className="flex items-start gap-2">
            <AlertCircle className="size-4 mt-0.5" />
            <div>
              <p className="font-medium">Unable to save message</p>
              <p className="text-xs mt-0.5">{error}</p>
              {rlsBlocked && (
                <p className="text-xs mt-1">
                  This appears to be a permission issue. Contact your agency administrator.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {!agencyId && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
          <AlertCircle className="size-4" />
          <span className="ml-2">Agency context not available. Cannot send messages.</span>
        </div>
      )}

      {!userId && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
          <AlertCircle className="size-4" />
          <span className="ml-2">User not authenticated. Cannot send messages.</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button type="submit" disabled={!canSubmit || inserting} className="gap-2">
          {inserting ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Posting…
            </>
          ) : (
            <>
              <Send className="size-3.5" />
              {kind === "announcement" ? "Post announcement" : "Post message"}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
