// Notifications domain models — pure types and normalization logic.
// No side effects, no Supabase client, no React.

import type { Tables } from "@/integrations/supabase/types";
import { ClipboardList, CheckCircle, BarChart2, Cpu, Bell, type LucideIcon } from "lucide-react";

export type TeamNotificationRow = Tables<"team_notifications">;

// Normalized view for UI components
export interface NormalizedNotification {
  id: string;
  agencyId: string;
  userId: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
  // Derived category (added at runtime by hooks)
  category?: NotificationCategory;
}

// Derived category from title/body/link inspection
// Since there's no dedicated category column, we infer from available data
export type NotificationCategory = "Task" | "Approval" | "Marketing" | "System" | "General";

export function classifyNotification(notification: NormalizedNotification): NotificationCategory {
  const text =
    `${notification.title} ${notification.body} ${notification.link ?? ""}`.toLowerCase();

  if (
    text.includes("task") ||
    text.includes("assignment") ||
    text.includes("assigned") ||
    text.includes("deadline")
  ) {
    return "Task";
  }

  if (
    text.includes("approval") ||
    text.includes("approve") ||
    text.includes("review") ||
    text.includes("pending")
  ) {
    return "Approval";
  }

  if (
    text.includes("marketing") ||
    text.includes("campaign") ||
    text.includes("insight") ||
    text.includes("report")
  ) {
    return "Marketing";
  }

  if (
    text.includes("system") ||
    text.includes("maintenance") ||
    text.includes("update") ||
    text.includes("migration")
  ) {
    return "System";
  }

  return "General";
}

export function normalizeNotification(row: Tables<"team_notifications">): NormalizedNotification {
  return {
    id: row.id,
    agencyId: row.agency_id,
    userId: row.user_id,
    title: row.title,
    body: row.body,
    link: row.link,
    read: row.read,
    createdAt: row.created_at,
  };
}

// Insert payload type (matching database Insert type)
export interface NotificationInsert {
  agency_id: string;
  user_id: string;
  title: string;
  body: string;
  link?: string | null;
  read?: boolean;
}

export const NOTIFICATION_CATEGORIES: ReadonlyArray<NotificationCategory> = [
  "Task",
  "Approval",
  "Marketing",
  "System",
  "General",
] as const;

export function getCategoryLabel(category: NotificationCategory): string {
  return category;
}

export function getCategoryIcon(category: NotificationCategory): LucideIcon {
  switch (category) {
    case "Task":
      return ClipboardList;
    case "Approval":
      return CheckCircle;
    case "Marketing":
      return BarChart2;
    case "System":
      return Cpu;
    case "General":
    default:
      return Bell;
  }
}
