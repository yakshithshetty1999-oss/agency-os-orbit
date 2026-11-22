import { describe, expect, it } from "vitest";
import { seedWorkspace } from "./data";
import { readBrandDrilldownSearch, overviewDestinations, recordsForDrilldown } from "./drilldown";
import { BRAND_ROLES, can } from "./model";
import { brandRoutePermission } from "./nav";

describe("Brand OS data drill-downs", () => {
  it("marketing viewers open marketing data rather than restricted finance pages", () => {
    expect(overviewDestinations("Marketing Manager").revenue).toBe("/brand/marketing/performance");
    expect(overviewDestinations("Marketing Manager").spend).toBe("/brand/marketing/performance");
  });
  it("finance viewers open revenue instead of restricted campaign pages", () => {
    expect(overviewDestinations("Finance Manager").chart).toBe("/brand/business/revenue");
  });
  it("every analytical dashboard destination is allowed for its viewer", () => {
    for (const role of BRAND_ROLES.filter((role) => can(role, "finance") || can(role, "marketing"))) {
      for (const path of Object.values(overviewDestinations(role))) {
        const permission = brandRoutePermission(path);
        expect(permission && can(role, permission)).toBe(true);
      }
    }
  });
  it("an agency drill-down contains only the selected agency's records", () => {
    const w = seedWorkspace();
    const rows = recordsForDrilldown(w.deliverables, "", "", "studio");
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.agencyId === "studio")).toBe(true);
    expect(rows.some((r) => r.agencyId === "northwind")).toBe(false);
  });
  it("pending approvals include every approval category", () => {
    const w = seedWorkspace();
    const rows = recordsForDrilldown(w.approvals, "All approvals", "Pending", "");
    expect(rows.map((r) => r.id)).toEqual(w.approvals.filter((r) => r.status === "Pending").map((r) => r.id));
    expect(new Set(rows.map((r) => r.category)).size).toBeGreaterThan(1);
  });
  it("outstanding invoice cards exclude paid invoices", () => {
    const rows = recordsForDrilldown(seedWorkspace().invoices, "", "Outstanding", "");
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => ["Pending", "Overdue"].includes(r.status))).toBe(true);
    expect(rows.some((r) => r.status === "Paid")).toBe(false);
  });
  it("record parameters reject non-string values", () => {
    expect(readBrandDrilldownSearch({ record: ["bi1"], agency: 3 }).record).toBe("");
    expect(readBrandDrilldownSearch({ record: "bi1", agency: "northwind" }).record).toBe("bi1");
  });
});