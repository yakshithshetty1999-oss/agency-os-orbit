import type { ApprovedProduct, BrandRole, ReviewAction } from "./model";

/** Every state change of a waitlist application produces one audit event. */
export const AUDIT_EVENT_TYPES = [
  "request_submitted",
  "request_approved",
  "request_rejected",
  "request_kept_pending",
  "admin_note_updated",
  "account_provisioned",
] as const;
export type AuditEventType = (typeof AUDIT_EVENT_TYPES)[number];

export function isAuditEventType(value: string): value is AuditEventType {
  return (AUDIT_EVENT_TYPES as readonly string[]).includes(value);
}

export const AUDIT_EVENT_LABELS: Record<AuditEventType, string> = {
  request_submitted: "Request submitted",
  request_approved: "Request approved",
  request_rejected: "Request rejected",
  request_kept_pending: "Request kept pending",
  admin_note_updated: "Internal note updated",
  account_provisioned: "Account provisioned",
};

/** The audit event a review action produces. */
export function auditEventForAction(action: ReviewAction): AuditEventType {
  if (action === "approve") return "request_approved";
  if (action === "reject") return "request_rejected";
  if (action === "keep_pending") return "request_kept_pending";
  return "admin_note_updated";
}

export type AuditEventInput = {
  requestId: string;
  eventType: AuditEventType;
  actorId: string | null;
  previousStatus: string | null;
  newStatus: string | null;
  adminNote?: string;
  approvedProduct?: ApprovedProduct | null;
  approvedWorkspaceId?: string | null;
  approvedRoleId?: string | null;
  approvedBrandRole?: BrandRole | null;
};

/** Normalises an audit event before it is written. */
export function buildAuditEvent(input: AuditEventInput): Required<Pick<AuditEventInput, "adminNote">> &
  AuditEventInput {
  return { ...input, adminNote: (input.adminNote ?? "").trim() };
}
