import { describe, expect, it } from "vitest";
import * as D from "@/lib/demo/data";
import { authorisedClientIds, scopeClientIds, buildAgencyContext, clientHealth, agencyAiFeatures, AGENCY_ACTION_RISK, evaluateAgencyAlerts } from "./engine";
import type { DemoState } from "@/lib/demo/store";

const s = { clients: D.clients, employees: D.employees, tasks: D.tasks, campaigns: D.campaigns, approvals: D.approvals, invoices: D.invoices, alerts: D.alerts, meetings: D.meetings, reports: D.reports, messages: D.messages, automations: D.automations, integrations: D.integrations, documents: D.documents, findings: D.findings, plan: "growth", brandClientId: "evolving-apes", profile: { name: "Northwind" } } as unknown as DemoState;
const owner = D.employees[0]!, arjun = D.employees.find((e) => e.name === "Arjun Rao")!;
const extras = { docs: [], memory: [], goals: [], targets: {}, alerts: [], dateRange: "Last 30 days", campaignId: "" };

describe("agency assistant engine", () => {
  it("owner can access every client; an account manager only their assigned clients", () => {
    expect(authorisedClientIds(s, owner)).toHaveLength(5);
    expect(authorisedClientIds(s, arjun).sort()).toEqual(["aora-spectrum", "gut-odos"]);
  });
  it("requesting a client you are not assigned to is dropped from scope", () => {
    expect(scopeClientIds(s, arjun, ["evolving-apes", "gut-odos"])).toEqual(["gut-odos"]);
    const ctx = buildAgencyContext(s, arjun, ["evolving-apes"], extras, "x").text;
    expect(ctx).not.toContain("CLIENT Evolving Apes");
    expect(ctx).toContain("NOT authorised");
  });
  it("finance data is hidden from non-finance roles", () => {
    expect(buildAgencyContext(s, arjun, [], extras, "x").text).toContain("AGENCY FINANCE: RESTRICTED");
    expect(buildAgencyContext(s, owner, [], extras, "x").text).toContain("retainer ₹1,20,000");
  });
  it("Evolving Apes sample ROAS is 1.88x and below a 2.2x target", () => {
    const h = clientHealth(D.clients[0]!, D.campaigns, 2.2, 0);
    expect(h.roas).toBeCloseTo(1.875, 3);
    expect(h.status).toBe("Declining");
  });
  it("campaign budget changes are high risk; drafts are low risk", () => {
    expect(AGENCY_ACTION_RISK.change_budget).toBe("High");
    expect(AGENCY_ACTION_RISK.draft_client_message).toBe("Low");
  });
  it("starter has no knowledge base; AI Pro plan unlocks it", () => {
    expect(agencyAiFeatures("starter", false).knowledge).toBe(false);
    expect(agencyAiFeatures("ai-pro", false).knowledge).toBe(true);
  });
  it("overdue invoice alerts are only shown to finance roles", () => {
    const rules = [{ id: "r", kind: "overdue_invoices" as const, threshold: 1, enabled: true }];
    expect(evaluateAgencyAlerts(s, authorisedClientIds(s, owner), rules, {}, "2026-11-21", true)).toHaveLength(1);
    expect(evaluateAgencyAlerts(s, authorisedClientIds(s, owner), rules, {}, "2026-11-21", false)).toHaveLength(0);
  });
});
