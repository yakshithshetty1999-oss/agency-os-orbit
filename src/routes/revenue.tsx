import { createFileRoute } from "@tanstack/react-router";
import { Info } from "lucide-react";
import { PageHeader, Panel, Kpi, ClientDot } from "@/components/app/ui-bits";
import { MultiChart } from "@/components/app/charts";
import { SortHead } from "@/components/app/SortHead";
import { useSort } from "@/components/app/sort";
import { Table, TableBody, TableCell, TableFooter, TableHeader, TableRow } from "@/components/ui/table";
import { useDemo } from "@/lib/demo/store";
import { useDemo as useRevenueDemo } from "@/lib/demo/store";
import { inr, contribution, contributionMargin, pct } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/revenue")({
  head: () => seo("Demo Revenue & Cost Estimates", "Sample retainer amounts, invoice balances, and estimated client contribution."),
  component: Revenue,
});

function Revenue() {
  const revenueTrend = useRevenueDemo((s) => s.revenueTrend);
  const { clients, invoices } = useDemo();
  const rows = clients.map((c) => { const direct = c.costs.employee + c.costs.software + c.costs.other; return { id: c.id, name: c.name, color: c.color, retainer: c.retainer, employee: c.costs.employee, software: c.costs.software, other: c.costs.other, contribution: contribution(c.retainer, direct), margin: contributionMargin(c.retainer, direct) }; });
  const s = useSort(rows, "margin");
  const rec = clients.filter((c) => c.status !== "Paused").reduce((a, c) => a + c.retainer, 0);
  const extra = 45000;
  const totalContribution = rows.reduce((a, r) => a + r.contribution, 0);
  const overhead = 118000;
  const outstanding = invoices.filter((i) => i.status === "Sent" || i.status === "Overdue").reduce((a, i) => a + i.amount, 0);
  const tot = rows.reduce((a, r) => ({ retainer: a.retainer + r.retainer, employee: a.employee + r.employee, software: a.software + r.software, other: a.other + r.other }), { retainer: 0, employee: 0, software: 0, other: 0 });
  const opex = tot.employee + tot.software + tot.other + overhead;
  return (
    <>
      <PageHeader title="Demo Revenue & Cost Estimates" description="Retainer values are nominal amounts, not revenue collected. Project and overhead figures are explicit demo assumptions; estimates are not verified accounting or net income." />
      <div className="grid grid-cols-1 gap-3 min-[24rem]:grid-cols-2 md:grid-cols-4">
        <Kpi label="Retainers + Assumed Project Amount (Demo)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(rec + extra)} hint={`Projection only · includes assumed ${inr(extra)} project amount, not collected cash`} />
        <Kpi label="Monthly Retainers (Demo)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(rec)} hint="Nominal retainers for non-paused clients" />
        <Kpi label="Non-paused Retainer Clients" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={String(clients.filter((c) => c.status !== "Paused").length)} />
        <Kpi label="Outstanding Payments" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(outstanding)} hint="Demo invoice-status balance · Sent + Overdue" />
        <Kpi label="Estimated Operating Expenses (Demo)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(opex)} hint={`Estimated direct costs + assumed ${inr(overhead)} monthly overhead`} />
        <Kpi label="Client Contribution (Demo)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(totalContribution)} hint="Retainers less allocated direct costs" />
        <Kpi label="Avg Contribution Margin (Demo)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={pct(contributionMargin(tot.retainer, tot.employee + tot.software + tot.other), 1)} />
        <Kpi label="Estimated Demo Surplus (Pre-tax)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(totalContribution + extra - overhead)} hint="Not net profit; excludes taxes" />
      </div>
      <Panel className="mt-4" title="Sample Monthly Revenue vs Expenses" description="Manually seeded demo values, not reconciled to invoices or expense records. The estimated profit series is revenue minus expenses, not net income; month labels have no year.">
        <MultiChart data={revenueTrend} x="month" money series={[{ key: "revenue", label: "Sample revenue", type: "bar" }, { key: "expenses", label: "Sample expenses", type: "bar", color: "var(--chart-2)" }, { key: "profit", label: "Estimated demo profit", type: "line", color: "var(--chart-3)" }]} height={260} />
      </Panel>
      <Panel className="mt-4" title="Client Contribution (Demo Estimates)" bodyClass="p-0">
        <div className="overflow-x-auto"><Table><TableHeader><TableRow>
          <SortHead k="name" label="Brand" s={s} /><SortHead k="retainer" label="Monthly retainer" s={s} /><SortHead k="employee" label="Employee cost" s={s} /><SortHead k="software" label="Software" s={s} /><SortHead k="other" label="Other direct" s={s} /><SortHead k="contribution" label="Contribution" s={s} /><SortHead k="margin" label="Contribution margin" s={s} />
        </TableRow></TableHeader><TableBody>{s.sorted.map((r) => (
          <TableRow key={r.id}><TableCell><span className="flex items-center gap-2 font-medium"><ClientDot color={r.color} name={r.name} />{r.name}</span></TableCell><TableCell className="tabular-nums">{inr(r.retainer)}</TableCell><TableCell className="tabular-nums">{inr(r.employee)}</TableCell><TableCell className="tabular-nums">{inr(r.software)}</TableCell><TableCell className="tabular-nums">{inr(r.other)}</TableCell><TableCell className="font-medium tabular-nums">{inr(r.contribution)}</TableCell>
            <TableCell><div className="flex items-center gap-2"><div className="h-1.5 w-16 rounded bg-secondary"><div className={r.margin < 30 ? "h-full rounded bg-destructive" : r.margin < 40 ? "h-full rounded bg-warning" : "h-full rounded bg-success"} style={{ width: `${Math.max(0, r.margin)}%` }} /></div><span className="font-medium tabular-nums">{pct(r.margin, 1)}</span></div></TableCell></TableRow>
        ))}</TableBody>
          <TableFooter><TableRow><TableCell>Total</TableCell><TableCell>{inr(tot.retainer)}</TableCell><TableCell>{inr(tot.employee)}</TableCell><TableCell>{inr(tot.software)}</TableCell><TableCell>{inr(tot.other)}</TableCell><TableCell>{inr(totalContribution)}</TableCell><TableCell>{pct(contributionMargin(tot.retainer, tot.employee + tot.software + tot.other), 1)}</TableCell></TableRow></TableFooter></Table></div>
      </Panel>
      <div className="mt-4 flex gap-3 rounded-lg border bg-card p-4 text-xs text-muted-foreground"><Info className="size-4 shrink-0 text-info" />
        <div className="space-y-1"><p><span className="font-medium text-foreground">Contribution estimate</span> = Monthly Retainer − Estimated Direct Client Costs (allocated employee time, client-specific software, other direct costs).</p>
          <p><span className="font-medium text-foreground">Contribution Margin</span> = (Contribution ÷ Retainer Revenue) × 100.</p>
          <p><span className="font-medium text-foreground">Surplus estimate</span> = Client Contribution + assumed {inr(extra)} project amount − fixed {inr(overhead)}/month overhead. It excludes taxes and is not actual net profit; project revenue and overhead are demo assumptions, not ledger records.</p></div></div>
    </>
  );
}
