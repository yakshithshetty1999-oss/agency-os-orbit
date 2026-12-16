// Communications domain models — pure types and normalization logic.
// No side effects, no Supabase client, no React.

import type { Tables } from "@/integrations/supabase/types";

export type ClientMessage = Tables<"agency_client_messages">;
export type TeamMessage = Tables<"team_messages">;

// Normalized view for UI components
export interface NormalizedClientMessage {
  id: string;
  clientId: string;
  agencyId: string;
  body: string;
  channel: string;
  direction: "inbound" | "outbound";
  senderName: string;
  createdBy: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface NormalizedTeamMessage {
  id: string;
  agencyId: string;
  authorId: string;
  body: string;
  kind: string;
  title: string | null;
  mentions: string[];
  projectId: string | null;
  taskId: string | null;
  createdAt: string;
}

export type MessageKind = "announcement" | "message" | "task" | "project";

export function isAnnouncement(kind: string): kind is "announcement" {
  return kind === "announcement";
}

export function normalizeClientMessage(row: ClientMessage): NormalizedClientMessage {
  return {
    id: row.id,
    clientId: row.client_id,
    agencyId: row.agency_id,
    body: row.body,
    channel: row.channel,
    direction: row.direction === "inbound" ? "inbound" : "outbound",
    senderName: row.sender_name,
    createdBy: row.created_by,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function normalizeTeamMessage(row: TeamMessage): NormalizedTeamMessage {
  return {
    id: row.id,
    agencyId: row.agency_id,
    authorId: row.author_id,
    body: row.body,
    kind: row.kind,
    title: row.title,
    mentions: row.mentions ?? [],
    projectId: row.project_id,
    taskId: row.task_id,
    createdAt: row.created_at,
  };
}

export function groupClientMessagesByClient(
  messages: NormalizedClientMessage[],
): Map<string, NormalizedClientMessage[]> {
  const groups = new Map<string, NormalizedClientMessage[]>();
  for (const msg of messages) {
    const existing = groups.get(msg.clientId) ?? [];
    existing.push(msg);
    groups.set(msg.clientId, existing);
  }
  // Sort each group chronologically (oldest first)
  for (const [clientId, msgs] of groups) {
    msgs.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  return groups;
}

export function getClientConversationLatestMessage(
  groups: Map<string, NormalizedClientMessage[]>,
  clientId: string,
): NormalizedClientMessage | undefined {
  const msgs = groups.get(clientId);
  return msgs?.[msgs.length - 1];
}

export function hasUnreadClientMessages(
  groups: Map<string, NormalizedClientMessage[]>,
  clientId: string,
  _currentUserId: string,
): boolean {
  // The schema does not have a per-user read state.
  // We cannot determine unread status from the data alone.
  // This function exists for API compatibility but always returns false.
  return false;
}

export const CLIENT_MESSAGE_CHANNELS = [
  "Email",
  "WhatsApp",
  "Portal",
  "Meeting note",
  "Phone",
  "SMS",
] as const;
export type ClientMessageChannel = (typeof CLIENT_MESSAGE_CHANNELS)[number];

export const CLIENT_MESSAGE_STATUSES = [
  "Awaiting reply",
  "Replied",
  "Follow-up",
  "Closed",
] as const;
export type ClientMessageStatus = (typeof CLIENT_MESSAGE_STATUSES)[number];

export const TEAM_MESSAGE_KINDS = ["announcement", "message", "task", "project"] as const;
export type TeamMessageKind = (typeof TEAM_MESSAGE_KINDS)[number];

// Insert payload types (matching database Insert types)
export interface ClientMessageInsert {
  agency_id: string;
  client_id: string;
  body: string;
  channel: string;
  direction: "inbound" | "outbound";
  sender_name: string;
  created_by: string;
  status?: string;
}

export interface TeamMessageInsert {
  agency_id: string;
  author_id: string;
  body: string;
  kind?: string;
  title?: string | null;
  mentions?: string[];
  project_id?: string | null;
  task_id?: string | null;
}
