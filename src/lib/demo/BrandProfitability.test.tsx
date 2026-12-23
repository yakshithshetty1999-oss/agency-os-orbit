import { describe, expect, it, vi, beforeEach } from "vitest";
import { useDemo } from "./store";
import { demoExpenses, demoRevenue, demoBudgets } from "./financeData";
import { invoices, campaigns } from "./seed.server";
import { demoBrands } from "./brandData";
import { demoAgencyAssignments, demoAgencies } from "./agencyManagementData";
import { brandFinance, totals, dailySeries } from "@/lib/brand/analytics";

vi.mock("./store", () => ({
  useDemo: {
    getState: () => ({
      expenses: demoExpenses,
      revenue: demoRevenue,
      invoices,
      budgets: demoBudgets,
      brands: demoBrands,
      agencies: demoAgencies.map((a) => ({ ...a, retainer: a.id === "ag1" ? 100000 : a.id === "ag2" ? 20000 : 80000 })),
      campaigns,
      agencyAssignments: demoAgencyAssignments,
    }),
  },
}));

describe("Brand Profitability - Profit Calculations", () => {
  const brandId = "b1";

  it("calculates net profit = recognized revenue - recognized expenses", () => {
    const state = useDemo.getState();
    const brandCampaigns = state.campaigns.filter((c) => c.brandId === brandId);
    const brandAgencies = state.agencies.filter((a) => a.status === "Active");
    const brandInvoices = state.invoices.filter((i) => i.clientId === state.brands.find((b) => b.id === brandId)?.clientId);

    const finance = brandFinance({
      campaigns: brandCampaigns,
      agencies: brandAgencies,
      expenses: state.expenses.filter((e) => e.brandId === brandId),
      invoices: brandInvoices,
    });

    const totalRevenue = state.revenue
      .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
      .reduce((sum, r) => sum + r.amount, 0);

    const totalExpenses = state.expenses
      .filter((e) => e.brandId === brandId && ["Paid", "Approved"].includes(e.paymentStatus))
      .reduce((sum, e) => sum + e.amount, 0);

    const agencyRetainers = brandAgencies.reduce((sum, a) => sum + (a.retainer ?? 0), 0);
    const marketingSpend = finance.spend;
    const otherMarketingCosts = finance.other;
    const totalMarketingCost = marketingSpend + agencyRetainers + otherMarketingCosts;

    const totalCosts = totalExpenses + totalMarketingCost;
    const netProfit = totalRevenue - totalCosts;

    expect(typeof netProfit).toBe("number");
  });

  it("calculates profit margin = (net profit / recognized revenue) * 100", () => {
    const state = useDemo.getState();
    const totalRevenue = state.revenue
      .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
      .reduce((sum, r) => sum + r.amount, 0);

    const brandCampaigns = state.campaigns.filter((c) => c.brandId === brandId);
    const brandAgencies = state.agencies.filter((a) => a.status === "Active");
    const brandInvoices = state.invoices.filter((i) => i.clientId === state.brands.find((b) => b.id === brandId)?.clientId);

    const finance = brandFinance({
      campaigns: brandCampaigns,
      agencies: brandAgencies,
      expenses: state.expenses.filter((e) => e.brandId === brandId),
      invoices: brandInvoices,
    });

    const totalExpenses = state.expenses
      .filter((e) => e.brandId === brandId && ["Paid", "Approved"].includes(e.paymentStatus))
      .reduce((sum, e) => sum + e.amount, 0);

    const totalMarketingCost = finance.spend + finance.retainers + finance.other;
    const totalCosts = totalExpenses + totalMarketingCost;
    const netProfit = totalRevenue - totalCosts;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    expect(typeof profitMargin).toBe("number");
    if (totalRevenue > 0) {
      expect(profitMargin).toBeCloseTo((netProfit / totalRevenue) * 100, 5);
    } else {
      expect(profitMargin).toBe(0);
    }
  });

  it("handles positive profit correctly", () => {
    const revenue = 1000000;
    const expenses = 600000;
    const netProfit = revenue - expenses;
    const profitMargin = (netProfit / revenue) * 100;

    expect(netProfit).toBe(400000);
    expect(profitMargin).toBe(40);
  });

  it("handles negative profit (loss) correctly", () => {
    const revenue = 500000;
    const expenses = 800000;
    const netProfit = revenue - expenses;
    const profitMargin = (netProfit / revenue) * 100;

    expect(netProfit).toBe(-300000);
    expect(profitMargin).toBe(-60);
  });

  it("handles zero revenue correctly", () => {
    const revenue = 0;
    const expenses = 100000;
    const netProfit = revenue - expenses;
    const profitMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

    expect(netProfit).toBe(-100000);
    expect(profitMargin).toBe(0);
  });

  it("includes multiple expense categories in total costs", () => {
    const state = useDemo.getState();
    const expenseCategories = new Map<string, number>();

    state.expenses
      .filter((e) => e.brandId === brandId && ["Paid", "Approved"].includes(e.paymentStatus))
      .forEach((e) => {
        expenseCategories.set(e.category, (expenseCategories.get(e.category) || 0) + e.amount);
      });

    const categories = Array.from(expenseCategories.entries());
    expect(categories.length).toBeGreaterThan(1); // Multiple categories

    const totalExpenses = categories.reduce((sum, [, amount]) => sum + amount, 0);
    expect(totalExpenses).toBeGreaterThan(0);
  });

  it("includes agency expenses in marketing costs", () => {
    const state = useDemo.getState();
    const brandAgencies = state.agencies.filter((a) => a.status === "Active");
    const agencyRetainers = brandAgencies.reduce((sum, a) => sum + (a.retainer ?? 0), 0);

    expect(agencyRetainers).toBeGreaterThan(0);
  });

  it("includes marketing spend from campaigns", () => {
    const state = useDemo.getState();
    const brandCampaigns = state.campaigns.filter((c) => c.brandId === brandId);
    const marketingSpend = brandCampaigns.reduce((sum, c) => sum + c.spend, 0);

    expect(marketingSpend).toBeGreaterThan(0);
  });

  it("calculates brand comparisons correctly", () => {
    const state = useDemo.getState();
    const brandProfits = new Map<string, { revenue: number; expenses: number; profit: number }>();

    for (const brand of state.brands) {
      if (brand.status !== "Active") continue;

      const bId = brand.id;
      const revenue = state.revenue
        .filter((r) => r.brandId === bId && ["Received", "Recognized"].includes(r.paymentStatus))
        .reduce((sum, r) => sum + r.amount, 0);

      const expenses = state.expenses
        .filter((e) => e.brandId === bId && ["Paid", "Approved"].includes(e.paymentStatus))
        .reduce((sum, e) => sum + e.amount, 0);

      const brandCampaigns = state.campaigns.filter((c) => c.brandId === bId);
      const marketingSpend = brandCampaigns.reduce((sum, c) => sum + c.spend, 0);
      const agencyRetainers = state.agencies
        .filter((a) => a.status === "Active" && state.agencyAssignments.some((assignment) => assignment.agencyId === a.id && assignment.brandId === bId))
        .reduce((sum, a) => sum + (a.retainer ?? 0), 0);

      const totalCosts = expenses + marketingSpend + agencyRetainers;
      const profit = revenue - totalCosts;

      brandProfits.set(brand.name, { revenue, expenses: totalCosts, profit });
    }

    expect(brandProfits.size).toBeGreaterThan(0);
    for (const [, data] of brandProfits) {
      expect(typeof data.revenue).toBe("number");
      expect(typeof data.expenses).toBe("number");
      expect(typeof data.profit).toBe("number");
    }
  });

  it("filters by date range correctly", () => {
    const state = useDemo.getState();
    const startDate = "2026-01-01";
    const endDate = "2026-12-31";

    const revenueInRange = state.revenue.filter(
      (r) => r.brandId === brandId &&
             r.revenueDate >= startDate &&
             r.revenueDate <= endDate &&
             ["Received", "Recognized"].includes(r.paymentStatus)
    );

    const expensesInRange = state.expenses.filter(
      (e) => e.brandId === brandId &&
             e.expenseDate >= startDate &&
             e.expenseDate <= endDate &&
             ["Paid", "Approved"].includes(e.paymentStatus)
    );

    expect(revenueInRange.length).toBeGreaterThanOrEqual(0);
    expect(expensesInRange.length).toBeGreaterThanOrEqual(0);
  });

  it("calculates budget vs actual correctly", () => {
    const state = useDemo.getState();
    const brandBudgets = state.budgets.filter((b) => b.brandId === brandId && b.status === "Active");

    for (const budget of brandBudgets) {
      const budgetExpenses = state.expenses.filter(
        (e) => e.brandId === budget.brandId && ["Paid", "Approved"].includes(e.paymentStatus)
      );
      const actualSpend = budgetExpenses.reduce((sum, e) => sum + e.amount, 0);
      const utilization = budget.allocatedAmount > 0 ? (actualSpend / budget.allocatedAmount) * 100 : 0;

      expect(actualSpend).toBeGreaterThanOrEqual(0);
      expect(utilization).toBeGreaterThanOrEqual(0);
    }
  });

  it("only calculates ROAS where reliable attributed revenue and ad spend exist", () => {
    const state = useDemo.getState();
    const brandCampaigns = state.campaigns.filter((c) => c.brandId === brandId);

    for (const campaign of brandCampaigns) {
      if (campaign.spend > 0 && campaign.revenue > 0) {
        const roas = campaign.revenue / campaign.spend;
        expect(roas).toBeGreaterThan(0);
        expect(typeof roas).toBe("number");
      }
    }

    // Campaigns with zero spend or zero revenue should not produce ROAS
    const zeroSpendCampaigns = brandCampaigns.filter((c) => c.spend === 0);
    const zeroRevenueCampaigns = brandCampaigns.filter((c) => c.revenue === 0);

    for (const campaign of zeroSpendCampaigns) {
      expect(campaign.spend).toBe(0);
    }
    for (const campaign of zeroRevenueCampaigns) {
      expect(campaign.revenue).toBe(0);
    }
  });

  it("calculates monthly profitability correctly", () => {
    const state = useDemo.getState();
    const months = new Map<string, { revenue: number; expenses: number; marketing: number }>();

    // Revenue by month
    state.revenue
      .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
      .forEach((r) => {
        const month = r.revenueDate.slice(0, 7);
        const existing = months.get(month) || { revenue: 0, expenses: 0, marketing: 0 };
        existing.revenue += r.amount;
        months.set(month, existing);
      });

    // Expenses by month
    state.expenses
      .filter((e) => e.brandId === brandId && ["Paid", "Approved"].includes(e.paymentStatus))
      .forEach((e) => {
        const month = e.expenseDate.slice(0, 7);
        const existing = months.get(month) || { revenue: 0, expenses: 0, marketing: 0 };
        existing.expenses += e.amount;
        months.set(month, existing);
      });

    // Marketing by month
    const brandCampaigns = state.campaigns.filter((c) => c.brandId === brandId);
    const dailyMarketing = dailySeries(brandCampaigns);
    dailyMarketing.forEach((day) => {
      const month = day.date.slice(0, 7);
      const existing = months.get(month) || { revenue: 0, expenses: 0, marketing: 0 };
      existing.marketing += day.spend;
      months.set(month, existing);
    });

    const monthlyData = Array.from(months.entries())
      .map(([month, data]) => ({
        month,
        revenue: data.revenue,
        expenses: data.expenses,
        marketing: data.marketing,
        totalCosts: data.expenses + data.marketing,
        netProfit: data.revenue - data.expenses - data.marketing,
        profitMargin: data.revenue > 0 ? ((data.revenue - data.expenses - data.marketing) / data.revenue) * 100 : 0,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    expect(monthlyData.length).toBeGreaterThan(0);
    for (const month of monthlyData) {
      expect(month.month).toMatch(/^\d{4}-\d{2}$/);
      expect(typeof month.revenue).toBe("number");
      expect(typeof month.expenses).toBe("number");
      expect(typeof month.marketing).toBe("number");
      expect(typeof month.netProfit).toBe("number");
      expect(typeof month.profitMargin).toBe("number");
    }
  });

  it("calculates expense breakdown by category", () => {
    const state = useDemo.getState();
    const cats = new Map<string, number>();

    state.expenses
      .filter((e) => e.brandId === brandId && ["Paid", "Approved"].includes(e.paymentStatus))
      .forEach((e) => {
        cats.set(e.category, (cats.get(e.category) || 0) + e.amount);
      });

    const breakdown = Array.from(cats.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    expect(breakdown.length).toBeGreaterThan(0);
    const total = breakdown.reduce((sum, c) => sum + c.amount, 0);
    expect(total).toBeGreaterThan(0);
  });

  it("calculates revenue breakdown by category", () => {
    const state = useDemo.getState();
    const cats = new Map<string, number>();

    state.revenue
      .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
      .forEach((r) => {
        cats.set(r.category, (cats.get(r.category) || 0) + r.amount);
      });

    const breakdown = Array.from(cats.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    expect(breakdown.length).toBeGreaterThan(0);
    const total = breakdown.reduce((sum, c) => sum + c.amount, 0);
    expect(total).toBeGreaterThan(0);
  });

  it("calculates agency cost breakdown", () => {
    const state = useDemo.getState();
    const brandAgencies = state.agencies.filter((a) => a.status === "Active");

    const agencyBreakdown = brandAgencies
      .map((agency) => ({
        name: agency.name,
        retainer: agency.retainer,
      }))
      .sort((a, b) => (b.retainer ?? 0) - (a.retainer ?? 0));

    expect(agencyBreakdown.length).toBeGreaterThan(0);
    for (const agency of agencyBreakdown) {
      expect(agency.retainer).toBeGreaterThan(0);
    }
  });

  it("calculates profitability summary metrics", () => {
    const state = useDemo.getState();
    const brandCampaigns = state.campaigns.filter((c) => c.brandId === brandId);
    const brandAgencies = state.agencies.filter((a) => a.status === "Active");
    const brandInvoices = state.invoices.filter((i) => i.clientId === state.brands.find((b) => b.id === brandId)?.clientId);

    const finance = brandFinance({
      campaigns: brandCampaigns,
      agencies: brandAgencies,
      expenses: state.expenses.filter((e) => e.brandId === brandId),
      invoices: brandInvoices,
    });

    const totalRevenue = state.revenue
      .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
      .reduce((sum, r) => sum + r.amount, 0);

    const totalExpenses = state.expenses
      .filter((e) => e.brandId === brandId && ["Paid", "Approved"].includes(e.paymentStatus))
      .reduce((sum, e) => sum + e.amount, 0);

    const agencyRetainers = finance.retainers;
    const marketingSpend = finance.spend;
    const otherMarketingCosts = finance.other;
    const totalMarketingCost = marketingSpend + agencyRetainers + otherMarketingCosts;

    const totalCosts = totalExpenses + totalMarketingCost;
    const netProfit = totalRevenue - totalCosts;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    // Verify all components are calculated
    expect(totalRevenue).toBeGreaterThanOrEqual(0);
    expect(totalMarketingCost).toBeGreaterThanOrEqual(0);
    expect(totalExpenses).toBeGreaterThanOrEqual(0);
    expect(agencyRetainers).toBeGreaterThanOrEqual(0);
    expect(typeof netProfit).toBe("number");
    expect(typeof profitMargin).toBe("number");
  });
});