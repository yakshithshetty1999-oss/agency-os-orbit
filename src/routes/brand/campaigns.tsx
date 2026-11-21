import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel, StatusBadge, Kpi } from "@/components/app/ui-bits";
import { MultiChart } from "@/components/app/charts";
import { useBrand } from "@/components/app/brand";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { inr, num, pct, fmtRoas, metrics } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/campaigns")({
  head: () => seo("Campaign Performance", "Your brand's campaign results: spend, purchases, CPA and ROAS."),
  component: BrandCampaigns,
});

function BrandCampaigns() {
  const b = useBrand();
  const m = metrics(b.client);
  return (
    <>
      <PageHeader title="Campaign Performance" description="Your campaigns this month (sample values, platform-reported unless marked)." />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4"><Kpi label="CTR" value={pct(m.ctr)} tag="Calculated" /><Kpi label="CPC" value={inr(m.cpc)} tag="Calculated" /><Kpi label="CPA" value={inr(m.cpa)} tag="Calculated" /><Kpi label="AOV" value={inr(m.aov)} tag="Calculated" /></div>
      <Panel title="Spend vs revenue by campaign" className="mb-4"><MultiChart data={b.campaigns.map((c) => ({ name: c.name.split("|")[1]?.trim() ?? c.name, spend: c.spend, revenue: c.revenue }))} x="name" money series={[{ key: "spend", label: "Spend", type: "bar" }, { key: "revenue", label: "Revenue", type: "bar", color: "var(--chart-2)" }]} /></Panel>
      <div className="overflow-x-auto rounded-lg border bg-card"><Table><TableHeader><TableRow>{["Campaign", "Platform", "Status", "Spend", "Purchases", "CPA", "Revenue", "ROAS"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
        <TableBody>{b.campaigns.map((c) => { const x = metrics(c); return <TableRow key={c.id}><TableCell className="font-medium">{c.name}</TableCell><TableCell>{c.platform}</TableCell><TableCell><StatusBadge status={c.status} /></TableCell><TableCell className="tabular-nums">{inr(c.spend)}</TableCell><TableCell className="tabular-nums">{num(c.purchases)}</TableCell><TableCell className="tabular-nums">{inr(x.cpa)}</TableCell><TableCell className="tabular-nums">{inr(c.revenue)}</TableCell><TableCell className="font-medium tabular-nums">{fmtRoas(x.roas)}</TableCell></TableRow>; })}</TableBody></Table></div>
    </>
  );
}
