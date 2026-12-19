import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSessionState } from "@/hooks/useSessionState";
import { useMemo, useState } from "react";
import { z } from "zod";
import { PageHeader, Kpi, Panel, MetricTag, StatusBadge } from "@/components/app/ui-bits";
import { MultiChart } from "@/components/app/charts";
import { FilterSelect, RANGES } from "@/components/app/filters";
import { SortHead } from "@/components/app/SortHead";
import { useSort } from "@/components/app/sort";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { useDemo } from "@/lib/demo/store";
import { daily } from "@/lib/demo/data";
import { useAdData } from "@/lib/demo/derived";
import { inr, num, pct, fmtRoas, metrics, compact } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/performance")({
  validateSearch: z.object({ client: z.string().optional() }),
  head: () => seo("Performance Dashboard", "Marketing analytics across clients: spend, ROAS, CPA, CTR, funnel and creative performance."),
  component: Performance,
});

type Row = { id: string; name: string; spend: number; impressions: number; clicks: number; purchases: number; revenue: number; ctr: number; cpa: number; roas: number };
const enrich = <T extends { spend: number; impressions: number; clicks: number; purchases: number; revenue: number }>(x: T) => { const m = metrics(x); return { ...x, ctr: m.ctr, cpa: m.cpa, roas: m.roas, cpc: m.cpc }; };

function PerfTable({ rows }: { rows: Row[] }) {
  const s = useSort<Row>(rows, "spend");
  return (
    <div className="overflow-x-auto"><Table><TableHeader><TableRow>
      <SortHead k="name" label="Name" s={s} /><SortHead k="spend" label="Spend" s={s} /><SortHead k="impressions" label="Impr." s={s} /><SortHead k="ctr" label="CTR" s={s} /><SortHead k="purchases" label="Purchases" s={s} /><SortHead k="cpa" label="CPA" s={s} /><SortHead k="revenue" label="Revenue" s={s} /><SortHead k="roas" label="ROAS" s={s} />
    </TableRow></TableHeader><TableBody>{s.sorted.map((r) => (
      <TableRow key={r.id}><TableCell className="max-w-72 truncate font-medium">{r.name}</TableCell><TableCell className="tabular-nums">{inr(r.spend)}</TableCell><TableCell className="tabular-nums">{compact(r.impressions)}</TableCell><TableCell className="tabular-nums">{pct(r.ctr)}</TableCell><TableCell className="tabular-nums">{num(r.purchases)}</TableCell><TableCell className="tabular-nums">{inr(r.cpa)}</TableCell><TableCell className="tabular-nums">{inr(r.revenue)}</TableCell><TableCell className={r.roas < 2 ? "font-medium tabular-nums text-destructive" : "font-medium tabular-nums"}>{fmtRoas(r.roas)}</TableCell></TableRow>
    ))}</TableBody></Table></div>
  );
}

function Performance() {
  const { campaigns, clients } = useDemo();
  const nav = useNavigate();
  const search = Route.useSearch();
  const [range, setRange] = useSessionState("range", "30");
  const client = search.client ?? "all";
  const [account, setAccount] = useSessionState("account", "all");
  const { adSets, ads } = useAdData();
  const [camp, setCamp] = useSessionState("campaign", "all");
  const [platform, setPlatform] = useSessionState("platform", "all");
  const [compare, setCompare] = useSessionState("compare", true);
  const f = +range / 30;
  const list = useMemo(() => campaigns.filter((c) => (client === "all" || c.clientId === client) && (platform === "all" || c.platform === platform) && (account === "all" || `${c.clientId}:${c.platform}` === account) && (camp === "all" || c.id === camp)), [campaigns, client, platform, account, camp]);
  const t = list.reduce((a, c) => ({ spend: a.spend + c.spend * f, impressions: a.impressions + c.impressions * f, clicks: a.clicks + c.clicks * f, atc: a.atc + c.atc * f, checkout: a.checkout + c.checkout * f, purchases: a.purchases + c.purchases * f, revenue: a.revenue + c.revenue * f }), { spend: 0, impressions: 0, clicks: 0, atc: 0, checkout: 0, purchases: 0, revenue: 0 });
  const m = metrics(t);
  const reach = t.impressions / 2.6;
  const storeRev = t.revenue * 0.91;
  const cr = t.clicks ? (t.purchases / t.clicks) * 100 : 0;
  const cac = t.purchases ? (t.spend / (t.purchases * 0.68)) : 0;
  const d = (x: number) => (compare ? x : undefined);
  const share = t.spend / (1580000 * f) || 0;
  const series = daily.slice(-Math.min(30, +range)).map((x) => ({ ...x, spend: Math.round(x.spend * share), revenue: Math.round(x.revenue * share), purchases: Math.round(x.purchases * share) }));
  const ids = new Set(list.map((c) => c.id));
  const sets = adSets.filter((a) => ids.has(a.campaignId)).map((a) => enrich(a));
  const setIds = new Set(sets.map((x) => x.id));
  const adRows = ads.filter((a) => setIds.has(a.adSetId)).map((a) => enrich(a));
  const accounts = clients.flatMap((c) => Array.from(new Set(campaigns.filter((x) => x.clientId === c.id).map((x) => x.platform))).map((p) => ({ value: `${c.id}:${p}`, label: `${c.name} — ${p}` })));
  const k = (label: string, value: string, tag: "Platform" | "Store" | "Calculated" | "Estimated", delta?: number, invert?: boolean) => { const dd = delta === undefined ? undefined : d(delta); return <Kpi key={label} label={label} value={value} tag={tag} {...(dd !== undefined ? { delta: dd, hint: "vs prev." } : {})} {...(invert ? { invert } : {})} />; };

  return (
    <>
      <PageHeader title="Performance Dashboard" description="Cross-client marketing analytics. Sample values modelled on Meta & Google Ads exports — not live platform data." />
      <div className="mb-4 flex flex-col flex-wrap gap-2 rounded-lg border bg-card p-3 sm:flex-row sm:items-center">
        <FilterSelect label="Date range" value={range} onChange={setRange} all="Last 30 days" options={RANGES} />
        <FilterSelect label="Client" value={client} onChange={(v) => { setCamp("all"); setAccount("all"); void nav({ to: "/performance", search: { client: v }, replace: true }); }} all="All clients" options={clients.map((c) => ({ value: c.id, label: c.name }))} />
        <FilterSelect label="Ad account" value={account} onChange={setAccount} all="All ad accounts" options={accounts.filter((a) => client === "all" || a.value.startsWith(client))} className="h-8 w-full text-xs sm:w-52" />
        <FilterSelect label="Campaign" value={camp} onChange={setCamp} all="All campaigns" options={campaigns.filter((c) => client === "all" || c.clientId === client).map((c) => ({ value: c.id, label: c.name }))} className="h-8 w-full text-xs sm:w-56" />
        <FilterSelect label="Platform" value={platform} onChange={setPlatform} all="All platforms" options={[{ value: "Meta", label: "Meta Ads" }, { value: "Google", label: "Google Ads" }]} />
        <div className="flex items-center gap-2 sm:ml-auto"><Switch id="cmp" checked={compare} onCheckedChange={setCompare} /><Label htmlFor="cmp" className="text-xs">Compare previous period</Label></div>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground"><span className="font-medium text-foreground">Data sources:</span><span className="flex items-center gap-1"><MetricTag tag="Platform" />reported by ad platform</span><span className="flex items-center gap-1"><MetricTag tag="Store" />reported by store (Shopify)</span><span className="flex items-center gap-1"><MetricTag tag="Calculated" />derived by Agency OS</span><span className="flex items-center gap-1"><MetricTag tag="Estimated" />modelled estimate</span></div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {k("Total Ad Spend", inr(t.spend), "Platform", 6.8)}{k("Impressions", compact(t.impressions), "Platform", 9.1)}{k("Reach", compact(reach), "Estimated", 4.2)}{k("CPM", inr(m.cpm), "Calculated", -2.1, true)}{k("CTR", pct(m.ctr), "Calculated", -8.4)}
        {k("CPC", inr(m.cpc), "Calculated", 5.6, true)}{k("Add to Cart", num(t.atc), "Platform", 3.2)}{k("Initiate Checkout", num(t.checkout), "Platform", 1.4)}{k("Purchases", num(t.purchases), "Platform", -1.8)}{k("CPA", inr(m.cpa), "Calculated", 8.7, true)}
        {k("ROAS", fmtRoas(m.roas), "Calculated", -6.2)}{k("Conversion Rate", pct(cr), "Calculated", -3.1)}{k("AOV", inr(m.aov), "Calculated", 2.4)}{k("CAC (new customers)", inr(cac), "Estimated", 7.9, true)}{k("Revenue (store)", inr(storeRev), "Store", 3.9)}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Ad spend vs revenue" description="Platform-reported, daily"><MultiChart data={series} x="date" money series={[{ key: "spend", label: "Spend", type: "bar" }, { key: "revenue", label: "Revenue", type: "line" }]} /></Panel>
        <Panel title="ROAS trend" description="Calculated: revenue ÷ spend"><MultiChart data={series} x="date" fmt={(v) => `${v.toFixed(1)}x`} series={[{ key: "roas", label: "ROAS", type: "area" }]} /></Panel>
        <Panel title="CPA trend" description="Calculated: spend ÷ purchases"><MultiChart data={series} x="date" fmt={(v) => `₹${Math.round(v)}`} series={[{ key: "cpa", label: "CPA", color: "var(--chart-5)" }]} /></Panel>
        <Panel title="CTR trend" description="Calculated: clicks ÷ impressions"><MultiChart data={series} x="date" fmt={(v) => `${v.toFixed(2)}%`} series={[{ key: "ctr", label: "CTR", color: "var(--chart-4)" }]} /></Panel>
        <Panel title="Daily purchases" description="Platform-reported"><MultiChart data={series} x="date" series={[{ key: "purchases", label: "Purchases", type: "bar", color: "var(--chart-2)" }]} /></Panel>
        <Panel title="Campaign performance" description="Spend vs revenue by campaign"><MultiChart data={list.map((c) => ({ name: c.name.split("|").slice(1, 2).join("").trim() || c.name, spend: c.spend * f, revenue: c.revenue * f }))} x="name" money series={[{ key: "spend", label: "Spend", type: "bar" }, { key: "revenue", label: "Revenue", type: "bar", color: "var(--chart-2)" }]} /></Panel>
      </div>
      <Panel className="mt-4" title="Breakdown" bodyClass="p-0">
        <Tabs defaultValue="c" className="p-3"><TabsList><TabsTrigger value="c">Campaigns</TabsTrigger><TabsTrigger value="s">Ad sets</TabsTrigger><TabsTrigger value="a">Ad creatives</TabsTrigger></TabsList>
          <TabsContent value="c"><PerfTable rows={list.map((c) => enrich({ ...c, spend: c.spend * f, impressions: c.impressions * f, clicks: c.clicks * f, purchases: Math.round(c.purchases * f), revenue: c.revenue * f }))} /></TabsContent>
          <TabsContent value="s"><PerfTable rows={sets} /></TabsContent>
          <TabsContent value="a"><PerfTable rows={adRows} /></TabsContent>
        </Tabs>
      </Panel>
      <div className="mt-4 text-[11px] text-muted-foreground">Store revenue is shown ~9% below platform revenue to illustrate attribution gaps. <StatusBadge status="Not connected" className="ml-1" /> Shopify — connect in Integrations for real store data.</div>
    </>
  );
}
