// Approvals read operations — Supabase queries only.
// No React, no side effects beyond the database call.

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { TASK_APPROVAL_STATUSES } from "./model";

type TeamTaskRow = Database["public"]["Tables"]["team_tasks"]["Row"];
type MarketingInsightRowDb = Database["public"]["Tables"]["marketing_insights"]["Row"];
type MarketingReportRowDb = Database["public"]["Tables"]["marketing_report_submissions"]["Row"];

export interface ApprovalFilters {
  clientId?: string;
  projectId?: string;
  taskId?: string;
  status?: string;
  sourceType?: "task" | "marketing_insight" | "marketing_report";
  limit?: number;
  offset?: number;
}

/**
 * Fetch task approvals for an agency
 */
export async function fetchTaskApprovals(
  agencyId: string,
  filters: {
    clientId?: string;
    projectId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  } = {},
): Promise<{ data: TeamTaskRow[] | null; error: Error | null }> {
  let query = supabase
    .from("team_tasks")
    .select("*")
    .eq("agency_id", agencyId)
    .order("created_at", { ascending: false });

  if (filters.clientId) query = query.eq("client_id", filters.clientId);
  if (filters.projectId) query = query.eq("project_id", filters.projectId);
  if (filters.status) query = query.eq("approval_status", filters.status);
  else query = query.in("approval_status", TASK_APPROVAL_STATUSES);
  if (filters.limit) query = query.limit(filters.limit);
  if (filters.offset)
    query = query.range(filters.offset, filters.offset + (filters.limit ?? 100) - 1);

  const { data, error } = await query;
  return { data, error: error ? new Error(error.message) : null };
}

/**
 * Fetch marketing insights for an agency
 */
export async function fetchMarketingInsights(
  agencyId: string,
  filters: { clientId?: string; status?: string; limit?: number; offset?: number } = {},
): Promise<{ data: MarketingInsightRowDb[] | null; error: Error | null }> {
  let query = supabase
    .from("marketing_insights")
    .select("*")
    .eq("agency_id", agencyId)
    .order("created_at", { ascending: false });

  if (filters.clientId) query = query.eq("client_id", filters.clientId);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.limit) query = query.limit(filters.limit);
  if (filters.offset)
    query = query.range(filters.offset, filters.offset + (filters.limit ?? 100) - 1);

  const { data, error } = await query;
  return { data, error: error ? new Error(error.message) : null };
}

/**
 * Fetch marketing report submissions for an agency
 */
export async function fetchMarketingReports(
  agencyId: string,
  filters: { clientId?: string; status?: string; limit?: number; offset?: number } = {},
): Promise<{ data: MarketingReportRowDb[] | null; error: Error | null }> {
  let query = supabase
    .from("marketing_report_submissions")
    .select("*")
    .eq("agency_id", agencyId)
    .order("created_at", { ascending: false });

  if (filters.clientId) query = query.eq("client_id", filters.clientId);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.limit) query = query.limit(filters.limit);
  if (filters.offset)
    query = query.range(filters.offset, filters.offset + (filters.limit ?? 100) - 1);

  const { data, error } = await query;
  return { data, error: error ? new Error(error.message) : null };
}

/**
 * Fetch agency members for name resolution
 */
export async function fetchAgencyMembers(
  agencyId: string,
): Promise<{ data: Array<{ user_id: string; display_name: string }> | null; error: Error | null }> {
  const { data, error } = await supabase
    .from("agency_members")
    .select("user_id, display_name")
    .eq("agency_id", agencyId);

  return { data, error: error ? new Error(error.message) : null };
}

/**
 * Fetch a single task approval by ID
 */
export async function fetchTaskApprovalById(
  agencyId: string,
  taskId: string,
): Promise<{ data: TeamTaskRow | null; error: Error | null }> {
  const { data, error } = await supabase
    .from("team_tasks")
    .select("*")
    .eq("agency_id", agencyId)
    .eq("id", taskId)
    .maybeSingle();

  return { data, error: error ? new Error(error.message) : null };
}

/**
 * Fetch a single marketing insight by ID
 */
export async function fetchMarketingInsightById(
  agencyId: string,
  insightId: string,
): Promise<{ data: MarketingInsightRowDb | null; error: Error | null }> {
  const { data, error } = await supabase
    .from("marketing_insights")
    .select("*")
    .eq("agency_id", agencyId)
    .eq("id", insightId)
    .maybeSingle();

  return { data, error: error ? new Error(error.message) : null };
}

/**
 * Fetch a single marketing report by ID
 */
export async function fetchMarketingReportById(
  agencyId: string,
  reportId: string,
): Promise<{ data: MarketingReportRowDb | null; error: Error | null }> {
  const { data, error } = await supabase
    .from("marketing_report_submissions")
    .select("*")
    .eq("agency_id", agencyId)
    .eq("id", reportId)
    .maybeSingle();

  return { data, error: error ? new Error(error.message) : null };
}

// Real-time subscription helpers
export function createTaskApprovalsSubscription(agencyId: string, onChange: () => void) {
  const channel = supabase
    .channel(`task-approvals-${agencyId}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "team_tasks", filter: `agency_id=eq.${agencyId}` },
      () => onChange(),
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}

export function createMarketingInsightsSubscription(agencyId: string, onChange: () => void) {
  const channel = supabase
    .channel(`marketing-insights-${agencyId}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "marketing_insights",
        filter: `agency_id=eq.${agencyId}`,
      },
      () => onChange(),
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}

export function createMarketingReportsSubscription(agencyId: string, onChange: () => void) {
  const channel = supabase
    .channel(`marketing-reports-${agencyId}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "marketing_report_submissions",
        filter: `agency_id=eq.${agencyId}`,
      },
      () => onChange(),
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}
