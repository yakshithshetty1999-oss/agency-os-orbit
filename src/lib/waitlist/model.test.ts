import { describe, it, expect } from "vitest";
import {
  ACCESS_REQUEST_STATUSES,
  APPROVED_PRODUCTS,
  BRAND_ROLES,
  INTENDED_USES,
  OPERATIONAL_CHALLENGES,
  OTHER_CHALLENGE,
  REVIEW_ACTIONS,
  WHATSAPP_DISPLAY_NUMBER,
  WHATSAPP_E164,
  WHATSAPP_MESSAGE,
  approvalIsComplete,
  canProvision,
  countByStatus,
  isDuplicatePending,
  isIntendedUse,
  isOperationalChallenge,
  isValidEmail,
  needsOtherChallenge,
  normaliseEmail,
  statusForAction,
  validateAccessRequest,
  whatsappLink,
} from "./model";

const valid = {
  fullName: "Ada Lovelace",
  email: "  Ada@Example.COM ",
  companyName: "Analytical Engines",
  intendedUse: INTENDED_USES[0],
  operationalChallenge: OPERATIONAL_CHALLENGES[1],
  otherChallenge: "",
};

describe("waitlist form options", () => {
  it("offers the five approved intended-use options", () => {
    expect(INTENDED_USES).toHaveLength(5);
    expect(INTENDED_USES[0]).toBe("Run a marketing / growth agency");
    expect(INTENDED_USES).toContain("Explore for future use");
  });
  it("offers the eight approved operational challenges", () => {
    expect(OPERATIONAL_CHALLENGES).toHaveLength(8);
    expect(OPERATIONAL_CHALLENGES).toContain("Improving overall business operations");
    expect(OPERATIONAL_CHALLENGES[OPERATIONAL_CHALLENGES.length - 1]).toBe(OTHER_CHALLENGE);
  });
  it("recognises only listed options", () => {
    expect(isIntendedUse("Run a marketing / growth agency")).toBe(true);
    expect(isIntendedUse("Join the waitlist")).toBe(false);
    expect(isOperationalChallenge("Managing projects, tasks and deadlines")).toBe(true);
    expect(isOperationalChallenge("Whatever I want")).toBe(false);
  });
  it("reveals the Other field only for the Other challenge", () => {
    expect(needsOtherChallenge(OTHER_CHALLENGE)).toBe(true);
    expect(needsOtherChallenge(OPERATIONAL_CHALLENGES[0])).toBe(false);
  });
  it("keeps the approved statuses, actions, products and brand roles", () => {
    expect(ACCESS_REQUEST_STATUSES).toEqual(["pending", "approved", "rejected"]);
    expect(REVIEW_ACTIONS).toEqual(["approve", "reject", "keep_pending", "note"]);
    expect(APPROVED_PRODUCTS).toEqual(["agency", "brand"]);
    expect(BRAND_ROLES).toEqual(["Brand Owner", "Brand Manager"]);
  });
});

describe("account setup validation", () => {
  it("accepts a complete application and normalises the email", () => {
    const outcome = validateAccessRequest(valid);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.value.email).toBe("ada@example.com");
    expect(outcome.value.normalizedEmail).toBe("ada@example.com");
    expect(outcome.value.fullName).toBe("Ada Lovelace");
    expect(outcome.value.operationalChallenge).toBe("Managing projects, tasks and deadlines");
    expect(outcome.value.otherChallenge).toBeNull();
  });
  it("requires a full name and a valid email", () => {
    const outcome = validateAccessRequest({ ...valid, fullName: "", email: "not-an-email" });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.errors.fullName).toBeTruthy();
    expect(outcome.errors.email).toBeTruthy();
  });
  it("rejects an invalid email but accepts a valid one", () => {
    expect(isValidEmail("owner@example.com")).toBe(true);
    expect(isValidEmail("owner@example")).toBe(false);
    expect(isValidEmail("owner example.com")).toBe(false);
    expect(isValidEmail("")).toBe(false);
    expect(normaliseEmail("  OWNER@Example.com ")).toBe("owner@example.com");
  });
  it("requires an intended use", () => {
    const outcome = validateAccessRequest({ ...valid, intendedUse: "" });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.errors.intendedUse).toBeTruthy();
  });
  it("treats the operational challenge as optional", () => {
    const outcome = validateAccessRequest({ ...valid, operationalChallenge: "" });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.value.operationalChallenge).toBeNull();
  });
  it("requires the Other text when Other is selected", () => {
    const outcome = validateAccessRequest({ ...valid, operationalChallenge: OTHER_CHALLENGE, otherChallenge: "" });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.errors.otherChallenge).toBeTruthy();
  });
  it("keeps the Other text when Other is selected", () => {
    const outcome = validateAccessRequest({ ...valid, operationalChallenge: OTHER_CHALLENGE, otherChallenge: "Manual reporting" });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.value.otherChallenge).toBe("Manual reporting");
  });
  it("drops the Other text when another challenge is selected", () => {
    const outcome = validateAccessRequest({
      ...valid,
      operationalChallenge: "Managing projects, tasks and deadlines",
      otherChallenge: "Manual reporting",
    });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.value.otherChallenge).toBeNull();
  });
});

describe("waitlist review rules", () => {
  it("maps review actions to statuses", () => {
    expect(statusForAction("approve")).toBe("approved");
    expect(statusForAction("reject")).toBe("rejected");
    expect(statusForAction("keep_pending")).toBe("pending");
    expect(statusForAction("note")).toBe("pending");
  });
  it("counts requests by status", () => {
    const counts = countByStatus([{ status: "pending" }, { status: "pending" }, { status: "approved" }, { status: "rejected" }]);
    expect(counts).toEqual({ total: 4, pending: 2, approved: 1, rejected: 1 });
  });
  it("only treats a pending application for the same email as a duplicate", () => {
    const requests = [
      { status: "approved", normalizedEmail: "a@example.com" },
      { status: "pending", normalizedEmail: "b@example.com" },
    ];
    expect(isDuplicatePending(requests, "B@EXAMPLE.COM")).toBe(true);
    expect(isDuplicatePending(requests, "a@example.com")).toBe(false);
    expect(isDuplicatePending(requests, "c@example.com")).toBe(false);
  });
  it("requires product, workspace and role before approval", () => {
    expect(approvalIsComplete({ product: "agency", workspaceId: "w", roleId: "r" })).toBe(true);
    expect(approvalIsComplete({ product: "agency", workspaceId: "w" })).toBe(false);
    expect(approvalIsComplete({ product: "brand", workspaceId: "w", brandRole: "Brand Owner" })).toBe(true);
    expect(approvalIsComplete({ product: "brand", workspaceId: "w" })).toBe(false);
    expect(approvalIsComplete({})).toBe(false);
  });
  it("only provisions approved applications", () => {
    expect(canProvision("approved")).toBe(true);
    expect(canProvision("pending")).toBe(false);
    expect(canProvision("rejected")).toBe(false);
  });
});

describe("WhatsApp contact", () => {
  it("uses the approved number", () => {
    expect(WHATSAPP_DISPLAY_NUMBER).toBe("+91 89044 50145");
    expect(WHATSAPP_E164).toBe("918904450145");
  });
  it("builds a wa.me link with the pre-filled message", () => {
    const link = whatsappLink();
    expect(link.startsWith(`https://wa.me/${WHATSAPP_E164}?text=`)).toBe(true);
    const message = decodeURIComponent(link.split("?text=")[1]!);
    expect(message).toBe(WHATSAPP_MESSAGE);
    expect(message).toContain("I'm interested in getting access to OR-E.");
    expect(message).toContain("account approval process");
  });
});
