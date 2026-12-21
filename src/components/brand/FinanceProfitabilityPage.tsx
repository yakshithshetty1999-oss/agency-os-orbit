import { Block as Panel } from "@/components/brand/ui";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  DollarSign,
  Filter,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MultiChart } from "@/components/app/charts";
import { PageHeader, Kpi, StatusBadge } from "@/components/app/ui-bits";
import { FilterSelect } from "@/components/app/filters";
import { useDemo } from "@/lib/demo/store";
import { useBrandMarketing } from "@/components/brand/useBrandMarketing";
import { brandFinance, totals, dailySeries } from "@/lib/brand/analytics";
import { inr, pct, fmtRoas, num } from "@/lib/format";
import { seo } from "@/lib/seo";

export function BrandFinanceProfitability() {
  const { brandId, isValid, isArchived } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/finance/profitability" });
  const search = useSearch({ from: "/brand/finance/profitability" });
  const { campaigns, brands, agencies, expenses, revenue: revenueRecords, invoices, budgets } = useDemo();

  if (!isValid || !brandId) {
    return (
      <div className="min-w-0">
        <PageHeader title="Profitability" description="Brand-level profitability analysis and reports." />
        <div className="rounded-xl border bg-card p-8 text-center">
          <div className="mx-auto mb-4 size-12 rounded-full bg-muted flex items-center justify-center">
            <DollarSign className="size-6 text-muted-foreground" />
          </div>
          <h2 className="text-lg font-semibold">No Valid Brand Context</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Please select a workspace that has a brand association configured.
          </p>
        </div>
      </div>
    );
  }

  const brand = brands.find((b) => b.id === brandId);
  const brandCampaigns = campaigns.filter((c) => c.brandId === brandId);
  const brandExpenses = expenses.filter((e) => e.brandId === brandId);
  const brandRevenue = revenueRecords.filter((r) => r.brandId === brandId);
  const brandInvoices = invoices.filter((i) => i.clientId === brand?.clientId);
  const brandAgencies = agencies.filter((a) => a.status === "Active");
  const brandBudgets = budgets.filter((b) => b.brandId === brandId);

  const finance = brandFinance({
    campaigns: brandCampaigns,
    agencies: brandAgencies,
    expenses: expenses.filter((e) => e.brandId === brandId),
    invoices: brandInvoices,
  });

  const t = totals(brandCampaigns);
  const series = dailySeries(brandCampaigns).slice(-12);

  // Profitability calculations - MUTUALLY EXCLUSIVE CLASSIFICATIONS
  // Revenue: only recognized + received
  const totalRevenue = revenueRecords
    .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
    .reduce((sum, r) => sum + r.amount, 0);

  // Operating expenses: expense ledger EXCLUDING advertising and agency fees
  // (ad spend comes from campaign analytics, agency fees from agency retainers)
  const operatingExpenses = expenses
    .filter((e) => e.brandId === brandId
      && ["Paid", "Approved"].includes(e.paymentStatus)
      && !["Marketing & Advertising", "Agency Fees", "Retainer"].includes(e.category))
    .reduce((sum, e) => sum + e.amount, 0);

  // Marketing costs from analytics (single source of truth)
  const marketingSpend = finance.spend;           // Campaign ad spend (Meta, Google, etc.)
  const agencyRetainers = finance.retainers;      // Agency monthly retainers
  const otherMarketingCosts = finance.other;      // Other marketing expenses (software, production, etc.)
  const totalMarketingCost = marketingSpend + agencyRetainers + otherMarketingCosts;

  // Total costs = Operating expenses + Marketing costs (mutually exclusive)
  const totalCosts = operatingExpenses + totalMarketingCost;
  const netProfit = totalRevenue - totalCosts;
  const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  // Monthly profitability - MUTUALLY EXCLUSIVE CLASSIFICATIONS
  const monthlyProfitability = useMemo(() => {
    const months = new Map<string, { revenue: number; operatingExpenses: number; marketingSpend: number; agencyRetainers: number; otherMarketing: number }>();

    // Aggregate revenue by month
    revenueRecords
      .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
      .forEach((r) => {
        const month = r.revenueDate.slice(0, 7);
        const existing = months.get(month) || { revenue: 0, operatingExpenses: 0, marketingSpend: 0, agencyRetainers: 0, otherMarketing: 0 };
        existing.revenue += r.amount;
        months.set(month, existing);
      });

    // Aggregate operating expenses by month (EXCLUDING advertising and agency fees)
    expenses
      .filter((e) => e.brandId === brandId
        && ["Paid", "Approved"].includes(e.paymentStatus)
        && !["Marketing & Advertising", "Agency Fees", "Retainer"].includes(e.category))
      .forEach((e) => {
        const month = e.expenseDate.slice(0, 7);
        const existing = months.get(month) || { revenue: 0, operatingExpenses: 0, marketingSpend: 0, agencyRetainers: 0, otherMarketing: 0 };
        existing.operatingExpenses += e.amount;
        months.set(month, existing);
      });

    // Marketing spend by month from campaign daily series
    const dailyMarketing = dailySeries(brandCampaigns);
    dailyMarketing.forEach((day) => {
      const month = day.date.slice(0, 7);
      const existing = months.get(month) || { revenue: 0, operatingExpenses: 0, marketingSpend: 0, agencyRetainers: 0, otherMarketing: 0 };
      existing.marketingSpend += day.spend;
      months.set(month, existing);
    });

    // Agency retainers by month (approximate: monthly retainer * months in range)
    // For simplicity, distribute annual retainer across months
    const connectedAgencies = brandAgencies.filter((a) => a.status === "Active");
    connectedAgencies.forEach((agency) => {
      const monthlyRetainer = (agency.retainer ?? 0);
      Array.from(months.entries()).forEach(([month, data]) => {
        data.agencyRetainers += monthlyRetainer;
      });
    });

    // Other marketing costs by month from finance.other (approximate distribution)
    // This is a simplification - in production, would track by date
    const totalOtherMarketing = finance.other;
    const monthCount = months.size || 1;
    const monthlyOther = totalOtherMarketing / monthCount;
    Array.from(months.entries()).forEach(([month, data]) => {
      data.otherMarketing += monthlyOther;
    });

    return Array.from(months.entries())
      .map(([month, data]) => {
        const totalMarketing = data.marketingSpend + data.agencyRetainers + data.otherMarketing;
        const totalCosts = data.operatingExpenses + totalMarketing;
        const netProfit = data.revenue - totalCosts;
        return {
          month,
          revenue: data.revenue,
          operatingExpenses: data.operatingExpenses,
          marketingSpend: data.marketingSpend,
          agencyRetainers: data.agencyRetainers,
          otherMarketing: data.otherMarketing,
          totalMarketingCost: totalMarketing,
          totalCosts,
          netProfit,
          profitMargin: data.revenue > 0 ? (netProfit / data.revenue) * 100 : 0,
        };
      })
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-12);
  }, [revenueRecords, expenses, brandCampaigns, brandAgencies, finance]);

  // Operating expense breakdown by category (EXCLUDING advertising and agency fees)
  const expenseByCategory = useMemo(() => {
    const cats = new Map<string, number>();
    expenses
      .filter((e) => e.brandId === brandId
        && ["Paid", "Approved"].includes(e.paymentStatus)
        && !["Marketing & Advertising", "Agency Fees", "Retainer"].includes(e.category))
      .forEach((e) => {
        cats.set(e.category, (cats.get(e.category) || 0) + e.amount);
      });
    return Array.from(cats.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses, brandId]);

  // Revenue by category
  const revenueByCategory = useMemo(() => {
    const cats = new Map<string, number>();
    revenueRecords
      .filter((r) => r.brandId === brandId && ["Received", "Recognized"].includes(r.paymentStatus))
      .forEach((r) => {
        cats.set(r.category, (cats.get(r.category) || 0) + r.amount);
      });
    return Array.from(cats.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [revenueRecords, brandId]);

  // Agency cost breakdown
  const agencyCostBreakdown = brandAgencies
    .filter((a) => a.status === "Active")
    .map((agency) => ({
      name: agency.name,
      retainer: (agency.retainer ?? 0),
      // Could add project fees from expenses
    }))
    .sort((a, b) => b.retainer - (a.retainer ?? 0));

  return (
    <div className="min-w-0">
      <PageHeader
        title="Profitability"
        description="Brand-level profitability analysis with revenue, expenses, and margin analysis."
        actions={
          <Button size="sm" variant="outline" asChild>
            <Link to={`/brand/${brandId}`}>
              <ArrowUpRight className="size-3.5 mr-1" />
              Brand Profile
            </Link>
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <Kpi
          label="Total Revenue"
          value={inr(totalRevenue)}
          icon={DollarSign}
          iconClassName="text-green-500"
        />
        <Kpi
          label="Total Costs"
          value={inr(totalCosts)}
          icon={CreditCard}
          iconClassName="text-red-500"
          invert
        />
        <Kpi
          label="Net Profit"
          value={inr(netProfit)}
          hint={profitMargin > 0 ? `${profitMargin.toFixed(1)}% margin` : "Loss"}
          icon={TrendingUp}
          iconClassName={netProfit >= 0 ? "text-green-500" : "text-red-500"}
        />
        <Kpi
          label="Profit Margin"
          value={profitMargin > 0 ? `${profitMargin.toFixed(1)}%` : "—"}
          hint="Net profit / Revenue"
          icon={TrendingUp}
          iconClassName={netProfit >= 0 ? "text-green-500" : "text-red-500"}
        />
        <Kpi
          label="Marketing Spend"
          value={inr(totalMarketingCost)}
          hint={`Ad: ${inr(marketingSpend)} · Retainers: ${inr(agencyRetainers)} · Other: ${inr(otherMarketingCosts)}`}
          icon={Wallet}
          iconClassName="text-blue-500"
        />
        <Kpi
          label="Marketing % of Revenue"
          value={totalRevenue > 0 ? `${((totalMarketingCost / totalRevenue) * 100).toFixed(1)}%` : "—"}
          hint="Marketing efficiency"
          icon={TrendingUp}
          iconClassName="text-purple-500"
        />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Monthly Profitability" subtitle="Revenue, costs and net profit trend" details={<div className="space-y-2 text-sm"><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-500" /><span>Revenue</span></div><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500" /><span>Total Costs</span></div><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-blue-500" /><span>Marketing Spend</span></div><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-500" /><span>Net Profit</span></div></div>}>
          <MultiChart
            data={monthlyProfitability.map((d) => ({ month: d.month, revenue: d.revenue, costs: d.totalCosts, marketing: d.totalMarketingCost, profit: d.netProfit }))}
            x="month"
            money
            series={[
              { key: "revenue", label: "Revenue", type: "area" },
              { key: "costs", label: "Total Costs", type: "area", color: "var(--destructive)" },
              { key: "marketing", label: "Marketing", type: "area", color: "var(--chart-2)" },
              { key: "profit", label: "Net Profit", type: "line", color: "var(--chart-3)" },
            ]}
          />
        </Panel>

        <Panel title="Profit Margin Trend" subtitle="Monthly net profit margin %" details={<div className="space-y-2 text-sm"><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-500" /><span>Positive</span></div><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500" /><span>Negative</span></div></div>}>
          <MultiChart
            data={monthlyProfitability.map((d) => ({ month: d.month, margin: d.profitMargin }))}
            x="month"
            fmt={(v) => `${v.toFixed(1)}%`}
            series={[{ key: "margin", label: "Margin %", type: "area", color: "var(--chart-3)" }]}
          />
        </Panel>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Revenue Breakdown" subtitle={`Total: ${inr(totalRevenue)}`} details={<div className="space-y-1 text-xs text-muted-foreground">Recognized revenue only</div>}>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {revenueByCategory.slice(0, 8).map((cat) => (
              <div key={cat.category} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="truncate font-medium">{cat.category}</span>
                </div>
                <div className="text-right">
                  <p className="font-medium tabular-nums">{inr(cat.amount)}</p>
                  <p className="text-xs text-muted-foreground">
                    {totalRevenue > 0 ? ((cat.amount / totalRevenue) * 100).toFixed(1) : "0"}%
                  </p>
                </div>
              </div>
            ))}
            {revenueByCategory.length > 8 && (
              <div className="text-center text-sm text-muted-foreground">
                +{revenueByCategory.length - 8} more categories
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Operating Expense Breakdown" subtitle={`Total: ${inr(operatingExpenses)}`} details={<div className="space-y-1 text-xs text-muted-foreground">Paid & approved expenses (excl. advertising & agency fees)</div>}>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {expenseByCategory.slice(0, 8).map((cat) => (
              <div key={cat.category} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <span className="truncate font-medium">{cat.category}</span>
                </div>
                <div className="text-right">
                  <p className="font-medium tabular-nums">{inr(cat.amount)}</p>
                  <p className="text-xs text-muted-foreground">
                    {operatingExpenses > 0 ? ((cat.amount / operatingExpenses) * 100).toFixed(1) : "0"}%
                  </p>
                </div>
              </div>
            ))}
            {expenseByCategory.length > 8 && (
              <div className="text-center text-sm text-muted-foreground">
                +{expenseByCategory.length - 8} more categories
              </div>
            )}
          </div>
        </Panel>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Agency Cost Analysis" subtitle={`Total Retainers: ${inr(agencyRetainers)}/mo`} details={<div className="space-y-1 text-xs text-muted-foreground">Excludes project fees</div>}>
          <div className="space-y-3">
            {agencyCostBreakdown.map((agency) => (
              <div key={agency.name} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-sm font-medium">
                    {agency.name.split(" ").map((s) => s[0]).join("").slice(0, 2)}
                  </div>
                  <span className="font-medium">{agency.name}</span>
                </div>
                <div className="text-right">
                  <p className="font-medium">{inr((agency.retainer ?? 0))}/mo</p>
                  <p className="text-xs text-muted-foreground">
                    {totalRevenue > 0 ? (((agency.retainer ?? 0) / totalRevenue) * 100).toFixed(1) : "0"}% of revenue
                  </p>
                </div>
              </div>
            ))}
            {brandAgencies.filter((a) => a.status === "Active").length === 0 && (
              <p className="text-sm text-muted-foreground">No connected agencies.</p>
            )}
          </div>
        </Panel>

        <Panel title="Budget vs Actual" subtitle={brandBudgets.length > 0 ? "Active budgets only" : "No active budgets"} details={<div className="space-y-1 text-xs text-muted-foreground">Showing brand-level budgets</div>}>
          <div className="space-y-4">
            {brandBudgets.filter((b) => b.status === "Active").length > 0 ? (
              brandBudgets.filter((b) => b.status === "Active").map((budget) => {
                const budgetExpenses = expenses.filter((e) => e.brandId === budget.brandId && ["Paid", "Approved"].includes(e.paymentStatus));
                const actualSpend = budgetExpenses.reduce((sum, e) => sum + e.amount, 0);
                const utilization = budget.allocatedAmount > 0 ? (actualSpend / budget.allocatedAmount) * 100 : 0;
                return (
                  <div key={budget.id} className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{budget.name}</span>
                      <span className={utilization > 100 ? "text-destructive" : "text-muted-foreground"}>
                        {utilization.toFixed(1)}% utilized
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Allocated: {inr(budget.allocatedAmount)}</span>
                      <span className="font-medium">Spent: {inr(actualSpend)}</span>
                    </div>
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${Math.min(utilization, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-muted-foreground">No active budgets configured for this brand.</p>
            )}
          </div>
        </Panel>
      </div>

      <Panel title="Profitability Summary" subtitle="Key financial metrics at a glance">
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground">Revenue</p>
            <p className="mt-2 text-2xl font-bold">{inr(totalRevenue)}</p>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground">Marketing Spend</p>
            <p className="mt-2 text-2xl font-bold text-blue-600">{inr(totalMarketingCost)}</p>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground">Operating Expenses</p>
            <p className="mt-2 text-2xl font-bold text-red-600">{inr(operatingExpenses)}</p>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground">Agency Retainers</p>
            <p className="mt-2 text-2xl font-bold text-purple-600">{inr(agencyRetainers)}</p>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground">Net Profit</p>
            <p className={`mt-2 text-2xl font-bold ${netProfit >= 0 ? "text-green-600" : "text-red-600"}`}>
              {inr(netProfit)}
            </p>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground">Profit Margin</p>
            <p className={`mt-2 text-2xl font-bold ${profitMargin >= 0 ? "text-green-600" : "text-red-600"}`}>
              {profitMargin > 0 ? `${profitMargin.toFixed(1)}%` : "—"}
            </p>
          </div>
        </div>
      </Panel>
    </div>
  );
}

import { CreditCard, Clock, CheckCircle2 } from "lucide-react";