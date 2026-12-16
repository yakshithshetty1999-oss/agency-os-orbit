// Approvals write operations — Supabase UPDATE only.
// Uses existing workflow mechanisms. No direct status bypass.

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type {
  TaskApprovalDecisionPayload,
  MarketingInsightDecisionPayload,
  MarketingReportDecisionPayload,
} from "./model";
import { TASK_APPROVAL_STATUSES } from "./model";

type TeamTaskUpdate = Database["public"]["Tables"]["team_tasks"]["Update"];
type MarketingInsightUpdate = Database["public"]["Tables"]["marketing_insights"]["Update"];
type MarketingReportUpdate = Database["public"]["Tables"]["marketing_report_submissions"]["Update"];

function isRlsBlocked(error: { code?: string; message: string }) {
  const message = error.message.toLowerCase();
  return error.code === "42501" || message.includes("row-level security") || message.includes("policy");
}

export interface ApprovalDecisionResult {
  success: boolean;
  data: unknown | null;
  error: Error | null;
  rlsBlocked: boolean;
}

/**
 * Update task approval status
 * Uses the existing task approval workflow. The database trigger enforces review authority.
 */
export async function updateTaskApproval(
  agencyId: string,
  taskId: string,
  payload: TaskApprovalDecisionPayload,
): Promise<ApprovalDecisionResult> {
  // Validate approval status
  if (!(TASK_APPROVAL_STATUSES as readonly string[]).includes(payload.approval_status)) {
    return {
      success: false,
      data: null,
      error: new Error(`Invalid approval_status: ${payload.approval_status}`),
      rlsBlocked: false,
    };
  }

  const updatePayload: TeamTaskUpdate = {
    approval_status: payload.approval_status,
    ...(payload.status !== undefined ? { status: payload.status } : {}),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("team_tasks")
    .update(updatePayload)
    .eq("agency_id", agencyId)
    .eq("id", taskId)
    .select()
    .maybeSingle();

  if (error) {
    const rlsBlocked = isRlsBlocked(error);
    return {
      success: false,
      data: null,
      error: new Error(error.message),
      rlsBlocked,
    };
  }

  if (!data) {
    return {
      success: false,
      data: null,
      error: new Error("No matching task approval was updated, or access was denied."),
      rlsBlocked: false,
    };
  }

  return { success: true, data, error: null, rlsBlocked: false };
}

/**
 * Update marketing insight status
 * Uses the existing marketing workflow. The database trigger enforces review authority.
 */
export async function updateMarketingInsight(
  agencyId: string,
  insightId: string,
  payload: MarketingInsightDecisionPayload,
): Promise<ApprovalDecisionResult> {
  // Validate status
  const validStatuses = ["Draft", "Submitted", "Approved", "Revision Required"];
  if (!validStatuses.includes(payload.status)) {
    return {
      success: false,
      data: null,
      error: new Error(`Invalid status: ${payload.status}`),
      rlsBlocked: false,
    };
  }

  const updatePayload: MarketingInsightUpdate = {
    status: payload.status,
    ...(payload.feedback !== undefined ? { feedback: payload.feedback } : {}),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("marketing_insights")
    .update(updatePayload)
    .eq("agency_id", agencyId)
    .eq("id", insightId)
    .select()
    .maybeSingle();

  if (error) {
    const rlsBlocked = isRlsBlocked(error);
    return {
      success: false,
      data: null,
      error: new Error(error.message),
      rlsBlocked,
    };
  }

  if (!data) {
    return {
      success: false,
      data: null,
      error: new Error("No matching marketing insight was updated, or access was denied."),
      rlsBlocked: false,
    };
  }

  return { success: true, data, error: null, rlsBlocked: false };
}

/**
 * Update marketing report status
 * Uses the existing marketing workflow. The database trigger enforces review authority.
 */
export async function updateMarketingReport(
  agencyId: string,
  reportId: string,
  payload: MarketingReportDecisionPayload,
): Promise<ApprovalDecisionResult> {
  // Validate status
  const validStatuses = ["Draft", "Submitted", "Approved", "Revision Required"];
  if (!validStatuses.includes(payload.status)) {
    return {
      success: false,
      data: null,
      error: new Error(`Invalid status: ${payload.status}`),
      rlsBlocked: false,
    };
  }

  const updatePayload: MarketingReportUpdate = {
    status: payload.status,
    ...(payload.feedback !== undefined ? { feedback: payload.feedback } : {}),
    ...(payload.shared_with_brand !== undefined
      ? { shared_with_brand: payload.shared_with_brand }
      : {}),
    ...(payload.shared_by !== undefined ? { shared_by: payload.shared_by } : {}),
    ...(payload.shared_at !== undefined ? { shared_at: payload.shared_at } : {}),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("marketing_report_submissions")
    .update(updatePayload)
    .eq("agency_id", agencyId)
    .eq("id", reportId)
    .select()
    .maybeSingle();

  if (error) {
    const rlsBlocked = isRlsBlocked(error);
    return {
      success: false,
      data: null,
      error: new Error(error.message),
      rlsBlocked,
    };
  }

  if (!data) {
    return {
      success: false,
      data: null,
      error: new Error("No matching marketing report was updated, or access was denied."),
      rlsBlocked: false,
    };
  }

  return { success: true, data, error: null, rlsBlocked: false };
}

/**
 * Check if current user can approve tasks
 */
export async function canApproveTask(
  agencyId: string,
  userId: string,
  reviewerId?: string | null,
): Promise<boolean> {
  if (reviewerId && reviewerId === userId) return true;
  // Check if user is a reviewer or manager
  const { data: member, error: memberError } = await supabase
    .from("agency_members")
    .select("role_id")
    .eq("agency_id", agencyId)
    .eq("user_id", userId)
    .maybeSingle();

  if (memberError) throw new Error(memberError.message);
  if (!member) return false;

  // Check if role has review permission
  const { data: role, error: roleError } = await supabase
    .from("agency_roles")
    .select("permissions")
    .eq("id", member.role_id)
    .maybeSingle();

  if (roleError) throw new Error(roleError.message);
  return role?.permissions?.includes("tasks.review") ?? false;
}

/**
 * Check if current user can approve marketing insights/reports
 */
export async function canApproveMarketing(
  agencyId: string,
  userId: string,
  reviewerId?: string | null,
): Promise<boolean> {
  if (reviewerId && reviewerId === userId) return true;
  const { data: member, error: memberError } = await supabase
    .from("agency_members")
    .select("role_id")
    .eq("agency_id", agencyId)
    .eq("user_id", userId)
    .maybeSingle();

  if (memberError) throw new Error(memberError.message);
  if (!member) return false;

  const { data: role, error: roleError } = await supabase
    .from("agency_roles")
    .select("permissions")
    .eq("id", member.role_id)
    .maybeSingle();

  if (roleError) throw new Error(roleError.message);
  // Marketing approval typically requires reviewer or manager role
  return (
    role?.permissions?.includes("tasks.review") === true ||
    role?.permissions?.includes("insights.approve") === true
  );
}
