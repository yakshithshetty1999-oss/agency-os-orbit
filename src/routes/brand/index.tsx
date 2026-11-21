import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Lightbulb, Clock } from "lucide-react";
import { PageHeader, Kpi, Panel, StatusBadge } from "@/components/app/ui-bits";
import { MultiChart } from "@/components/app/charts";
import { useBrand } from "@/components/app/brand";
import { daily, TODAY } from "@/lib/demo/data";
import { inr, num, fmtRoas, roas, fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/")({
  head: () => seo("Brand Overview", "Brand portal: your ad spend, revenue, ROAS, approvals, reports and agency recommendations."),
  component: BrandHome,
});

function BrandHome() {
  const b = useBrand();
  const c = b.client;
  const share = c.spend / 1580000;
  const r = roas(c.revenue, c.spend);
  const series = daily.map((d) => ({ date: d.date, spend: Math.round(d.spend * share), revenue: Math.round(d.spend * share * r * (d.roas / 2.5)) }));
  return (
    <>
      <PageHeader title={`Welcome, ${b.user.split(" ")[0]}`} description={`${c.name} workspace — shared by Northwind Growth Co. You see only your brand's data.`} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Total ad spend" value={inr(c.spend, { compact: true })} tag="Platform" /><Kpi label="Revenue" value={inr(c.revenue, { compact: true })} tag="Platform" />
        <Kpi label="ROAS" value={fmtRoas(r)} tag="Calculated" /><Kpi label="Purchases" value={num(c.purchases)} tag="Platform" />
        <Kpi label="Active campaigns" value={String(b.campaigns.filter((x) => x.status !== "Paused").length)} /><Kpi label="Pending approvals" value={String(b.approvals.filter((a) => a.status === "Pending").length)} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2" title="Spend & revenue — last 30 days"><MultiChart data={series} x="date" money series={[{ key: "spend", label: "Spend", type: "bar" }, { key: "revenue", label: "Revenue", type: "line" }]} /></Panel>
        <Panel title="Agency recommendations" bodyClass="p-0">{b.findings.filter((f) => f.status !== "Resolved").slice(0, 4).map((f) => <div key={f.id} className="flex gap-2.5 border-b px-4 py-3 last:border-0"><Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" /><div><p className="text-xs font-medium">{f.action}</p><p className="text-[11px] text-muted-foreground">Why: {f.problem.toLowerCase()} {f.basis === "Hypothesis" ? "(hypothesis)" : ""}</p></div></div>)}
          {!b.findings.length && <p className="p-4 text-xs text-muted-foreground">No open recommendations right now.</p>}</Panel>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Panel title="Pending approvals" action={<Link to="/brand/creative-approvals" className="text-xs text-primary">Review</Link>} bodyClass="p-0">{b.approvals.filter((a) => a.status === "Pending").map((a) => <div key={a.id} className="flex items-center gap-2 border-b px-4 py-2.5 text-xs last:border-0"><span className="flex-1 truncate">{a.title}</span><span className="text-muted-foreground">by {fmtDate(a.deadline).slice(0, 6)}</span></div>)}{!b.approvals.some((a) => a.status === "Pending") && <p className="p-4 text-xs text-muted-foreground">Nothing waiting on you.</p>}</Panel>
        <Panel title="Recent reports" action={<Link to="/brand/reports" className="text-xs text-primary">All</Link>} bodyClass="p-0">{b.reports.map((r) => <div key={r.id} className="flex items-center gap-2 border-b px-4 py-2.5 text-xs last:border-0"><FileText className="size-3.5 text-muted-foreground" /><span className="flex-1 truncate">{r.type} — {r.period}</span><StatusBadge status={r.status} /></div>)}{!b.reports.length && <p className="p-4 text-xs text-muted-foreground">Your agency hasn't shared a report yet.</p>}</Panel>
        <Panel title="Upcoming meetings" action={<Link to="/brand/meetings" className="text-xs text-primary">All</Link>} bodyClass="p-0">{b.meetings.filter((m) => m.date >= TODAY).map((m) => <div key={m.id} className="flex items-center gap-2 border-b px-4 py-2.5 text-xs last:border-0"><Clock className="size-3.5 text-muted-foreground" /><span className="flex-1 truncate">{m.title}</span><span className="text-muted-foreground">{fmtDate(m.date).slice(0, 6)} {m.time}</span></div>)}{!b.meetings.some((m) => m.date >= TODAY) && <p className="p-4 text-xs text-muted-foreground">No meetings scheduled.</p>}</Panel>
      </div>
    </>
  );
}
