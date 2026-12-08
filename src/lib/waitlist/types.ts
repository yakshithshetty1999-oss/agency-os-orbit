import type { AuditEventType } from "./audit";
import type { AccessRequestStatus } from "./model";

export type AccessRequestRow = {
  id: string;
  full_name: string;
  email: string;
  normalized_email: string;
  company_name: string;
  intended_use: string;
  operational_challenge: string | null;
  other_challenge: string | null;
  status: AccessRequestStatus;
  previous_status: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  admin_note: string;
  approved_product: "agency" | "brand" | null;
  approved_workspace_id: string | null;
  approved_role_id: string | null;
  approved_brand_role: string | null;
  provisioned_at: string | null;
  provisioned_user_id: string | null;
  submitter_ip_hash: string;
  created_at: string;
};

export type AccessRequestEventRow = {
  id: string;
  request_id: string;
  event_type: AuditEventType;
  actor_id: string | null;
  previous_status: string | null;
  new_status: string | null;
  admin_note: string;
  approved_product: "agency" | "brand" | null;
  approved_workspace_id: string | null;
  approved_role_id: string | null;
  approved_brand_role: string | null;
  created_at: string;
};

export type PlatformAdminRow = {
  user_id: string;
  created_at: string;
  created_by: string | null;
};

export type IdentityCacheRow = {
  normalized_email: string;
  user_id: string;
  created_at: string;
  updated_at: string;
};

export type AccessRequestWorkspace = { id: string; name: string };

export type AccessRequestAgencyOption = {
  id: string;
  name: string;
  roles: { id: string; name: string }[];
};
