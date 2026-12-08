import { BRAND_ROLES, type ApprovedProduct, type BrandRole } from "./model";
import type { AccessRequestAgencyOption, AccessRequestWorkspace } from "./types";

/** Validation of the approval target before anything is written.
 * The workspace and the role are always resolved from the database, never from a
 * value that the browser supplied, so a role of another agency or a workspace the
 * platform administrator does not manage can never be granted. */

export type ApprovalPlanInput = {
  product?: ApprovedProduct | string | undefined;
  workspaceId?: string | undefined;
  roleId?: string | undefined;
  brandRole?: string | undefined;
};

export type AgencyApproval = {
  product: "agency";
  agencyId: string;
  roleId: string;
  roleName: string;
};

export type BrandApproval = {
  product: "brand";
  workspaceId: string;
  brandRole: BrandRole;
};

export type ApprovalTarget = AgencyApproval | BrandApproval;

export type PlanResult = { ok: true; value: ApprovalTarget } | { ok: false; error: string };

export function validateAgencyApproval(
  plan: ApprovalPlanInput,
  agencies: AccessRequestAgencyOption[],
): PlanResult {
  if (!plan.workspaceId) return { ok: false, error: "Choose the agency workspace before approving." };
  const agency = agencies.find((entry) => entry.id === plan.workspaceId);
  if (!agency) return { ok: false, error: "That agency workspace no longer exists." };
  if (!plan.roleId) return { ok: false, error: "Choose the agency role before approving." };
  const role = agency.roles.find((entry) => entry.id === plan.roleId);
  if (!role) {
    return { ok: false, error: "That role does not belong to the selected agency." };
  }
  return {
    ok: true,
    value: { product: "agency", agencyId: agency.id, roleId: role.id, roleName: role.name },
  };
}

export function validateBrandApproval(
  plan: ApprovalPlanInput,
  workspaces: AccessRequestWorkspace[],
): PlanResult {
  if (!plan.workspaceId) return { ok: false, error: "Choose the brand workspace before approving." };
  const workspace = workspaces.find((entry) => entry.id === plan.workspaceId);
  if (!workspace) return { ok: false, error: "That brand workspace no longer exists." };
  if (!plan.brandRole || !(BRAND_ROLES as readonly string[]).includes(plan.brandRole)) {
    return { ok: false, error: "Choose a valid Brand OS role before approving." };
  }
  return {
    ok: true,
    value: { product: "brand", workspaceId: workspace.id, brandRole: plan.brandRole as BrandRole },
  };
}

export function validateApprovalPlan(
  plan: ApprovalPlanInput,
  agencies: AccessRequestAgencyOption[],
  workspaces: AccessRequestWorkspace[],
): PlanResult {
  if (plan.product === "agency") return validateAgencyApproval(plan, agencies);
  if (plan.product === "brand") return validateBrandApproval(plan, workspaces);
  return { ok: false, error: "Choose the product before approving." };
}
