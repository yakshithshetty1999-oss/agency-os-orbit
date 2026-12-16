// Communications write operations — Supabase INSERT only.
// Verifies RLS and required columns before attempting insert.
// No React, no side effects beyond the database call.

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { ClientMessageInsert, TeamMessageInsert } from "./model";

type ClientMessageInsertRow = Database["public"]["Tables"]["agency_client_messages"]["Insert"];
type TeamMessageInsertRow = Database["public"]["Tables"]["team_messages"]["Insert"];

export interface InsertClientMessageResult {
  success: boolean;
  data: ClientMessageInsertRow | null;
  error: Error | null;
  rlsBlocked: boolean;
}

export interface InsertTeamMessageResult {
  success: boolean;
  data: TeamMessageInsertRow | null;
  error: Error | null;
  rlsBlocked: boolean;
}

/**
 * Insert a client message record.
 * Does NOT send the message externally — only logs it in the database.
 * External delivery (Email, WhatsApp) requires separate integration.
 */
export async function insertClientMessage(
  payload: ClientMessageInsert,
): Promise<InsertClientMessageResult> {
  // Validate required fields
  if (!payload.agency_id) {
    return {
      success: false,
      data: null,
      error: new Error("agency_id is required"),
      rlsBlocked: false,
    };
  }
  if (!payload.client_id) {
    return {
      success: false,
      data: null,
      error: new Error("client_id is required"),
      rlsBlocked: false,
    };
  }
  if (!payload.body?.trim()) {
    return { success: false, data: null, error: new Error("body is required"), rlsBlocked: false };
  }
  if (!payload.channel) {
    return {
      success: false,
      data: null,
      error: new Error("channel is required"),
      rlsBlocked: false,
    };
  }
  if (!payload.direction) {
    return {
      success: false,
      data: null,
      error: new Error("direction is required"),
      rlsBlocked: false,
    };
  }
  if (!payload.sender_name?.trim()) {
    return {
      success: false,
      data: null,
      error: new Error("sender_name is required"),
      rlsBlocked: false,
    };
  }
  if (!payload.created_by) {
    return {
      success: false,
      data: null,
      error: new Error("created_by is required"),
      rlsBlocked: false,
    };
  }

  const insertPayload: ClientMessageInsertRow = {
    agency_id: payload.agency_id,
    client_id: payload.client_id,
    body: payload.body.trim(),
    channel: payload.channel,
    direction: payload.direction,
    sender_name: payload.sender_name.trim(),
    created_by: payload.created_by,
    status: payload.status ?? "Awaiting reply",
  };

  const { data, error } = await supabase
    .from("agency_client_messages")
    .insert(insertPayload)
    .select()
    .maybeSingle();

  if (error) {
    const rlsBlocked =
      error.code === "42501" ||
      error.message.includes("row-level security") ||
      error.message.includes("policy");
    return {
      success: false,
      data: null,
      error: new Error(error.message),
      rlsBlocked,
    };
  }

  return { success: true, data, error: null, rlsBlocked: false };
}

/**
 * Insert a team message (internal communication, announcement, task-linked, or project-linked).
 */
export async function insertTeamMessage(
  payload: TeamMessageInsert,
): Promise<InsertTeamMessageResult> {
  // Validate required fields
  if (!payload.agency_id) {
    return {
      success: false,
      data: null,
      error: new Error("agency_id is required"),
      rlsBlocked: false,
    };
  }
  if (!payload.author_id) {
    return {
      success: false,
      data: null,
      error: new Error("author_id is required"),
      rlsBlocked: false,
    };
  }
  if (!payload.body?.trim()) {
    return { success: false, data: null, error: new Error("body is required"), rlsBlocked: false };
  }

  // Validate kind if provided
  const validKinds = ["announcement", "message", "task", "project"];
  if (payload.kind && !validKinds.includes(payload.kind)) {
    return {
      success: false,
      data: null,
      error: new Error(`Invalid kind: ${payload.kind}. Must be one of: ${validKinds.join(", ")}`),
      rlsBlocked: false,
    };
  }

  // Validate project_id exists if provided (optional - could check via FK)
  // Validate task_id exists if provided (optional - could check via FK)

  const insertPayload: TeamMessageInsertRow = {
    agency_id: payload.agency_id,
    author_id: payload.author_id,
    body: payload.body.trim(),
    kind: payload.kind ?? "message",
    title: payload.title ?? null,
    mentions: payload.mentions ?? [],
    project_id: payload.project_id ?? null,
    task_id: payload.task_id ?? null,
  };

  const { data, error } = await supabase
    .from("team_messages")
    .insert(insertPayload)
    .select()
    .maybeSingle();

  if (error) {
    const rlsBlocked =
      error.code === "42501" ||
      error.message.includes("row-level security") ||
      error.message.includes("policy");
    return {
      success: false,
      data: null,
      error: new Error(error.message),
      rlsBlocked,
    };
  }

  return { success: true, data, error: null, rlsBlocked: false };
}

/**
 * Check if the current user can insert client messages.
 * This verifies RLS policy by attempting a test query.
 * In practice, the INSERT will fail with RLS error if not authorized.
 */
export async function canInsertClientMessage(agencyId: string, userId: string): Promise<boolean> {
  // Check if user is a member of the agency
  const { data: member } = await supabase
    .from("agency_members")
    .select("id")
    .eq("agency_id", agencyId)
    .eq("user_id", userId)
    .maybeSingle();

  return !!member;
}

/**
 * Check if the current user can insert team messages.
 */
export async function canInsertTeamMessage(agencyId: string, userId: string): Promise<boolean> {
  // Check if user is a member of the agency
  const { data: member } = await supabase
    .from("agency_members")
    .select("id")
    .eq("agency_id", agencyId)
    .eq("user_id", userId)
    .maybeSingle();

  return !!member;
}
