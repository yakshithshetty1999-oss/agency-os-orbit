// Notifications read operations — Supabase queries only.
// No React, no side effects beyond the database call.

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { normalizeNotification, type NormalizedNotification } from "./model";

type TeamNotificationRow = Database["public"]["Tables"]["team_notifications"]["Row"];

export interface NotificationFilters {
  userId?: string;
  read?: boolean;
  limit?: number;
  offset?: number;
}

export async function fetchNotifications(
  agencyId: string,
  filters: NotificationFilters = {},
): Promise<{ data: NormalizedNotification[] | null; error: Error | null }> {
  let query = supabase
    .from("team_notifications")
    .select("*")
    .eq("agency_id", agencyId)
    .order("created_at", { ascending: false });

  if (filters.userId) query = query.eq("user_id", filters.userId);
  if (filters.read !== undefined) query = query.eq("read", filters.read);
  if (filters.limit) query = query.limit(filters.limit);
  if (filters.offset)
    query = query.range(filters.offset, filters.offset + (filters.limit ?? 100) - 1);

  const { data, error } = await query;
  if (error) return { data: null, error: new Error(error.message) };

  const normalized = (data ?? []).map(normalizeNotification);
  return { data: normalized, error: null };
}

export async function fetchNotificationsByUser(
  agencyId: string,
  userId: string,
  limit = 100,
): Promise<{ data: NormalizedNotification[] | null; error: Error | null }> {
  return fetchNotifications(agencyId, { userId, limit });
}

export async function fetchUnreadCount(
  agencyId: string,
  userId: string,
): Promise<{ data: number | null; error: Error | null }> {
  const { count, error } = await supabase
    .from("team_notifications")
    .select("*", { count: "exact", head: true })
    .eq("agency_id", agencyId)
    .eq("user_id", userId)
    .eq("read", false);

  if (error) return { data: null, error: new Error(error.message) };
  return { data: count ?? 0, error: null };
}

// Real-time subscription helpers
export function createNotificationsSubscription(
  agencyId: string,
  userId: string,
  onChange: () => void,
) {
  const channel = supabase
    .channel(`notifications-${agencyId}-${userId}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "team_notifications",
        filter: `user_id=eq.${userId}`,
      },
      () => onChange(),
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}
