import { describe, expect, it } from "vitest";
import { seedWorkspace, plans } from "./data";
import { totals, dailySeries, forecast, brandFinance, filteredCampaigns } from "./analytics";
import { metrics, fmtRoas, marketingContribution } from "../format";
import { can, agencyCanAccess, BRAND_ROLES } from "./model";
import { approvalDecision, useBrandStore } from "./store";
import { demoAnswer } from "./assistant";
import { scopeWorkspace } from "./model";
import { recordInvoicePayment } from "./transactions";

describe("Brand OS sample business rules", () => {
  it("selected dates have exactly matching campaign and chart totals", () => {
    const c = seedWorkspace().campaigns;
    const days = dailySeries(c).filter((d) => d.date >= "2026-11-01" && d.date <= "2026-11-10");
    const t = totals(filteredCampaigns(c, "All channels", "2026-11-01", "2026-11-10"));
    expect(t.spend).toBe(days.reduce((n, d) => n + d.spend, 0));
    expect(t.revenue).toBe(days.reduce((n, d) => n + d.revenue, 0));
    expect(t.purchases).toBe(days.reduce((n, d) => n + d.purchases, 0));
  });
  it("uses the specified Evolving Apes identity without changing Agency OS", () => {
    const w = seedWorkspace();
    expect(w.profile.name).toBe("Evolving Apes");
    expect(w.profile.website).toBe("evolvingapes.com");
    expect(w.profile.industry).toBe("Health and Wellness / Supplements");
    expect(w.profile.currency).toBe("INR");
  });
  it("has INR 400000 spend and 750000 attributed revenue, giving 1.88x ROAS", () => {
    const t = totals(seedWorkspace().campaigns);
    expect(t.spend).toBe(400000);
    expect(t.revenue).toBe(750000);
    expect(fmtRoas(metrics(t).roas)).toBe("1.88x");
  });
  it("has 300 purchases and INR 2500 AOV", () => {
    const t = totals(seedWorkspace().campaigns);
    expect(t.purchases).toBe(300);
    expect(metrics(t).aov).toBe(2500);
  });
  it("has 1200000 impressions, 650000 sample reach and 25000 visits", () => {
    const t = totals(seedWorkspace().campaigns);
    expect(t.impressions).toBe(1200000);
    expect(t.reach).toBe(650000);
    expect(t.visits).toBe(25000);
  });
  it("daily chart values sum to the sample campaign totals", () => {
    const d = dailySeries(seedWorkspace().campaigns);
    expect(d.reduce((n, d) => n + d.spend, 0)).toBe(400000);
    expect(d.reduce((n, d) => n + d.revenue, 0)).toBe(750000);
    expect(d.reduce((n, d) => n + d.purchases, 0)).toBe(300);
  });
  it("marketing contribution subtracts spend, retainers and other costs, not net profit", () => {
    expect(marketingContribution(750000, 400000, 120000, 30000)).toBe(200000);
    expect(brandFinance(seedWorkspace()).contribution).toBe(200000);
  });
  it("pricing examples are Free, INR 999, INR 2499 and custom enterprise", () => {
    expect(plans.map((p) => p.price)).toEqual([0, 999, 2499, null]);
  });
  it("forecast scenarios are explicit estimates", () => {
    expect(forecast(400000, "Conservative").revenue).toBe(600000);
    expect(forecast(400000, "Expected").revenue).toBe(750000);
    expect(forecast(400000, "Optimistic").revenue).toBe(900000);
  });
});
describe("Brand OS demo access and audit rules", () => {
  it("finance content is omitted from every marketing-role workspace projection", () => {
    const w = scopeWorkspace(seedWorkspace(), "Marketing Manager");
    expect(w.invoices).toEqual([]);
    expect(w.payments).toEqual([]);
    expect(w.expenses).toEqual([]);
    expect(w.reports.some((r) => r.category === "Revenue")).toBe(false);
    expect(w.approvals.some((r) => r.category === "Budget")).toBe(false);
    expect(
      demoAnswer(w, "Explain marketing contribution", "Business Assistant", "", false),
    ).toContain("Finance access is required");
  });
  it("recording a demo invoice payment updates invoices and payment history once", () => {
    const w = recordInvoicePayment(
      seedWorkspace(),
      "bi2",
      "UPI",
      "DEMO-123",
      "2026-11-21T12:00:00Z",
    );
    expect(w.invoices.find((i) => i.id === "bi2")?.status).toBe("Paid");
    expect(w.payments[0]?.amount).toBe(23600);
    expect(w.payments[0]?.category).toBe("UPI");
    expect(recordInvoicePayment(w, "bi2", "UPI", "DEMO-123", "2026-11-21").payments).toHaveLength(
      3,
    );
  });
  it("Brand Owner has full workspace access", () => {
    expect(
      ["overview", "marketing", "collaboration", "approve", "finance", "admin", "ai"].every((p) =>
        can("Brand Owner", p as Parameters<typeof can>[1]),
      ),
    ).toBe(true);
  });
  it("Brand Admin manages team and agencies but does not receive finance access", () => {
    expect(can("Brand Admin", "admin")).toBe(true);
    expect(can("Brand Admin", "finance")).toBe(false);
  });
  it("Marketing Manager accesses marketing and approvals, not finance or team administration", () => {
    expect(can("Marketing Manager", "marketing")).toBe(true);
    expect(can("Marketing Manager", "approve")).toBe(true);
    expect(can("Marketing Manager", "finance")).toBe(false);
    expect(can("Marketing Manager", "admin")).toBe(false);
  });
  it("Marketing Member has collaboration view but cannot approve or read finance", () => {
    expect(can("Marketing Member", "collaboration")).toBe(true);
    expect(can("Marketing Member", "approve")).toBe(false);
    expect(can("Marketing Member", "finance")).toBe(false);
  });
  it("Finance Manager has finance but no marketing approval rights", () => {
    expect(can("Finance Manager", "finance")).toBe(true);
    expect(can("Finance Manager", "approve")).toBe(false);
  });
  it("one agency never sees another agency records or finance", () => {
    const w = seedWorkspace();
    expect(agencyCanAccess(w, "northwind", "northwind", "Reports")).toBe(true);
    expect(agencyCanAccess(w, "northwind", "studio", "Reports")).toBe(false);
    expect(agencyCanAccess(w, "northwind", "northwind", "Finance")).toBe(false);
    w.agencies = w.agencies.map((a) =>
      a.id === "northwind" ? { ...a, status: "Disconnected", grants: [] } : a,
    );
    expect(agencyCanAccess(w, "northwind", "northwind", "Reports")).toBe(false);
    expect(w.campaigns).toHaveLength(5);
  });
  it("every approval action records actor, evidence, linked task/campaign and audit history", () => {
    const w = approvalDecision(
      seedWorkspace(),
      "ba1",
      "Approved",
      "Claims reviewed",
      "Rohan Mehta",
      "2026-11-21T12:00:00Z",
    );
    expect(w.approvals.find((a) => a.id === "ba1")?.status).toBe("Approved");
    expect(w.decisions[0]?.actor).toBe("Rohan Mehta");
    expect(w.decisions[0]?.approvalId).toBe("ba1");
    expect(w.decisions[0]?.executionDate).toBe("");
    expect(w.activity[0]?.kind).toBe("Decision");
    expect(w.approvals.find((a) => a.id === "ba1")?.comments[0]?.text).toBe("Claims reviewed");
  });
  it("AI approval does not execute externally or auto-complete tasks", () => {
    const original = seedWorkspace();
    const result = approvalDecision(original, "ba3", "Approved", "", "Rohan Mehta", "2026-11-21");
    expect(result.campaigns).toEqual(original.campaigns);
    expect(result.deliverables).toEqual(original.deliverables);
    expect(result.decisions[0]?.outcome).toBe("Awaiting execution and measured outcome.");
  });
  it("demo workspaces isolate reads and writes", () => {
    useBrandStore.getState().reset();
    const profile = { ...seedWorkspace().profile, name: "New Brand" };
    useBrandStore.getState().createWorkspace(profile);
    const state = useBrandStore.getState();
    expect(state.workspaces.find((w) => w.id === state.activeId)?.campaigns).toEqual([]);
    expect(state.workspaces.find((w) => w.id === "evolving-apes")?.campaigns).toHaveLength(5);
    useBrandStore.getState().update((w) => ({ ...w, plan: "growth" }));
    expect(useBrandStore.getState().workspaces.find((w) => w.id === "evolving-apes")?.plan).toBe(
      "pro",
    );
    useBrandStore.getState().reset();
  });
  it("assistant states missing evidence instead of inventing metrics", () => {
    const w = { ...seedWorkspace(), campaigns: [] };
    expect(demoAnswer(w, "Why did ROAS drop?", "Analyst", "")).toContain("No marketing data");
    expect(demoAnswer(seedWorkspace(), "Analyse this creative", "Creative", "image.png")).toContain(
      "file has not been analysed",
    );
  });
});
