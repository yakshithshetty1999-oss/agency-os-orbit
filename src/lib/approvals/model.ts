// Approvals domain models — pure types and normalization logic.
// No side effects, no Supabase client, no React.

import type { Tables } from "@/integrations/supabase/types";

export type TaskApprovalRow = Tables<"team_tasks">;
export type MarketingInsightRow = Tables<"marketing_insights">;
export type MarketingReportRow = Tables<"marketing_report_submissions">;

// Source types for unified approval queue
export type ApprovalSourceType = "task" | "marketing_insight" | "marketing_report" | "client_demo";

export interface NormalizedApproval {
  // Core identifiers
  id: string;
  sourceType: ApprovalSourceType;
  sourceId: string; // original record ID from source table

  // Display fields
  title: string;
  description: string;
  type: string; // e.g., "Task", "Marketing Insight", "Marketing Report", "Creative", "Budget", etc.

  // Relationships
  agencyId: string;
  clientId: string | null;
  projectId: string | null;
  taskId: string | null;

  // People
  requestedBy: string; // display name
  requestedById: string | null; // user ID
  reviewerId: string | null;
  reviewerName: string | null;

  // Status workflow
  status: string;
  approvalStatus: string | null; // for tasks

  // Dates
  submittedAt: string | null;
  deadline: string | null;
  createdAt: string;
  updatedAt: string;

  // Additional metadata
  attachment: string | null;
  priority: string | null;
  kpiAffected: string | null;
  channel: string | null;
  platform: string | null;

  // Comments/history
  comments: Array<{ by: string; text: string; at: string }>;

  // Flags
  isDemo: boolean;
}

// Task approval statuses from the workflow
export const TASK_APPROVAL_STATUSES = [
  "Pending",
  "Approved",
  "Rejected",
  "Changes requested",
] as const;
export type TaskApprovalStatus = (typeof TASK_APPROVAL_STATUSES)[number];

// Marketing insight/report statuses
export const MARKETING_WORKFLOW_STATUSES = [
  "Draft",
  "Submitted",
  "Approved",
  "Revision Required",
] as const;
export type MarketingWorkflowStatus = (typeof MARKETING_WORKFLOW_STATUSES)[number];

// Client demo approval statuses (from demo data)
export const CLIENT_DEMO_STATUSES = [
  "Pending",
  "Approved",
  "Rejected",
  "Changes requested",
] as const;
export type ClientDemoStatus = (typeof CLIENT_DEMO_STATUSES)[number];

// Unified status for display
export const UNIFIED_STATUSES = [
  "Pending",
  "Submitted",
  "Approved",
  "Rejected",
  "Changes requested",
  "Revision Required",
  "Draft",
  "Pending Review",
] as const;

/**
 * Normalize a task approval record
 */
export function normalizeTaskApproval(
  row: TaskApprovalRow,
  reviewerName: string | null | undefined = null,
): NormalizedApproval {
  return {
    id: row.id,
    sourceType: "task",
    sourceId: row.id,
    title: row.title,
    description: row.description,
    type: "Task",
    agencyId: row.agency_id,
    clientId: row.client_id,
    projectId: row.project_id,
    taskId: row.id,
    requestedBy: row.created_by,
    requestedById: row.created_by,
    reviewerId: row.reviewer_id,
    reviewerName,
    status: row.approval_status || row.status,
    approvalStatus: row.approval_status,
    submittedAt: row.created_at,
    deadline: row.deadline,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    attachment: null,
    priority: row.priority,
    kpiAffected: null,
    channel: null,
    platform: null,
    comments: [],
    isDemo: false,
  };
}

/**
 * Normalize a marketing insight record
 */
export function normalizeMarketingInsight(
  row: MarketingInsightRow,
  reviewerName: string | null | undefined = null,
): NormalizedApproval {
  return {
    id: row.id,
    sourceType: "marketing_insight",
    sourceId: row.id,
    title: row.observation.slice(0, 80) + (row.observation.length > 80 ? "…" : ""),
    description: `${row.observation}\n\nRecommendation: ${row.recommendation}\n\nExpected Outcome: ${row.expected_outcome}\n\nEvidence: ${row.evidence}`,
    type: "Marketing Insight",
    agencyId: row.agency_id,
    clientId: row.client_id,
    projectId: null,
    taskId: row.task_id,
    requestedBy: row.created_by,
    requestedById: row.created_by,
    reviewerId: row.reviewer_id,
    reviewerName,
    status: row.status,
    approvalStatus: null,
    submittedAt: row.created_at,
    deadline: null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    attachment: row.attachment,
    priority: row.priority,
    kpiAffected: row.kpi_affected,
    channel: row.channel,
    platform: null,
    comments: row.feedback ? [{ by: "System", text: row.feedback, at: row.updated_at }] : [],
    isDemo: false,
  };
}

/**
 * Normalize a marketing report submission record
 */
export function normalizeMarketingReport(
  row: MarketingReportRow,
  reviewerName: string | null | undefined = null,
): NormalizedApproval {
  return {
    id: row.id,
    sourceType: "marketing_report",
    sourceId: row.id,
    title: row.title,
    description: row.summary,
    type: "Marketing Report",
    agencyId: row.agency_id,
    clientId: row.client_id,
    projectId: null,
    taskId: row.task_id,
    requestedBy: row.created_by,
    requestedById: row.created_by,
    reviewerId: row.reviewer_id,
    reviewerName,
    status: row.status,
    approvalStatus: null,
    submittedAt: row.created_at,
    deadline: null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    attachment: null,
    priority: null,
    kpiAffected: null,
    channel: null,
    platform: row.platform,
    comments: row.feedback ? [{ by: "System", text: row.feedback, at: row.updated_at }] : [],
    isDemo: false,
  };
}

/**
 * Check if a status represents a pending/active approval
 */
export function isPendingApproval(status: string): boolean {
  return ["Pending", "Pending Review", "Submitted"].includes(status);
}

/**
 * Check if a status represents a final decision
 */
export function isFinalDecision(status: string): boolean {
  return [
    "Approved",
    "Rejected",
    "Changes requested",
    "Changes Requested",
    "Revision Required",
  ].includes(status);
}

/**
 * Get the display label for a source type
 */
export function getSourceTypeLabel(sourceType: ApprovalSourceType): string {
  switch (sourceType) {
    case "task":
      return "Task";
    case "marketing_insight":
      return "Marketing Insight";
    case "marketing_report":
      return "Marketing Report";
    case "client_demo":
      return "Client (Demo)";
    default:
      return sourceType;
  }
}

/**
 * Valid next statuses for task approvals (based on team/model.ts)
 */
export function getNextTaskApprovalStatuses(
  currentStatus: string,
  isReviewer: boolean,
  isManager: boolean,
): TaskApprovalStatus[] {
  const canReview = isReviewer || isManager;
  const out: TaskApprovalStatus[] = [];

  switch (currentStatus) {
    case "Pending":
    case "Pending Review":
    case "Submitted":
      if (canReview) {
        out.push("Approved");
        out.push("Rejected");
        out.push("Changes requested");
      }
      break;
    case "Approved":
    case "Rejected":
    case "Revision Required":
    case "Changes Requested":
    case "Changes requested":
      // Final states - no transitions
      break;
  }

  return out;
}

/**
 * Valid next statuses for marketing workflow (based on marketing/model.ts)
 */
export function getNextMarketingWorkflowStatuses(
  currentStatus: string,
  isAuthor: boolean,
  isReviewer: boolean,
  isManager: boolean,
): MarketingWorkflowStatus[] {
  const decides = isReviewer || isManager;
  const out: MarketingWorkflowStatus[] = [];

  switch (currentStatus) {
    case "Draft":
      if (isAuthor || isManager) out.push("Submitted");
      break;
    case "Submitted":
      if (decides && !isAuthor) {
        out.push("Approved");
        out.push("Revision Required");
      }
      break;
    case "Revision Required":
      if (isAuthor || isManager) {
        out.push("Submitted");
        out.push("Draft");
      }
      break;
    case "Approved":
      break;
  }

  return out;
}

/**
 * Insert payload for task approval decision
 */
export interface TaskApprovalDecisionPayload {
  approval_status: TaskApprovalStatus;
  status?: TaskStatus;
}

/**
 * Insert payload for marketing insight decision
 */
export interface MarketingInsightDecisionPayload {
  status: MarketingWorkflowStatus;
  feedback?: string;
}

/**
 * Insert payload for marketing report decision
 */
export interface MarketingReportDecisionPayload {
  status: MarketingWorkflowStatus;
  feedback?: string;
  shared_with_brand?: boolean;
  shared_by?: string;
  shared_at?: string;
}

import type { TaskStatus } from "@/lib/team/model";

/**
 * Check if an approval is overdue.
 * Returns false if deadline is null/undefined.
 */
export function isOverdue(deadline: string | null, status: string): boolean {
  if (!deadline) return false;
  const today = new Date().toISOString().split("T")[0] ?? "";
  const isPending = isPendingApproval(status);
  return deadline < today && isPending;
}

/**
 * Check if an approval is overdue with custom pending statuses.
 * Returns false if deadline is null/undefined.
 */
export function isOverdueWithStatus(
  deadline: string | null,
  status: string,
  pendingStatuses: string[],
): boolean {
  if (!deadline) return false;
  const today = new Date().toISOString().split("T")[0] ?? "";
  const isPending = pendingStatuses.includes(status);
  return deadline < today && isPending;
}
