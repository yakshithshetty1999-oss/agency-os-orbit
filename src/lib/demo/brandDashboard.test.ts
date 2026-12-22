import { describe, expect, it } from "vitest";
import {
  summarizeBrandPortfolio,
  filterBrands,
  collectBrandCategories,
  collectBrandClients,
  getBrandClientName,
  isOrgBrand,
  getBrandStatusColor,
  getBrandStatusDotColor,
} from "./brandMetrics";
import { demoBrands } from "./brandData";
import type { Client } from "./data";

const mockClients: Client[] = [
  { id: "c1", name: "Evolving Apes", industry: "Consumer Goods", status: "Active", manager: "Arjun Rao", services: ["Meta Ads"], retainer: 50000, adBudget: 100000, spend: 80000, revenue: 200000, purchases: 100, impressions: 1000000, clicks: 50000, contractStart: "2026-01-01", contractEnd: "2026-12-31", website: "evolvingapes.com", city: "Mumbai", color: "#2D5A3D", contacts: [], costs: { employee: 0, software: 0, other: 0 }, notes: [] },
  { id: "c2", name: "Lumina Tech", industry: "Technology", status: "Active", manager: "Priya Sharma", services: ["Google Ads"], retainer: 75000, adBudget: 150000, spend: 120000, revenue: 300000, purchases: 150, impressions: 2000000, clicks: 100000, contractStart: "2026-01-01", contractEnd: "2026-12-31", website: "lumina-tech.io", city: "Bangalore", color: "#6366F1", contacts: [], costs: { employee: 0, software: 0, other: 0 }, notes: [] },
  { id: "c3", name: "Aura Wellness", industry: "Health & Wellness", status: "Onboarding", manager: "Arjun Rao", services: ["Meta Ads"], retainer: 60000, adBudget: 80000, spend: 0, revenue: 0, purchases: 0, impressions: 0, clicks: 0, contractStart: "2026-09-01", contractEnd: "2027-08-31", website: "aurawellness.in", city: "Delhi", color: "#0EA5E9", contacts: [], costs: { employee: 0, software: 0, other: 0 }, notes: [] },
  { id: "c4", name: "Heritage Foods", industry: "Food & Beverage", status: "Active", manager: "Priya Sharma", services: ["Creative"], retainer: 40000, adBudget: 60000, spend: 45000, revenue: 90000, purchases: 50, impressions: 500000, clicks: 25000, contractStart: "2026-02-01", contractEnd: "2027-01-31", website: "heritagefoods.co", city: "Chennai", color: "#EA580C", contacts: [], costs: { employee: 0, software: 0, other: 0 }, notes: [] },
  { id: "c5", name: "Velvet & Vine", industry: "Travel & Hospitality", status: "Active", manager: "Arjun Rao", services: ["Reporting"], retainer: 55000, adBudget: 90000, spend: 70000, revenue: 150000, purchases: 75, impressions: 800000, clicks: 40000, contractStart: "2026-04-01", contractEnd: "2027-03-31", website: "velvetandvine.com", city: "Goa", color: "#92400E", contacts: [], costs: { employee: 0, software: 0, other: 0 }, notes: [] },
  { id: "c6", name: "Nordic Nest", industry: "Real Estate", status: "Active", manager: "Priya Sharma", services: ["Audit"], retainer: 45000, adBudget: 70000, spend: 50000, revenue: 100000, purchases: 25, impressions: 400000, clicks: 20000, contractStart: "2026-02-01", contractEnd: "2026-12-31", website: "nordicnest.se", city: "Stockholm", color: "#1F2937", contacts: [], costs: { employee: 0, software: 0, other: 0 }, notes: [] },
];

describe("Brand Dashboard - Metrics", () => {
  describe("summarizeBrandPortfolio", () => {
    it("calculates correct totals for demo brands", () => {
      const summary = summarizeBrandPortfolio(demoBrands, mockClients);

      expect(summary.total).toBe(8);
      expect(summary.active).toBe(5);
      expect(summary.onboarding).toBe(1);
      expect(summary.paused).toBe(1);
      expect(summary.archived).toBe(1);
      expect(summary.organizationBrands).toBe(1);
      expect(summary.clientBrands).toBe(7);
      expect(summary.brandsWithWorkspace).toBe(1);
    });

    it("groups brands by category correctly", () => {
      const summary = summarizeBrandPortfolio(demoBrands, mockClients);

      expect(summary.byCategory["Consumer Goods"]).toBe(2);
      expect(summary.byCategory["Technology"]).toBe(1);
      expect(summary.byCategory["Health & Wellness"]).toBe(1);
      expect(summary.byCategory["Food & Beverage"]).toBe(1);
      expect(summary.byCategory["B2B Services"]).toBe(1);
      expect(summary.byCategory["Travel & Hospitality"]).toBe(1);
      expect(summary.byCategory["Real Estate"]).toBe(1);
    });

    it("groups brands by client correctly", () => {
      const summary = summarizeBrandPortfolio(demoBrands, mockClients);

      expect(summary.byClient["Evolving Apes"]).toBe(2);
      expect(summary.byClient["Lumina Tech"]).toBe(1);
      expect(summary.byClient["Aura Wellness"]).toBe(1);
      expect(summary.byClient["Heritage Foods"]).toBe(1);
      expect(summary.byClient["Velvet & Vine"]).toBe(1);
      expect(summary.byClient["Nordic Nest"]).toBe(1);
      expect(summary.byClient["Organization (Internal)"]).toBe(1);
    });
  });

  describe("filterBrands", () => {
    it("filters by query", () => {
      const filtered = filterBrands(demoBrands, { query: "evolving", clients: mockClients });
      expect(filtered.length).toBe(2);
      expect(filtered.every(b => b.name.toLowerCase().includes("evolving"))).toBe(true);
    });

    it("filters by status", () => {
      const filtered = filterBrands(demoBrands, { status: "active", clients: mockClients });
      expect(filtered.length).toBe(5);
      expect(filtered.every(b => b.status === "Active")).toBe(true);
    });

    it("filters by category", () => {
      const filtered = filterBrands(demoBrands, { category: "Consumer Goods", clients: mockClients });
      expect(filtered.length).toBe(2);
      expect(filtered.every(b => b.category === "Consumer Goods")).toBe(true);
    });

    it("filters by client", () => {
      const filtered = filterBrands(demoBrands, { client: "c1", clients: mockClients });
      expect(filtered.length).toBe(2);
      expect(filtered.every(b => b.clientId === "c1")).toBe(true);
    });

    it("filters organization brands", () => {
      const filtered = filterBrands(demoBrands, { client: "org", clients: mockClients });
      expect(filtered.length).toBe(1);
      expect(filtered[0]!.isOrganizationBrand).toBe(true);
    });

    it("combines multiple filters", () => {
      const filtered = filterBrands(demoBrands, {
        status: "active",
        category: "Consumer Goods",
        clients: mockClients
      });
      expect(filtered.length).toBe(2);
    });
  });

  describe("collectBrandCategories", () => {
    it("returns unique sorted categories", () => {
      const categories = collectBrandCategories(demoBrands);
      expect(categories).toContain("Consumer Goods");
      expect(categories).toContain("Technology");
      expect(categories.length).toBe(7);
    });
  });

  describe("collectBrandClients", () => {
    it("returns client options with id and name", () => {
      const clientOptions = collectBrandClients(demoBrands, mockClients);
      expect(clientOptions.length).toBe(6);
      expect(clientOptions[0]!).toHaveProperty("id");
      expect(clientOptions[0]!).toHaveProperty("name");
    });
  });

  describe("getBrandClientName", () => {
    it("returns client name for client brands", () => {
      const brand = demoBrands[0]!;
      const name = getBrandClientName(brand, mockClients);
      expect(name).toBe("Evolving Apes");
    });

    it("returns Organization (Internal) for org brands", () => {
      const brand = demoBrands[4]!;
      const name = getBrandClientName(brand, mockClients);
      expect(name).toBe("Organization (Internal)");
    });

    it("returns Unassigned for client brands without clientId", () => {
      const brand = { ...demoBrands[0]!, clientId: null, isOrganizationBrand: false };
      const name = getBrandClientName(brand, mockClients);
      expect(name).toBe("Unassigned");
    });
  });

  describe("isOrgBrand", () => {
    it("returns true for organization brands", () => {
      expect(isOrgBrand(demoBrands[4]!)).toBe(true); // b5
    });

    it("returns false for client brands", () => {
      expect(isOrgBrand(demoBrands[0]!)).toBe(false); // b1
    });
  });

  describe("getBrandStatusColor", () => {
    it("returns correct color classes", () => {
      expect(getBrandStatusColor("Active")).toContain("green");
      expect(getBrandStatusColor("Onboarding")).toContain("blue");
      expect(getBrandStatusColor("Paused")).toContain("yellow");
      expect(getBrandStatusColor("Archived")).toContain("gray");
    });
  });

  describe("getBrandStatusDotColor", () => {
    it("returns correct dot color classes", () => {
      expect(getBrandStatusDotColor("Active")).toBe("bg-green-500");
      expect(getBrandStatusDotColor("Onboarding")).toBe("bg-blue-500");
      expect(getBrandStatusDotColor("Paused")).toBe("bg-yellow-500");
      expect(getBrandStatusDotColor("Archived")).toBe("bg-gray-500");
    });
  });
});

describe("Brand Dashboard - Edge Cases", () => {
  it("handles empty brands array", () => {
    const summary = summarizeBrandPortfolio([], mockClients);
    expect(summary.total).toBe(0);
    expect(summary.active).toBe(0);
    expect(summary.archived).toBe(0);
    expect(Object.keys(summary.byCategory).length).toBe(0);
    expect(Object.keys(summary.byClient).length).toBe(0);
  });

  it("handles brands with missing category", () => {
    const brandsWithoutCategory = [{
      ...demoBrands[0]!,
      id: "test",
      category: "",
      isOrganizationBrand: false
    }];
    const summary = summarizeBrandPortfolio(brandsWithoutCategory, mockClients);
    expect(summary.byCategory["Uncategorized"]).toBe(1);
  });

  it("handles filter with no matches", () => {
    const filtered = filterBrands(demoBrands, { query: "nonexistent", clients: mockClients });
    expect(filtered.length).toBe(0);
  });
});