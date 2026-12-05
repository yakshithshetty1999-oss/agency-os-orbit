import { describe, expect, it } from "vitest";
import * as D0 from "@/lib/demo/data";
import * as S from "@/lib/demo/seed.server";
import { deriveAdSets, deriveAds } from "@/lib/demo/derived";
const adSets = deriveAdSets(S.campaigns);
const D = { ...D0, ...S, adSets, ads: deriveAds(adSets) };
import { authorisedClientIds, scopeClientIds, buildAgencyContext, clientHealth, agencyAiFeatures, AGENCY_ACTION_RISK, evaluateAgencyAlerts, detectAgencyScope } from "./engine";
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

describe("assistant scope is read from the chat message", () => {
  const all = authorisedClientIds(s, owner), mine = authorisedClientIds(s, arjun);
  const det = (q: string, allowed = all) => detectAgencyScope(q, D.clients, allowed);
  it("uses the client named in the message", () => {
    expect(det("What should we do next for Evolving Apes?")).toEqual({ clientIds: ["evolving-apes"], agencyWide: false, named: true });
    expect(det("how is gut odos doing this month?").clientIds).toEqual(["gut-odos"]);
    expect(det("Is ROZ hitting its target?").clientIds).toEqual(["roz-health"]);
  });
  it("scopes to every client named in one message", () => {
    expect(det("Compare Evolving Apes and ROZ Health").clientIds.sort()).toEqual(["evolving-apes", "roz-health"]);
  });
  it("goes agency-wide for all-client and agency-operations questions", () => {
    expect(det("Analyse all my active clients.")).toEqual({ clientIds: [], agencyWide: true, named: false });
    expect(det("Show overdue team tasks.").agencyWide).toBe(true);
    expect(det("Prepare my weekly agency performance summary.").agencyWide).toBe(true);
  });
  it("falls back to all authorised clients when nothing is named", () => {
    expect(det("Generate weekly client reports.")).toEqual({ clientIds: [], agencyWide: false, named: false });
  });
  it("never scopes to a client the actor is not assigned to", () => {
    expect(det("What should we do next for Evolving Apes?", mine).clientIds).toEqual([]);
    const ctx = buildAgencyContext(s, arjun, det("What should we do next for Evolving Apes?", mine).clientIds, extras, "x").text;
    expect(ctx).not.toContain("CLIENT Evolving Apes");
  });
});
