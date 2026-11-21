import { createFileRoute } from "@tanstack/react-router";
import { Info } from "lucide-react";
import { PageHeader, Panel, Kpi, ClientDot } from "@/components/app/ui-bits";
import { MultiChart } from "@/components/app/charts";
import { SortHead } from "@/components/app/SortHead";
import { useSort } from "@/components/app/sort";
import { Table, TableBody, TableCell, TableFooter, TableHeader, TableRow } from "@/components/ui/table";
import { useDemo } from "@/lib/demo/store";
import { revenueTrend } from "@/lib/demo/data";
import { inr, contribution, contributionMargin, pct } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/revenue")({
  head: () => seo("Revenue & Profitability", "Agency revenue, retainers, outstanding payments and client contribution margins."),
  component: Revenue,
});

function Revenue() {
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
      <PageHeader title="Revenue & Profitability" description="Which clients make you money — retainers, direct costs and contribution margin." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Total monthly revenue" value={inr(rec + extra)} hint="retainers + projects" />
        <Kpi label="Recurring revenue (MRR)" value={inr(rec)} delta={4.1} hint="vs Oct" />
        <Kpi label="Active retainers" value={String(clients.filter((c) => c.status !== "Paused").length)} />
        <Kpi label="Outstanding payments" value={inr(outstanding)} />
        <Kpi label="Total operating expenses" value={inr(opex)} hint="direct + overhead" />
        <Kpi label="Total client contribution" value={inr(totalContribution)} tag="Calculated" />
        <Kpi label="Avg contribution margin" value={pct(contributionMargin(tot.retainer, tot.employee + tot.software + tot.other), 1)} tag="Calculated" />
        <Kpi label="Net profit (est.)" value={inr(totalContribution + extra - overhead)} tag="Estimated" hint="after overhead" />
      </div>
      <Panel className="mt-4" title="Monthly profitability trend" description="Revenue, operating expenses and resulting profit (₹)">
        <MultiChart data={revenueTrend} x="month" money series={[{ key: "revenue", label: "Revenue", type: "bar" }, { key: "expenses", label: "Expenses", type: "bar", color: "var(--chart-2)" }, { key: "profit", label: "Profit", type: "line", color: "var(--chart-3)" }]} height={260} />
      </Panel>
      <Panel className="mt-4" title="Client profitability" bodyClass="p-0">
        <div className="overflow-x-auto"><Table><TableHeader><TableRow>
          <SortHead k="name" label="Brand" s={s} /><SortHead k="retainer" label="Monthly retainer" s={s} /><SortHead k="employee" label="Employee cost" s={s} /><SortHead k="software" label="Software" s={s} /><SortHead k="other" label="Other direct" s={s} /><SortHead k="contribution" label="Contribution" s={s} /><SortHead k="margin" label="Contribution margin" s={s} />
        </TableRow></TableHeader><TableBody>{s.sorted.map((r) => (
          <TableRow key={r.id}><TableCell><span className="flex items-center gap-2 font-medium"><ClientDot color={r.color} name={r.name} />{r.name}</span></TableCell><TableCell className="tabular-nums">{inr(r.retainer)}</TableCell><TableCell className="tabular-nums">{inr(r.employee)}</TableCell><TableCell className="tabular-nums">{inr(r.software)}</TableCell><TableCell className="tabular-nums">{inr(r.other)}</TableCell><TableCell className="font-medium tabular-nums">{inr(r.contribution)}</TableCell>
            <TableCell><div className="flex items-center gap-2"><div className="h-1.5 w-16 rounded bg-secondary"><div className={r.margin < 30 ? "h-full rounded bg-destructive" : r.margin < 40 ? "h-full rounded bg-warning" : "h-full rounded bg-success"} style={{ width: `${Math.max(0, r.margin)}%` }} /></div><span className="font-medium tabular-nums">{pct(r.margin, 1)}</span></div></TableCell></TableRow>
        ))}</TableBody>
          <TableFooter><TableRow><TableCell>Total</TableCell><TableCell>{inr(tot.retainer)}</TableCell><TableCell>{inr(tot.employee)}</TableCell><TableCell>{inr(tot.software)}</TableCell><TableCell>{inr(tot.other)}</TableCell><TableCell>{inr(totalContribution)}</TableCell><TableCell>{pct(contributionMargin(tot.retainer, tot.employee + tot.software + tot.other), 1)}</TableCell></TableRow></TableFooter></Table></div>
      </Panel>
      <div className="mt-4 flex gap-3 rounded-lg border bg-card p-4 text-xs text-muted-foreground"><Info className="size-4 shrink-0 text-info" />
        <div className="space-y-1"><p><span className="font-medium text-foreground">Contribution</span> = Retainer Revenue − Direct Client Costs (allocated employee time, client-specific software, other direct costs).</p>
          <p><span className="font-medium text-foreground">Contribution Margin</span> = (Contribution ÷ Retainer Revenue) × 100.</p>
          <p><span className="font-medium text-foreground">This is not net profit.</span> Net profit also subtracts shared overhead (rent, owner salary, tools, admin — {inr(overhead)}/month in this demo) and taxes.</p></div></div>
    </>
  );
}
