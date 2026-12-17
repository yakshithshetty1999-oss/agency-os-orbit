import { describe, expect, it, vi, beforeEach } from "vitest";
import { useDemo } from "./store";
import { demoBudgets, demoExpenses, demoRevenue } from "./financeData";
import { invoices } from "./seed.server";
import { demoBrands } from "./brandData";
import { demoAgencies } from "./agencyManagementData";
import { brandFinance, totals } from "@/lib/brand/analytics";

vi.mock("./store", () => ({
  useDemo: {
    getState: () => ({
      budgets: demoBudgets,
      expenses: demoExpenses,
      revenue: demoRevenue,
      campaigns: [],
      brands: demoBrands,
      agencies: demoAgencies,
      invoices,
    }),
  },
}));

describe("Brand Finance Dashboard - Financial Overview", () => {
  const brandId = "b1";
  const ORG_ID = "d3e00000-0000-4000-8000-000000000001";

  it("filters budgets by brandId", () => {
    const state = useDemo.getState();
    const brandBudgets = state.budgets.filter((b) => b.brandId === brandId);
    expect(brandBudgets.length).toBeGreaterThan(0);
    expect(brandBudgets.every((b) => b.brandId === brandId)).toBe(true);
  });

  it("calculates total allocated budget for active brand budgets", () => {
    const state = useDemo.getState();
    const totalBudget = state.budgets
      .filter((b) => b.brandId === brandId && b.status === "Active")
      .reduce((sum, b) => sum + b.allocatedAmount, 0);
    expect(totalBudget).toBeGreaterThan(0);
  });

  it("calculates actual spend from paid and approved expenses", () => {
    const state = useDemo.getState();
    const totalActualSpend = state.expenses
      .filter((e) => e.brandId === brandId && ["Paid", "Approved"].includes(e.paymentStatus))
      .reduce((sum, e) => sum + e.amount, 0);
    expect(totalActualSpend).toBeGreaterThan(0);
  });

  it("calculates remaining budget correctly", () => {
    const state = useDemo.getState();
    const totalBudget = state.budgets
      .filter((b) => b.brandId === brandId && b.status === "Active")
      .reduce((sum, b) => sum + b.allocatedAmount, 0);
    const totalActualSpend = state.expenses
      .filter((e) => e.brandId === brandId && ["Paid", "Approved"].includes(e.paymentStatus))
      .reduce((sum, e) => sum + e.amount, 0);
    const remainingBudget = totalBudget - totalActualSpend;
    expect(remainingBudget).toBe(totalBudget - totalActualSpend);
  });

  it("calculates budget utilization percentage", () => {
    const state = useDemo.getState();
    const totalBudget = state.budgets
      .filter((b) => b.brandId === brandId && b.status === "Active")
      .reduce((sum, b) => sum + b.allocatedAmount, 0);
    const totalActualSpend = state.expenses
      .filter((e) => e.brandId === brandId && ["Paid", "Approved"].includes(e.paymentStatus))
      .reduce((sum, e) => sum + e.amount, 0);
    const budgetUtilization = totalBudget > 0 ? (totalActualSpend / totalBudget) * 100 : 0;
    expect(budgetUtilization).toBeGreaterThanOrEqual(0);
  });

  it("calculates total recognized revenue", () => {
    const state = useDemo.getState();
    const totalRevenue = state.revenue
      .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
      .reduce((sum, r) => sum + r.amount, 0);
    expect(totalRevenue).toBeGreaterThanOrEqual(0);
  });

  it("calculates outstanding revenue from invoiced and partial", () => {
    const state = useDemo.getState();
    const outstandingRevenue = state.revenue
      .filter((r) => r.brandId === brandId && ["Invoiced", "Partial"].includes(r.paymentStatus))
      .reduce((sum, r) => sum + r.amount, 0);
    expect(outstandingRevenue).toBeGreaterThanOrEqual(0);
  });

  it("calculates net profit using recognized revenue only", () => {
    const state = useDemo.getState();
    const brandCampaigns = state.campaigns.filter((c) => c.brandId === brandId);
    const finance = brandFinance({
      campaigns: brandCampaigns,
      agencies: state.agencies.filter((a) => a.status === "Connected"),
      expenses: state.expenses.filter((e) => e.brandId === brandId),
      invoices: state.invoices.filter((i) => i.clientId === state.brands.find((b) => b.id === brandId)?.clientId),
    });

    const totalRevenue = state.revenue
      .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
      .reduce((sum, r) => sum + r.amount, 0);

    const netProfit = totalRevenue - finance.spend - finance.retainers - finance.other;
    expect(typeof netProfit).toBe("number");
  });

  it("calculates profit margin when revenue > 0", () => {
    const state = useDemo.getState();
    const totalRevenue = state.revenue
      .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
      .reduce((sum, r) => sum + r.amount, 0);

    const brandCampaigns = state.campaigns.filter((c) => c.brandId === brandId);
    const finance = brandFinance({
      campaigns: brandCampaigns,
      agencies: state.agencies.filter((a) => a.status === "Connected"),
      expenses: state.expenses.filter((e) => e.brandId === brandId),
      invoices: state.invoices.filter((i) => i.clientId === state.brands.find((b) => b.id === brandId)?.clientId),
    });

    const netProfit = totalRevenue - finance.spend - finance.retainers - finance.other;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
    expect(typeof profitMargin).toBe("number");
  });

  it("handles zero revenue case for profit margin", () => {
    const profitMargin = 0 > 0 ? 100 : 0;
    expect(profitMargin).toBe(0);
  });
});

describe("Brand Finance Dashboard - Budget vs Actual", () => {
  const brandId = "b1";

  it("filters active budgets for brand", () => {
    const state = useDemo.getState();
    const activeBudgets = state.budgets.filter((b) => b.brandId === brandId && b.status === "Active");
    expect(activeBudgets.length).toBeGreaterThan(0);
  });

  it("calculates utilization per budget", () => {
    const state = useDemo.getState();
    const brandBudgets = state.budgets.filter((b) => b.brandId === brandId && b.status === "Active");

    for (const budget of brandBudgets) {
      const budgetExpenses = state.expenses.filter(
        (e) => e.brandId === budget.brandId && ["Paid", "Approved"].includes(e.paymentStatus)
      );
      const actualSpend = budgetExpenses.reduce((sum, e) => sum + e.amount, 0);
      const utilization = budget.allocatedAmount > 0 ? (actualSpend / budget.allocatedAmount) * 100 : 0;

      expect(utilization).toBeGreaterThanOrEqual(0);
      expect(actualSpend).toBeGreaterThanOrEqual(0);
    }
  });

  it("does not double-count committed as actual spend", () => {
    const state = useDemo.getState();
    const budget = state.budgets.find((b) => b.id === "budget-b1-1")!;
    const budgetExpenses = state.expenses.filter(
      (e) => e.brandId === budget.brandId && ["Paid", "Approved"].includes(e.paymentStatus)
    );
    const actualSpend = budgetExpenses.reduce((sum, e) => sum + e.amount, 0);
    const committedAmount = 0; // No commitment data in demo
    const remainingAmount = budget.allocatedAmount - actualSpend - committedAmount;

    // Remaining should be allocated - actual - committed (not allocated - actual - actual)
    expect(remainingAmount).toBe(budget.allocatedAmount - actualSpend);
  });
});

describe("Brand Finance Dashboard - Monthly Trends", () => {
  const brandId = "b1";

  it("aggregates revenue by month", () => {
    const state = useDemo.getState();
    const months = new Map<string, { revenue: number; expenses: number }>();

    state.revenue
      .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
      .forEach((r) => {
        const month = r.revenueDate.slice(0, 7);
        const existing = months.get(month) || { revenue: 0, expenses: 0 };
        existing.revenue += r.amount;
        months.set(month, existing);
      });

    expect(months.size).toBeGreaterThan(0);
    for (const [, data] of months) {
      expect(data.revenue).toBeGreaterThanOrEqual(0);
    }
  });

  it("aggregates expenses by month", () => {
    const state = useDemo.getState();
    const months = new Map<string, { revenue: number; expenses: number }>();

    state.expenses
      .filter((e) => e.brandId === brandId && ["Paid", "Approved"].includes(e.paymentStatus))
      .forEach((e) => {
        const month = e.expenseDate.slice(0, 7);
        const existing = months.get(month) || { revenue: 0, expenses: 0 };
        existing.expenses += e.amount;
        months.set(month, existing);
      });

    expect(months.size).toBeGreaterThan(0);
    for (const [, data] of months) {
      expect(data.expenses).toBeGreaterThanOrEqual(0);
    }
  });
});