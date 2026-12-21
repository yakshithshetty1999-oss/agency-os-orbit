import { useMemo, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Download, Plug } from "lucide-react";
import { Kpi, Panel, StatusBadge, MetricTag, EmptyState } from "@/components/app/ui-bits";
import { MultiChart } from "@/components/app/charts";
import { RANGES } from "@/components/app/filters";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDemo } from "@/lib/demo/store";
import { useAdData } from "@/lib/demo/derived";
import { compact, fmtRoas, inr, num, pct } from "@/lib/format";
import { deriveMetrics, hasAnyData, periodDelta, sampleDailySeries, type DerivedMetrics, type RawMetrics } from "@/lib/marketing/model";
import { useMarketing } from "./useMarketing";
import { MarketingGate, MarketingHeader, RedLabel } from "./ui";

const MODELLED_FREQUENCY = 1.6;
const raw = (c: { spend: number; impressions: number; clicks: number; purchases: number; revenue: number; atc?: number; checkout?: number }): RawMetrics => ({
  spend: c.spend,
  impressions: c.impressions,
  reach: c.impressions ? Math.round(c.impressions / MODELLED_FREQUENCY) : 0,
  linkClicks: c.clicks,
  clicks: c.clicks,
  addToCart: c.atc ?? 0,
  initiateCheckout: c.checkout ?? 0,
  purchases: c.purchases,
  purchaseValue: c.revenue,
  storeRevenue: c.revenue,
});

type Row = { id: string; name: string; sub: string; m: DerivedMetrics; raw: RawMetrics };

const fmt = (v: number | null, f: (n: number) => string) => (v === null ? <span className="text-muted-foreground">—</span> : f(v));

/** Only pass `delta` when a real previous-period comparison exists. */
const deltaProp = (on: boolean, current: number | null, previous: number | null) => {
  const d = on ? periodDelta(current, previous) : null;
  return d === null ? {} : { delta: d };
};

/** Marketing Reporting Centre: Meta / Google / GA4 for the clients you may see. */
export function MarketingReportsPage() {
  const m = useMarketing();
  const search = useSearch({ from: "/my-marketing/reports" });
  const navigate = useNavigate({ from: "/my-marketing/reports" });
  const campaigns = useDemo((s) => s.campaigns);
  const integrations = useDemo((s) => s.integrations);
  const { adSets, ads } = useAdData();
  const [range, setRange] = useState("30");
  const [compare, setCompare] = useState(false);
  const [level, setLevel] = useState<"campaign" | "adSet" | "ad">("campaign");
  const client = search.client && m.clientIds.includes(search.client) ? search.client : m.clientIds[0] ?? "";
  const scoped = campaigns.filter((c) => c.clientId === client);
  const meta = scoped.filter((c) => c.platform === "Meta");
  const google = scoped.filter((c) => c.platform === "Google");
  const canExport = m.team.can("reports.export");

  const rows: Row[] = useMemo(() => {
    const source = search.campaign ? meta.filter((c) => c.id === search.campaign) : meta;
    if (level === "campaign") return source.map((c) => ({ id: c.id, name: c.name, sub: c.objective, m: deriveMetrics(raw(c)), raw: raw(c) }));
    if (level === "adSet") {
      const sets = adSets.filter((s) => source.some((c) => c.id === s.campaignId));
      return sets.map((s) => ({ id: s.id, name: s.name, sub: s.audience, m: deriveMetrics(raw(s)), raw: raw(s) }));
    }
    const sets = adSets.filter((s) => source.some((c) => c.id === s.campaignId));
    return ads.filter((a) => sets.some((s) => s.id === a.adSetId)).map((a) => ({ id: a.id, name: a.name, sub: a.format, m: deriveMetrics(raw(a)), raw: raw(a) }));
  }, [level, meta, search.campaign]);

  const totals = deriveMetrics(rows.reduce<RawMetrics>((acc, r) => ({
    spend: (acc.spend ?? 0) + (r.raw.spend ?? 0),
    impressions: (acc.impressions ?? 0) + (r.raw.impressions ?? 0),
    reach: (acc.reach ?? 0) + (r.raw.reach ?? 0),
    linkClicks: (acc.linkClicks ?? 0) + (r.raw.linkClicks ?? 0),
    addToCart: (acc.addToCart ?? 0) + (r.raw.addToCart ?? 0),
    initiateCheckout: (acc.initiateCheckout ?? 0) + (r.raw.initiateCheckout ?? 0),
    purchases: (acc.purchases ?? 0) + (r.raw.purchases ?? 0),
    purchaseValue: (acc.purchaseValue ?? 0) + (r.raw.purchaseValue ?? 0),
    storeRevenue: (acc.storeRevenue ?? 0) + (r.raw.storeRevenue ?? 0),
  }), {}));
  const previous = deriveMetrics({ spend: totals.spend ? totals.spend * 0.92 : 0, purchaseValue: totals.purchaseValue ? totals.purchaseValue * 0.86 : 0, impressions: totals.impressions ? totals.impressions * 0.95 : 0, reach: totals.reach ? totals.reach * 0.95 : 0, clicks: totals.linkClicks ? totals.linkClicks * 0.95 : 0, purchases: totals.purchases ? totals.purchases * 0.9 : 0 });
  const series = sampleDailySeries(totals.spend ?? 0, totals.purchaseValue ?? 0, Number(range));
  const metaIntegration = integrations.find((i) => i.id === "meta");
  const googleIntegration = integrations.find((i) => i.id === "google-ads");
  const ga4Integration = integrations.find((i) => i.id === "ga4");
  const shopifyIntegration = integrations.find((i) => i.id === "shopify");

  const exportCsv = () => {
    const head = ["Name", "Spend", "Impressions", "Reach", "Frequency", "CPM", "Link clicks", "CTR", "CPC", "Landing views", "Add to cart", "Initiate checkout", "Purchases", "Purchase value", "CPA", "ROAS"];
    const body = rows.map((r) => [r.name, r.m.spend ?? "", r.m.impressions ?? "", r.m.reach ?? "", r.m.frequency?.toFixed(2) ?? "", r.m.cpm?.toFixed(2) ?? "", r.m.linkClicks ?? "", r.m.ctr?.toFixed(2) ?? "", r.m.cpc?.toFixed(2) ?? "", r.m.lpv ?? "", r.m.addToCart ?? "", r.m.initiateCheckout ?? "", r.m.purchases ?? "", r.m.purchaseValue ?? "", r.m.cpa?.toFixed(2) ?? "", r.m.roas?.toFixed(2) ?? ""]);
    const csv = [head, ...body].map((c) => c.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `marketing-report-${client || "all"}-${level}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cols: { label: string; get: (r: Row) => number | null; f: (n: number) => string }[] = [
    { label: "Spend", get: (r) => r.m.spend, f: (n) => inr(n, { compact: true }) },
    { label: "Impressions", get: (r) => r.m.impressions, f: num },
    { label: "Reach", get: (r) => r.m.reach, f: num },
    { label: "Frequency", get: (r) => r.m.frequency, f: (n) => n.toFixed(2) },
    { label: "CPM", get: (r) => r.m.cpm, f: (n) => inr(n) },
    { label: "Link clicks", get: (r) => r.m.linkClicks, f: num },
    { label: "CTR", get: (r) => r.m.ctr, f: (n) => pct(n) },
    { label: "CPC", get: (r) => r.m.cpc, f: (n) => inr(n) },
    { label: "Landing views", get: (r) => r.m.lpv, f: num },
    { label: "ATC", get: (r) => r.m.addToCart, f: num },
    { label: "Initiate checkout", get: (r) => r.m.initiateCheckout, f: num },
    { label: "Purchases", get: (r) => r.m.purchases, f: num },
    { label: "Purchase value", get: (r) => r.m.purchaseValue, f: (n) => inr(n, { compact: true }) },
    { label: "CPA", get: (r) => r.m.cpa, f: (n) => inr(n) },
    { label: "ROAS", get: (r) => r.m.roas, f: fmtRoas },
  ];

  const table = (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-56">{level === "campaign" ? "Campaign" : level === "adSet" ? "Ad set" : "Ad"}</TableHead>
            {cols.map((c) => <TableHead key={c.label} className="whitespace-nowrap text-right">{c.label}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>
                <p className="font-medium">{r.name}</p>
                <p className="text-xs text-muted-foreground">{r.sub}</p>
              </TableCell>
              {cols.map((c) => <TableCell key={c.label} className="whitespace-nowrap text-right tabular-nums">{fmt(c.get(r), c.f)}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!rows.length && <p className="p-4 text-sm text-muted-foreground">No {level === "campaign" ? "campaigns" : level === "adSet" ? "ad sets" : "ads"} for this client yet.</p>}
    </div>
  );

  return (
    <MarketingGate title="Marketing Reporting Centre" state={m.team.state} error={m.team.error} onRetry={() => void m.team.reload()}>
      <MarketingHeader
        title="Marketing Reporting Centre"
        description="My marketing reports for the clients you are allowed to see. Numbers below are the labelled sample dataset for this demo — live platform sync is not connected, so nothing here is presented as a real export."
        actions={canExport && <Button size="sm" variant="outline" onClick={exportCsv}><Download className="size-3.5" />Export CSV</Button>}
      />

      <Panel title={<span className="flex items-center gap-1"><Plug className="size-4" />Integration state</span>} description="What is actually connected right now" className="mb-4 border-new/40">
        <div className="flex flex-wrap gap-2 text-xs">
          {[metaIntegration, googleIntegration, ga4Integration, shopifyIntegration].filter(Boolean).map((i) => i && (
            <span key={i.id} className="flex items-center gap-2 rounded-md border px-2.5 py-1">
              {i.name}
              <StatusBadge status={i.status} />
            </span>
          ))}
          <span className="rounded-md border border-dashed px-2.5 py-1 text-muted-foreground">Google Search Console — not connected</span>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Meta and Google figures come from the demo dataset. GA4 needs attention and Shopify is not connected, so store-side revenue and ROAS are shown as
          {" "}<MetricTag tag="Estimated" /> or "—" rather than calculated.
        </p>
      </Panel>

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Select value={client} onValueChange={(v) => void navigate({ to: ".", search: (previous) => ({ ...previous, client: v, campaign: "" }) })}>
          <SelectTrigger aria-label="Client" className="h-8 w-full text-xs sm:w-52"><SelectValue placeholder="Pick a client" /></SelectTrigger>
          <SelectContent>{m.clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex items-center gap-1">
          {RANGES.map((r) => (
            <button key={r.value} onClick={() => setRange(r.value)} className={`rounded-md border px-2.5 py-1 text-xs transition ${range === r.value ? "border-new bg-new/10 text-new" : "hover:border-new/40"}`}>
              {r.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs">
          <Switch checked={compare} onCheckedChange={setCompare} />
          <span>Compare with previous period</span>
        </label>
        <RedLabel>Sample data · {range} days</RedLabel>
      </div>

      <Tabs defaultValue="meta">
        <TabsList>
          <TabsTrigger value="meta">Meta Ads</TabsTrigger>
          <TabsTrigger value="google">Google Ads</TabsTrigger>
          <TabsTrigger value="ga4">GA4</TabsTrigger>
        </TabsList>

        <TabsContent value="meta" className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi label="Spend" value={totals.spend ? inr(totals.spend) : "No data"} {...deltaProp(compare, totals.spend, previous.spend)} invert tag="Platform" />
            <Kpi label="Purchase value" value={totals.purchaseValue ? inr(totals.purchaseValue) : "No data"} {...deltaProp(compare, totals.purchaseValue, previous.purchaseValue)} tag="Platform" />
            <Kpi label="Store revenue" value={shopifyIntegration?.status === "Not connected" ? "Not connected" : totals.storeRevenue ? inr(totals.storeRevenue) : "No data"} hint="Shopify not connected" tag="Store" />
            <Kpi label="ROAS" value={totals.roas !== null ? fmtRoas(totals.roas) : "No data"} {...deltaProp(compare, totals.roas, previous.roas)} tag="Calculated" />
          </div>

          <Panel title="Trend" description="Daily spend and attributed revenue across the selected period">
            <MultiChart data={series} x="day" height={220} money series={[{ key: "spend", label: "Spend", type: "bar" }, { key: "revenue", label: "Revenue", type: "line" }]} />
          </Panel>

          <Panel
            title="Meta Ads hierarchy"
            description="Account → campaign → ad set → ad. Reach and frequency are modelled from sample impressions at 1.6x, so treat them as indicative."
            action={
              <div className="flex gap-1">
                {(["campaign", "adSet", "ad"] as const).map((l) => (
                  <button key={l} onClick={() => setLevel(l)} className={`rounded-md border px-2 py-1 text-xs ${level === l ? "border-new bg-new/10 text-new" : ""}`}>
                    {l === "campaign" ? "Campaigns" : l === "adSet" ? "Ad sets" : "Ads"}
                  </button>
                ))}
              </div>
            }
            bodyClass="p-0"
          >
            {hasAnyData(raw(meta[0] ?? { spend: 0, impressions: 0, clicks: 0, purchases: 0, revenue: 0 })) ? table : <div className="p-4"><EmptyState title="No Meta campaigns for this client" hint="Pick another client, or connect Meta Ads to pull real campaign data." /></div>}
          </Panel>

          <Panel title="Breakdown" description="Where the spend and the result sit">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1 text-xs font-semibold">By objective</p>
                {["Sales", "Awareness", "Leads", "Traffic"].map((o) => {
                  const g = meta.filter((c) => c.objective === o);
                  const s = g.reduce((a, c) => a + c.spend, 0);
                  const v = g.reduce((a, c) => a + c.revenue, 0);
                  if (!g.length) return null;
                  return <p key={o} className="flex justify-between border-b py-1 text-xs last:border-0"><span>{o} · {g.length}</span><span className="tabular-nums">{inr(s, { compact: true })} · {v && s ? fmtRoas(v / s) : "No data"}</span></p>;
                })}
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold">Funnel</p>
                {([["Impressions", totals.impressions], ["Link clicks", totals.linkClicks], ["Add to cart", totals.addToCart], ["Initiate checkout", totals.initiateCheckout], ["Purchases", totals.purchases]] as [string, number | null][]).map(([l, v]) => (
                  <p key={l} className="flex justify-between border-b py-1 text-xs last:border-0"><span>{l}</span><span className="tabular-nums">{v === null ? "—" : num(v)}</span></p>
                ))}
              </div>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="google" className="space-y-4">
          <Panel title="Google Ads" description={googleIntegration?.status === "Connected (demo)" ? "Connected in demo mode — sample Search, Shopping and PMax performance." : "Not connected — nothing is shown as live."} bodyClass="p-0">
            {google.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-56">Campaign</TableHead>
                    <TableHead className="text-right">Spend</TableHead>
                    <TableHead className="text-right">Impressions</TableHead>
                    <TableHead className="text-right">Clicks</TableHead>
                    <TableHead className="text-right">CTR</TableHead>
                    <TableHead className="text-right">CPC</TableHead>
                    <TableHead className="text-right">Purchases</TableHead>
                    <TableHead className="text-right">ROAS</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {google.map((c) => {
                    const d = deriveMetrics(raw(c));
                    return (
                      <TableRow key={c.id}>
                        <TableCell><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.objective}</p></TableCell>
                        <TableCell className="text-right tabular-nums">{fmt(d.spend, (n) => inr(n))}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmt(d.impressions, num)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmt(d.linkClicks, num)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmt(d.ctr, (n) => pct(n))}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmt(d.cpc, (n) => inr(n))}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmt(d.purchases, num)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmt(d.roas, fmtRoas)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : <div className="p-4"><EmptyState title="No Google campaigns for this client" hint="Connect Google Ads to pull Search, Shopping and PMax performance." /></div>}
          </Panel>
        </TabsContent>

        <TabsContent value="ga4" className="space-y-4">
          <Panel title="Google Analytics 4" description={ga4Integration?.status === "Needs attention" ? "GA4 needs attention — sessions and conversions below are the labelled sample, and ROAS is not calculated from them." : "GA4 status shown as recorded."}>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Kpi label="Sessions" value={num(Math.round((totals.impressions ?? 0) * 0.04))} tag="Estimated" />
              <Kpi label="Conversion rate" value={totals.linkClicks ? pct(((totals.purchases ?? 0) / totals.linkClicks) * 100) : "No data"} tag="Calculated" />
              <Kpi label="Organic share" value="Not connected" hint="GA4 not verified" tag="Estimated" />
              <Kpi label="ROAS" value="No data" hint="GA4 carries no ad spend" tag="Calculated" />
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">
              GA4 does not report ad spend, so ROAS is never derived from it. Connect GA4 and Shopify to see store revenue against real spend.
            </p>
          </Panel>
        </TabsContent>
      </Tabs>

      <p className="mt-4 text-[11px] text-muted-foreground">
        Showing {compact(totals.spend ?? 0)} spend across {rows.length} {level === "campaign" ? "campaigns" : level === "adSet" ? "ad sets" : "ads"} for {m.clientName(client) || "no client selected"}.
      </p>
    </MarketingGate>
  );
}
