import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables, TablesInsert } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";

export const LEAVE_STATUSES = ["Pending", "Approved", "Rejected"] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];
export type ReviewDecision = Extract<LeaveStatus, "Approved" | "Rejected">;

/** Base generated type. Kept compatible with the pre-workflow schema. */
export type TLeave = Tables<"team_leave">;

/** The workflow columns are added by the local 0032 migration and read through a local adapter. */
export type TLeaveWorkflow = TLeave & {
  status?: LeaveStatus | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_note?: string | null;
};

/** Minimal, approved-only data returned by get_team_leave_availability. */
export type TLeaveAvailability = {
  user_id: string;
  start_date: string;
  end_date: string;
};

type LeaveWorkflowTable = Omit<
  Database["public"]["Tables"]["team_leave"],
  "Row" | "Insert" | "Update"
> & {
  Row: TLeaveWorkflow;
  Insert: TablesInsert<"team_leave">;
  Update: Partial<TLeaveWorkflow>;
};

type DatabaseWithLeaveWorkflow = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables" | "Functions"> & {
    Tables: Database["public"]["Tables"] & {
      team_leave: LeaveWorkflowTable;
    };
    Functions: Database["public"]["Functions"] & {
      get_team_leave_availability: {
        Args: { _agency_id: string };
        Returns: TLeaveAvailability[];
      };
      review_team_leave_request: {
        Args: {
          _leave_id: string;
          _status: ReviewDecision;
          _review_note: string | null;
        };
        Returns: string;
      };
    };
  };
};

/**
 * Typed adapter for the local migration. The generated types file is intentionally
 * left untouched; this follows the same pattern as the departments adapter.
 */
export const leaveClient = supabase as unknown as SupabaseClient<DatabaseWithLeaveWorkflow>;

export function isLeaveStatus(value: unknown): value is LeaveStatus {
  return typeof value === "string" && LEAVE_STATUSES.some((status) => status === value);
}

/** Old rows and mocked/pre-migration rows are treated as pending rather than hidden. */
export type LeaveStatusInput = {
  status?: unknown;
};

export function normalizeLeaveStatus(leave: LeaveStatusInput): LeaveStatus {
  return isLeaveStatus(leave.status) ? leave.status : "Pending";
}
export function leaveDateRangeIsValid(startDate: string, endDate: string): boolean {
  return Boolean(startDate) && Boolean(endDate) && startDate <= endDate;
}

export function myLeaveRequests<T extends Pick<TLeaveWorkflow, "user_id">>(
  leaves: readonly T[],
  userId: string | null | undefined,
): T[] {
  if (!userId) return [];
  return leaves.filter((leave) => leave.user_id === userId);
}

export function pendingLeaveRequestsForManager<
  T extends Pick<TLeaveWorkflow, "user_id" | "status">,
>(leaves: readonly T[], userId: string | null | undefined, canManage: boolean): T[] {
  if (!canManage || !userId) return [];
  return leaves.filter(
    (leave) => leave.user_id !== userId && normalizeLeaveStatus(leave) === "Pending",
  );
}

export function canReviewLeave(
  leave: Pick<TLeaveWorkflow, "user_id" | "status">,
  userId: string | null | undefined,
  canManage: boolean,
): boolean {
  return (
    Boolean(userId) &&
    canManage &&
    leave.user_id !== userId &&
    normalizeLeaveStatus(leave) === "Pending"
  );
}

/** Inclusive date-range overlap used for today's approved availability. */
export function isOnLeaveOn(
  leave: Pick<TLeaveWorkflow, "start_date" | "end_date">,
  date: string,
): boolean {
  return leave.start_date <= date && leave.end_date >= date;
}

/** Counts unique people, not leave rows, for the current-day availability summary. */
export function uniqueMembersOnLeave(
  availability: readonly TLeaveAvailability[],
  date: string,
): string[] {
  const ids = new Set<string>();
  availability.forEach((leave) => {
    if (isOnLeaveOn(leave, date)) ids.add(leave.user_id);
  });
  return [...ids];
}

export function expandLeaveDates(leave: Pick<TLeaveWorkflow, "start_date" | "end_date">): string[] {
  const start = Date.parse(`${leave.start_date}T00:00:00Z`);
  const end = Date.parse(`${leave.end_date}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return [];

  const dates: string[] = [];
  for (let cursor = start; cursor <= end; cursor += 24 * 60 * 60 * 1000) {
    dates.push(new Date(cursor).toISOString().slice(0, 10));
  }
  return dates;
}
