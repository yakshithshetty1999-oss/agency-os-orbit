// Communications read operations — Supabase queries only.
// No React, no side effects beyond the database call.

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { ClientMessage, TeamMessage } from "./model";

type ClientMessageRow = Database["public"]["Tables"]["agency_client_messages"]["Row"];
type TeamMessageRow = Database["public"]["Tables"]["team_messages"]["Row"];

export interface ClientMessagesFilters {
  clientId?: string;
  channel?: string;
  status?: string;
  direction?: "inbound" | "outbound";
  limit?: number;
  offset?: number;
}

export interface TeamMessagesFilters {
  kind?: string;
  projectId?: string;
  taskId?: string;
  authorId?: string;
  limit?: number;
  offset?: number;
}

export async function fetchClientMessages(
  agencyId: string,
  filters: ClientMessagesFilters = {},
): Promise<{ data: ClientMessageRow[] | null; error: Error | null }> {
  let query = supabase
    .from("agency_client_messages")
    .select("*")
    .eq("agency_id", agencyId)
    .order("created_at", { ascending: true });

  if (filters.clientId) query = query.eq("client_id", filters.clientId);
  if (filters.channel) query = query.eq("channel", filters.channel);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.direction) query = query.eq("direction", filters.direction);
  if (filters.limit) query = query.limit(filters.limit);
  if (filters.offset)
    query = query.range(filters.offset, filters.offset + (filters.limit ?? 100) - 1);

  const { data, error } = await query;
  return { data, error: error ? new Error(error.message) : null };
}

export async function fetchClientMessagesByClient(
  agencyId: string,
  clientId: string,
  limit = 500,
): Promise<{ data: ClientMessageRow[] | null; error: Error | null }> {
  return fetchClientMessages(agencyId, { clientId, limit });
}

export async function fetchTeamMessages(
  agencyId: string,
  filters: TeamMessagesFilters = {},
): Promise<{ data: TeamMessageRow[] | null; error: Error | null }> {
  let query = supabase
    .from("team_messages")
    .select("*")
    .eq("agency_id", agencyId)
    .order("created_at", { ascending: true });

  if (filters.kind) query = query.eq("kind", filters.kind);
  if (filters.projectId) query = query.eq("project_id", filters.projectId);
  if (filters.taskId) query = query.eq("task_id", filters.taskId);
  if (filters.authorId) query = query.eq("author_id", filters.authorId);
  if (filters.limit) query = query.limit(filters.limit);
  if (filters.offset)
    query = query.range(filters.offset, filters.offset + (filters.limit ?? 100) - 1);

  const { data, error } = await query;
  return { data, error: error ? new Error(error.message) : null };
}

export async function fetchTeamAnnouncements(
  agencyId: string,
  limit = 100,
): Promise<{ data: TeamMessageRow[] | null; error: Error | null }> {
  return fetchTeamMessages(agencyId, { kind: "announcement", limit });
}

export async function fetchTeamMessagesByProject(
  agencyId: string,
  projectId: string,
  limit = 200,
): Promise<{ data: TeamMessageRow[] | null; error: Error | null }> {
  return fetchTeamMessages(agencyId, { projectId, limit });
}

export async function fetchTeamMessagesByTask(
  agencyId: string,
  taskId: string,
  limit = 200,
): Promise<{ data: TeamMessageRow[] | null; error: Error | null }> {
  return fetchTeamMessages(agencyId, { taskId, limit });
}

// Real-time subscription helpers
export function createClientMessagesSubscription(
  agencyId: string,
  clientId: string | undefined,
  onChange: () => void,
) {
  const channel = supabase
    .channel(
      `client-messages-${agencyId}-${clientId ?? "all"}-${Math.random().toString(36).slice(2, 8)}`,
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "agency_client_messages",
        filter: `agency_id=eq.${agencyId}`,
      },
      () => onChange(),
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}

export function createTeamMessagesSubscription(agencyId: string, onChange: () => void) {
  const channel = supabase
    .channel(`team-messages-${agencyId}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "team_messages", filter: `agency_id=eq.${agencyId}` },
      () => onChange(),
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}
