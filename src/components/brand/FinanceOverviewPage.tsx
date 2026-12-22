import { Block as Panel } from "@/components/brand/ui";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  ArrowUpRight,
  AlertCircle,
  Clock,
  CreditCard,
  DollarSign,
  Filter,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MultiChart } from "@/components/app/charts";
import { Kpi, PageHeader, StatusBadge } from "@/components/app/ui-bits";
import { FilterSelect } from "@/components/app/filters";
import { useDemo } from "@/lib/demo/store";
import { useBrandMarketing } from "@/components/brand/useBrandMarketing";
import { brandFinance, totals, dailySeries } from "@/lib/brand/analytics";
import { inr, pct, fmtRoas, num } from "@/lib/format";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

export function FinanceOverviewPage() {
  const { brandId, isValid } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/finance/overview" });
  const search = useSearch({ from: "/brand/finance/overview" });
  const { budgets, expenses, revenue: revenueRecords, campaigns, brands, agencies, invoices } = useDemo();

  if (!isValid || !brandId) {
    return (
      <div className="min-w-0">
        <PageHeader title="Financial Overview" description="Financial KPIs and trends for this brand." />
        <div className="rounded-xl border bg-card p-8 text-center">
          <div className="mx-auto mb-4 size-12 rounded-full bg-muted flex items-center justify-center">
            <Wallet className="size-6 text-muted-foreground" />
          </div>
          <h2 className="text-lg font-semibold">No Valid Brand Context</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Please select a workspace that has a brand association configured.
          </p>
        </div>
      </div>
    );
  }

  const brand = useDemo.getState().brands.find((b) => b.id === brandId);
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
  const series = dailySeries(brandCampaigns).slice(-30);

  // Budget calculations
  const totalBudget = budgets
    .filter((b) => b.brandId === brandId && b.status === "Active")
    .reduce((sum, b) => sum + b.allocatedAmount, 0);
  const totalActualSpend = expenses
    .filter((e) => e.brandId === brandId && ["Paid", "Approved"].includes(e.paymentStatus))
    .reduce((sum, e) => sum + e.amount, 0);
  const totalCommitted = 0; // Would need contract data
  const remainingBudget = totalBudget - totalActualSpend;
  const budgetUtilization = totalBudget > 0 ? (totalActualSpend / totalBudget) * 100 : 0;

  // Revenue calculations
  const totalRevenue = brandRevenue
    .filter((r) => ["Received", "Recognized"].includes(r.paymentStatus))
    .reduce((sum, r) => sum + r.amount, 0);
  const outstandingRevenue = brandRevenue
    .filter((r) => ["Invoiced", "Partial"].includes(r.paymentStatus))
    .reduce((sum, r) => sum + r.amount, 0);

  // Expenses by category
  const expensesByCategory = useMemo(() => {
    const cats = new Map<string, number>();
    expenses
      .filter((e) => e.brandId === brandId)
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
      .filter((r) => r.brandId === brandId)
      .forEach((r) => {
        cats.set(r.category, (cats.get(r.category) || 0) + r.amount);
      });
    return Array.from(cats.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [revenueRecords, brandId]);

  // Monthly trend data - MUTUALLY EXCLUSIVE CLASSIFICATIONS
  const monthlyData = useMemo(() => {
    const months = new Map<string, { revenue: number; operatingExpenses: number; marketingSpend: number; agencyRetainers: number; otherMarketing: number }>();

    // Revenue
    brandRevenue
      .filter((r) => ["Received", "Recognized"].includes(r.paymentStatus))
      .forEach((r) => {
        const month = r.revenueDate.slice(0, 7);
        const existing = months.get(month) || { revenue: 0, operatingExpenses: 0, marketingSpend: 0, agencyRetainers: 0, otherMarketing: 0 };
        existing.revenue += r.amount;
        months.set(month, existing);
      });

    // Operating expenses (excl. advertising & agency fees)
    brandExpenses
      .filter((e) => ["Paid", "Approved"].includes(e.paymentStatus)
        && !["Marketing & Advertising", "Agency Fees", "Retainer"].includes(e.category))
      .forEach((e) => {
        const month = e.expenseDate.slice(0, 7);
        const existing = months.get(month) || { revenue: 0, operatingExpenses: 0, marketingSpend: 0, agencyRetainers: 0, otherMarketing: 0 };
        existing.operatingExpenses += e.amount;
        months.set(month, existing);
      });

    // Marketing spend from campaign daily series
    const dailyMarketing = dailySeries(brandCampaigns);
    dailyMarketing.forEach((day) => {
      const month = day.date.slice(0, 7);
      const existing = months.get(month) || { revenue: 0, operatingExpenses: 0, marketingSpend: 0, agencyRetainers: 0, otherMarketing: 0 };
      existing.marketingSpend += day.spend;
      months.set(month, existing);
    });

    // Agency retainers (monthly approximation)
    const connectedAgencies = brandAgencies.filter((a) => a.status === "Active");
    connectedAgencies.forEach((agency) => {
      Array.from(months.entries()).forEach(([month, data]) => {
        data.agencyRetainers += (agency.retainer ?? 0);
      });
    });

    // Other marketing (distribute evenly)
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
        return {
          month,
          revenue: data.revenue,
          expenses: totalCosts,
          profit: data.revenue - totalCosts
        };
      })
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-12);
  }, [brandRevenue, brandExpenses, brandCampaigns, brandAgencies, finance]);

  // Mutually exclusive cost classification:
  // - Operating expenses: expense ledger EXCLUDING advertising & agency fees
  const operatingExpenses = expenses
    .filter((e) => e.brandId === brandId
      && ["Paid", "Approved"].includes(e.paymentStatus)
      && !["Marketing & Advertising", "Agency Fees", "Retainer"].includes(e.category))
    .reduce((sum, e) => sum + e.amount, 0);

  // Marketing costs from analytics (single source of truth)
  const marketingSpend = finance.spend;           // Campaign ad spend
  const agencyRetainers = finance.retainers;      // Agency retainers
  const otherMarketingCosts = finance.other;      // Other marketing expenses
  const totalMarketingCost = marketingSpend + agencyRetainers + otherMarketingCosts;

  const netProfit = totalRevenue - operatingExpenses - totalMarketingCost;
  const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  return (
    <div className="min-w-0">
      <PageHeader
        title="Financial Overview"
        description="Brand-level financial KPIs, trends and summaries."
        actions={
          <Button size="sm" variant="outline" asChild>
            <Link to="/brand">
              <ArrowUpRight className="size-3.5 mr-1" />
              Brand Profile
            </Link>
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-8">
        <Kpi
          label="Total Revenue"
          value={inr(totalRevenue)}
          hint={outstandingRevenue > 0 ? `Outstanding: ${inr(outstandingRevenue)}` : "All collected"}
          icon={DollarSign}
          iconClassName="text-green-500"
        />
        <Kpi
          label="Total Expenses"
          value={inr(operatingExpenses + marketingSpend + agencyRetainers + otherMarketingCosts)}
          hint={`Operating: ${inr(operatingExpenses)} · Ad: ${inr(marketingSpend)} · Retainers: ${inr(agencyRetainers)} · Other: ${inr(otherMarketingCosts)}`}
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
          label="Budget Utilization"
          value={totalBudget > 0 ? `${budgetUtilization.toFixed(1)}%` : "—"}
          hint={totalBudget > 0 ? `₹${totalBudget.toLocaleString()} budget` : "No budget set"}
          icon={Wallet}
          iconClassName="text-blue-500"
        />
        <Kpi
          label="Outstanding Invoices"
          value={inr(finance.outstanding)}
          hint={`${brandInvoices.filter((i) => i.status === "Overdue").length} overdue`}
          icon={AlertCircle}
          iconClassName="text-yellow-500"
        />
        <Kpi
          label="Outstanding Revenue"
          value={inr(outstandingRevenue)}
          hint="Invoiced but not received"
          icon={Clock}
          iconClassName="text-yellow-500"
        />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Revenue vs Expenses" subtitle="Monthly trend (12 months)" details={<div className="space-y-2 text-sm"><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-primary" /><span>Revenue</span></div><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-destructive" /><span>Expenses</span></div><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-500" /><span>Net Profit</span></div></div>}>
          <MultiChart
            data={monthlyData.map((d) => ({ month: d.month, revenue: d.revenue, expenses: d.expenses, profit: d.revenue - d.expenses }))}
            x="month"
            money
            series={[
              { key: "revenue", label: "Revenue", type: "area" },
              { key: "expenses", label: "Expenses", type: "area", color: "var(--destructive)" },
              { key: "profit", label: "Net Profit", type: "line", color: "var(--chart-3)" },
            ]}
          />
        </Panel>

        <Panel title="Profit Margin Trend" subtitle="Monthly net profit margin %" details={<div className="space-y-2 text-sm"><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-500" /><span>Positive</span></div><div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500" /><span>Negative</span></div></div>}>
          <MultiChart
            data={monthlyData.map((d) => ({ month: d.month, margin: d.revenue > 0 ? ((d.revenue - d.expenses) / d.revenue) * 100 : 0 }))}
            x="month"
            fmt={(v) => `${v.toFixed(1)}%`}
            series={[{ key: "margin", label: "Margin %", type: "area", color: "var(--chart-3)" }]}
          />
        </Panel>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Expenses by Category" subtitle="All recorded expenses" details={<div className="space-y-1 text-xs text-muted-foreground">Total: {inr(expenses.filter((e) => e.brandId === brandId).reduce((s, e) => s + e.amount, 0))}</div>}>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {expensesByCategory.slice(0, 8).map((cat) => (
              <div key={cat.category} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-3 h-3 rounded-full bg-primary" />
                  <span className="truncate font-medium">{cat.category}</span>
                </div>
                <div className="text-right">
                  <p className="font-medium tabular-nums">{inr(cat.amount)}</p>
                  <p className="text-xs text-muted-foreground">
                    {((cat.amount / (expensesByCategory.reduce((s, c) => s + c.amount, 0))) * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            ))}
            {expensesByCategory.length > 8 && (
              <div className="text-center text-sm text-muted-foreground">
                +{expensesByCategory.length - 8} more categories
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Revenue by Category" subtitle="Recognized revenue breakdown" details={<div className="space-y-1 text-xs text-muted-foreground">Total: {inr(totalRevenue)}</div>}>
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
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Budget Overview" subtitle={totalBudget > 0 ? `₹${totalBudget.toLocaleString()} allocated` : "No active budgets"}>
          {totalBudget > 0 ? (
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span>Allocated Budget</span>
                <span className="font-medium">{inr(totalBudget)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Actual Spend</span>
                <span className="font-medium text-destructive">{inr(totalActualSpend)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Committed</span>
                <span className="font-medium text-yellow-600">{inr(totalCommitted)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold">
                <span>Remaining</span>
                <span className={remainingBudget >= 0 ? "text-green-600" : "text-destructive"}>
                  {inr(remainingBudget)}
                </span>
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Utilization</span>
                  <span>{budgetUtilization.toFixed(1)}%</span>
                </div>
                <div className="h-2 bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${Math.min(budgetUtilization, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No active budgets configured for this brand.</p>
          )}
        </Panel>

        <Panel title="Agency Expenditure" subtitle="Retainers and project fees by agency" details={<div className="space-y-1 text-xs text-muted-foreground">Total: {inr(finance.retainers)}</div>}>
          <div className="space-y-3">
            {brandAgencies.filter((a) => a.status === "Active").map((agency) => (
              <div key={agency.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-sm font-medium">
                    {agency.name.split(" ").map((s) => s[0]).join("").slice(0, 2)}
                  </div>
                  <span className="font-medium">{agency.name}</span>
                </div>
                <span className="font-medium">{inr((agency.retainer ?? 0))}/mo</span>
              </div>
            ))}
            {brandAgencies.filter((a) => a.status === "Active").length === 0 && (
              <p className="text-sm text-muted-foreground">No connected agencies.</p>
            )}
          </div>
        </Panel>
      </div>

      <Panel title="Recent Invoices" subtitle={`Total: ${brandInvoices.length} | Outstanding: ${inr(finance.outstanding)}`}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Client</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {brandInvoices.slice(0, 10).map((inv) => (
              <TableRow key={inv.id}>
                <TableCell className="font-mono text-xs">{inv.number}</TableCell>
                <TableCell>{inv.description}</TableCell>
                <TableCell className="text-right font-medium">{inr(inv.amount)}</TableCell>
                <TableCell><StatusBadge status={inv.status} /></TableCell>
                <TableCell>{inv.due}</TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" asChild>
                    <Link to="/brand/finance/invoices-payments" search={{ query: inv.id }}>
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {brandInvoices.length > 10 && (
          <div className="text-center mt-4">
            <Button variant="outline" asChild>
              <Link to="/brand/business/invoices">View all invoices</Link>
            </Button>
          </div>
        )}
      </Panel>
    </div>
  );
}

// Need to import AlertCircle and Clock