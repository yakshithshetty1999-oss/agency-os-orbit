import { describe, expect, it } from "vitest";
import { TODAY, type Client } from "./data";
import { clients, findings, invoices } from "./seed.server";
import { buildDemoClientWatchlist } from "./dashboardFilters";
import {
  collectClientManagers,
  collectClientServices,
  daysUntilDate,
  filterClients,
  getBudgetUtilization,
  getClientRoas,
  getContractRenewalStatus,
  matchesClientSearch,
  safeFormatDate,
  summarizeClientPortfolio,
} from "./clientMetrics";

const importedBlankClient: Client = {
  id: "imported-1",
  name: "Veda Botanics",
  industry: "",
  status: "Active",
  manager: "",
  services: [],
  retainer: 0,
  adBudget: 0,
  spend: 0,
  revenue: 0,
  purchases: 0,
  impressions: 0,
  clicks: 0,
  contractStart: "",
  contractEnd: "",
  website: "",
  city: "",
  color: "hsl(120 45% 45%)",
  contacts: [],
  costs: { employee: 0, software: 0, other: 0 },
  notes: [],
};

describe("clientMetrics", () => {
  it("summarizes portfolio KPIs accurately and excludes paused clients from monthly retainers", () => {
    const firstClient = clients[0]!;
    const kaveriClient = clients[4]!;
    const kaveriInvoice = invoices[4]!;
    const pausedClient: Client = {
      ...firstClient,
      id: "paused-1",
      status: "Paused",
      retainer: 99000,
      spend: 10000,
      revenue: 30000,
    };
    const summary = summarizeClientPortfolio([...clients, pausedClient], invoices, findings);

    expect(summary.totalClients).toBe(6);
    expect(summary.activeClients).toBe(3);
    expect(summary.nonPausedClients).toBe(5);
    expect(summary.monthlyRetainers).toBe(475000);
    expect(summary.totalAdSpend).toBe(1590000);
    expect(summary.totalAttributedRevenue).toBe(4117000);
    expect(summary.blendedRoas).toBeCloseTo(4117000 / 1590000, 5);
    const expectedWatchlist = buildDemoClientWatchlist(
      [...clients, pausedClient],
      invoices,
      findings,
    );
    expect(summary.attentionCount).toBe(expectedWatchlist.rows.length);
    expect(summary.attentionCount).toBe(5);
    expect(summary.watchlistByClientId["gut-odos"]?.churnRisk).toBe(true);
    expect(summary.watchlistByClientId["kaveri-naturals"]?.overdueInvoices).toHaveLength(1);

    const subsetSummary = summarizeClientPortfolio(
      [firstClient, kaveriClient],
      [kaveriInvoice],
      [],
    );
    expect(subsetSummary.attentionCount).toBe(1);
    expect(subsetSummary.watchlistByClientId[kaveriClient.id]?.overdueInvoices).toHaveLength(1);
    expect(subsetSummary.watchlistByClientId[firstClient.id]).toBeUndefined();
  });

  it("guards blended ROAS and client ROAS against zero spend", () => {
    const summary = summarizeClientPortfolio([importedBlankClient], [], []);
    expect(summary.totalAdSpend).toBe(0);
    expect(summary.blendedRoas).toBe(0);
    expect(getClientRoas(50000, 0)).toBeNull();
    expect(getClientRoas(0, 0)).toBeNull();
    expect(getClientRoas(750000, 400000)).toBeCloseTo(1.875, 5);
  });

  it("handles empty or invalid dates, budgets, services and contacts safely", () => {
    expect(safeFormatDate("")).toBe("—");
    expect(safeFormatDate("not-a-date")).toBe("—");
    expect(safeFormatDate("2026-12-14")).toContain("2026");

    expect(daysUntilDate("", TODAY)).toBeNull();
    expect(daysUntilDate("invalid", TODAY)).toBeNull();
    expect(getBudgetUtilization(50000, 0)).toBeNull();
    expect(getBudgetUtilization(400000, 500000)).toBe(80);
  });

  it("detects contract renewal warnings within 30 days and expired contracts", () => {
    expect(getContractRenewalStatus("2026-12-14", TODAY)).toEqual({
      soon: true,
      expired: false,
      daysRemaining: 23,
    });
    expect(getContractRenewalStatus("2027-01-31", TODAY)).toEqual({
      soon: false,
      expired: false,
      daysRemaining: 71,
    });
    expect(getContractRenewalStatus("2026-11-01", TODAY)).toEqual({
      soon: false,
      expired: true,
      daysRemaining: -20,
    });
    expect(getContractRenewalStatus("", TODAY)).toEqual({
      soon: false,
      expired: false,
      daysRemaining: null,
    });
  });

  it("searches across name, industry, city, manager, services, website and contact fields", () => {
    const aora = clients.find((c) => c.id === "aora-spectrum")!;
    expect(matchesClientSearch(aora, "aora")).toBe(true);
    expect(matchesClientSearch(aora, "skincare")).toBe(true);
    expect(matchesClientSearch(aora, "mumbai")).toBe(true);
    expect(matchesClientSearch(aora, "arjun rao")).toBe(true);
    expect(matchesClientSearch(aora, "google ads")).toBe(true);
    expect(matchesClientSearch(aora, "aoraspectrum.com")).toBe(true);
    expect(matchesClientSearch(aora, "meera iyer")).toBe(true);
    expect(matchesClientSearch(aora, "cmo")).toBe(true);
    expect(matchesClientSearch(aora, "meera@aoraspectrum.com")).toBe(true);
    expect(matchesClientSearch(aora, "nonexistent-xyz")).toBe(false);
    expect(matchesClientSearch(importedBlankClient, "veda")).toBe(true);
  });

  it("combines status (including legacy active), manager, service, and search filters", () => {
    const firstClient = clients[0]!;
    const pausedClient: Client = { ...firstClient, id: "paused-1", status: "Paused" };
    const pool = [...clients, pausedClient];

    expect(
      filterClients(pool, { query: "", status: "active", manager: "all", service: "all" }),
    ).toHaveLength(5);
    expect(
      filterClients(pool, { query: "", status: "Active", manager: "all", service: "all" }),
    ).toHaveLength(3);
    expect(
      filterClients(pool, {
        query: "mumbai",
        status: "Active",
        manager: "Arjun Rao",
        service: "Google Ads",
      }).map((c) => c.id),
    ).toEqual(["aora-spectrum"]);
  });

  it("collects unique sorted services and managers without duplicates", () => {
    const services = collectClientServices([...clients, importedBlankClient]);
    expect(services).toContain("Meta Ads");
    expect(services).toContain("Google Ads");
    expect(new Set(services).size).toBe(services.length);

    const managers = collectClientManagers(
      [{ ...importedBlankClient, manager: "Custom Lead" }],
      ["Priya Nair", "Arjun Rao"],
    );
    expect(managers).toEqual(["Arjun Rao", "Custom Lead", "Priya Nair"]);
  });
});
