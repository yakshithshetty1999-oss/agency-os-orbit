import { describe, expect, it } from "vitest";
import { authorisedHome, canOpenProduct, canSwitchTo, isPublicAuthPath } from "./access";

const both = {
  agencies: [{ id: "a1", name: "Agency", role: "Agency Owner", permissions: ["team.manage"] }],
  brands: [{ id: "b1", name: "Brand", role: "Brand Owner" as const }],
};

describe("CRM OS authentication access", () => {
  it.each(["/login", "/agency-login", "/brand/login", "/brand/register", "/brand/forgot-password", "/reset-password", "/brand/reset-password"])("keeps %s public", (path) => {
    expect(isPublicAuthPath(path)).toBe(true);
  });

  it.each(["/", "/clients", "/projects", "/communication", "/ai", "/settings", "/brand/dashboard", "/brand/documents"])("protects %s", (path) => {
    expect(isPublicAuthPath(path)).toBe(false);
  });

  it("does not grant Agency access from Brand membership alone", () => {
    expect(canOpenProduct("/clients", { agencies: [], brands: both.brands })).toBe(false);
  });

  it("does not grant Brand access from Agency membership alone", () => {
    expect(canOpenProduct("/brand/dashboard", { agencies: both.agencies, brands: [] })).toBe(false);
  });

  it("allows members with access to both products to switch", () => {
    expect(canSwitchTo("agency", both)).toBe(true);
    expect(canSwitchTo("brand", both)).toBe(true);
  });

  it("chooses an authorised home instead of automatically opening both products", () => {
    expect(authorisedHome({ agencies: [], brands: both.brands })).toBe("/brand/dashboard");
    expect(authorisedHome({ agencies: both.agencies, brands: [] })).toBe("/");
    expect(authorisedHome({ agencies: [], brands: [] })).toBe("/brand/onboarding");
  });

  it("lets a signed-in user without membership open only Brand onboarding", () => {
    expect(canOpenProduct("/brand/onboarding", { agencies: [], brands: [] })).toBe(true);
    expect(canOpenProduct("/brand/reports", { agencies: [], brands: [] })).toBe(false);
  });
});
