import { describe, expect, it } from "vitest";
import {
  validateAgencyApproval,
  validateApprovalPlan,
  validateBrandApproval,
} from "./provisioning";
import type { AccessRequestAgencyOption, AccessRequestWorkspace } from "./types";

const agencies: AccessRequestAgencyOption[] = [
  {
    id: "agency-1",
    name: "North Studio",
    roles: [
      { id: "role-1", name: "Marketing Manager" },
      { id: "role-2", name: "Designer" },
    ],
  },
  {
    id: "agency-2",
    name: "South Studio",
    roles: [{ id: "role-3", name: "Operations Manager" }],
  },
];

const workspaces: AccessRequestWorkspace[] = [
  { id: "brand-1", name: "Acme" },
  { id: "brand-2", name: "Globex" },
];

describe("approval target validation", () => {
  it("accepts an agency and a role of that agency", () => {
    const result = validateAgencyApproval(
      { product: "agency", workspaceId: "agency-1", roleId: "role-1" },
      agencies,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({
        product: "agency",
        agencyId: "agency-1",
        roleId: "role-1",
        roleName: "Marketing Manager",
      });
    }
  });

  it("refuses a role that belongs to another agency", () => {
    const result = validateAgencyApproval(
      { product: "agency", workspaceId: "agency-1", roleId: "role-3" },
      agencies,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/does not belong/i);
  });

  it("refuses an unknown agency", () => {
    const result = validateAgencyApproval(
      { product: "agency", workspaceId: "agency-9", roleId: "role-1" },
      agencies,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/no longer exists/i);
  });

  it("accepts a brand workspace with a permitted role", () => {
    const result = validateBrandApproval(
      { product: "brand", workspaceId: "brand-1", brandRole: "Brand Manager" },
      workspaces,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({
        product: "brand",
        workspaceId: "brand-1",
        brandRole: "Brand Manager",
      });
    }
  });

  it("refuses an unknown brand workspace", () => {
    const result = validateBrandApproval(
      { product: "brand", workspaceId: "brand-9", brandRole: "Brand Owner" },
      workspaces,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/no longer exists/i);
  });

  it("refuses a brand role that is not permitted", () => {
    const result = validateBrandApproval(
      { product: "brand", workspaceId: "brand-1", brandRole: "Super Admin" },
      workspaces,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/brand os role/i);
  });

  it("refuses an approval without a product", () => {
    const result = validateApprovalPlan({ workspaceId: "agency-1", roleId: "role-1" }, agencies, workspaces);
    expect(result.ok).toBe(false);
  });
});
