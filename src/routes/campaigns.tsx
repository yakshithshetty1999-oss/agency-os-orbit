import { createFileRoute } from "@tanstack/react-router";
import { useSessionState } from "@/hooks/useSessionState";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Search, Play, Pause, X } from "lucide-react";
import { PageHeader, Panel, StatusBadge } from "@/components/app/ui-bits";
import { FilterSelect } from "@/components/app/filters";
import { SortHead } from "@/components/app/SortHead";
import { useSort } from "@/components/app/sort";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDemo } from "@/lib/demo/store";
import type { Ad } from "@/lib/demo/data";
import { useAdData } from "@/lib/demo/derived";
import { inr, num, compact, fmtRoas, metrics, pct } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/campaigns")({
  head: () => seo("Campaigns", "Campaign, ad set and ad-level management with comparison and creative previews."),
  component: Campaigns,
});

function Campaigns() {
  const { campaigns, clients, update } = useDemo();
  const [q, setQ] = useSessionState("q", "");
  const { adSets, ads } = useAdData();
  const [client, setClient] = useSessionState("client", "all");
  const [status, setStatus] = useSessionState("status", "all");
  const [cmp, setCmp] = useSessionState<string[]>("compare", []);
  const [preview, setPreview] = useState<Ad | null>(ads[0] ?? null);
  const rows = useMemo(() => campaigns.filter((c) => (client === "all" || c.clientId === client) && (status === "all" || c.status === status) && c.name.toLowerCase().includes(q.toLowerCase())).map((c) => { const m = metrics(c); return { ...c, cpa: m.cpa, roas: m.roas }; }), [campaigns, client, status, q]);
  const s = useSort(rows, "spend");
  const ids = new Set(rows.map((r) => r.id));
  const setRows = adSets.filter((a) => ids.has(a.campaignId) && a.name.toLowerCase().includes(q.toLowerCase())).map((a) => ({ ...a, ...metrics(a) }));
  const ss = useSort(setRows, "spend");
  const sids = new Set(adSets.filter((a) => ids.has(a.campaignId)).map((a) => a.id));
  const adRows = ads.filter((a) => sids.has(a.adSetId) && a.name.toLowerCase().includes(q.toLowerCase())).map((a) => ({ ...a, ...metrics(a) }));
  const as = useSort(adRows, "roas");
  const cn = (id: string) => clients.find((c) => c.id === id)?.name ?? "";
  const toggle = (id: string, st: string) => { const next = st === "Paused" ? "Active" : "Paused"; update("campaigns", (l) => l.map((c) => (c.id === id ? { ...c, status: next as "Active" | "Paused" } : c))); toast.success(`Campaign ${next === "Paused" ? "paused" : "resumed"} (demo — nothing changed in Meta)`); };
  const compared = campaigns.filter((c) => cmp.includes(c.id));

  return (
    <>
      <PageHeader title="Campaigns" description="Drill from campaigns to ad sets to ads. Tick up to 3 campaigns to compare them side-by-side." />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" /><Input className="pl-8" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <FilterSelect label="Client" value={client} onChange={setClient} all="All clients" options={clients.map((c) => ({ value: c.id, label: c.name }))} className="h-9 sm:w-44" />
        <FilterSelect label="Status" value={status} onChange={setStatus} all="All statuses" options={["Active", "Learning", "Paused"].map((x) => ({ value: x, label: x }))} className="h-9 sm:w-40" />
      </div>
      {compared.length > 0 && (
        <Panel className="mb-4" title={`Comparing ${compared.length} campaign${compared.length > 1 ? "s" : ""}`} action={<Button size="sm" variant="ghost" onClick={() => setCmp([])}><X className="size-3.5" />Clear</Button>} bodyClass="overflow-x-auto">
          <p className="mb-2 text-xs text-muted-foreground">Scroll horizontally to compare all campaign metrics.</p>
          <table className="w-full min-w-[30rem] text-sm"><thead><tr><td className="pb-2 text-xs text-muted-foreground">Metric</td>{compared.map((c) => <th key={c.id} className="pb-2 text-left text-xs font-medium">{c.name}</th>)}</tr></thead>
            <tbody>{([["Spend", (c) => inr(c.spend)], ["Impressions", (c) => compact(c.impressions)], ["CTR", (c) => pct(metrics(c).ctr)], ["Purchases", (c) => num(c.purchases)], ["CPA", (c) => inr(metrics(c).cpa)], ["ROAS", (c) => fmtRoas(metrics(c).roas)]] as [string, (c: (typeof compared)[number]) => string][]).map(([l, fn]) => (
              <tr key={l} className="border-t"><td className="py-1.5 text-xs text-muted-foreground">{l}</td>{compared.map((c) => <td key={c.id} className="py-1.5 tabular-nums">{fn(c)}</td>)}</tr>
            ))}</tbody></table>
        </Panel>
      )}
      <Tabs defaultValue="c">
        <TabsList><TabsTrigger value="c">Campaigns ({rows.length})</TabsTrigger><TabsTrigger value="s">Ad sets ({setRows.length})</TabsTrigger><TabsTrigger value="a">Ads ({adRows.length})</TabsTrigger></TabsList>
        <TabsContent value="c" className="mt-3"><div className="overflow-x-auto rounded-lg border bg-card"><Table><TableHeader><TableRow>
          <TableHead className="w-8" /><SortHead k="name" label="Campaign" s={s} /><SortHead k="objective" label="Objective" s={s} /><SortHead k="status" label="Status" s={s} /><SortHead k="budget" label="Budget" s={s} /><SortHead k="spend" label="Spent" s={s} /><SortHead k="impressions" label="Impr." s={s} /><SortHead k="clicks" label="Clicks" s={s} /><SortHead k="purchases" label="Purch." s={s} /><SortHead k="cpa" label="CPA" s={s} /><SortHead k="roas" label="ROAS" s={s} /><TableHead />
        </TableRow></TableHeader><TableBody>{s.sorted.map((c) => (
          <TableRow key={c.id}>
            <TableCell><Checkbox aria-label="Compare" checked={cmp.includes(c.id)} onCheckedChange={(v) => setCmp(v ? (cmp.length >= 3 ? cmp : [...cmp, c.id]) : cmp.filter((x) => x !== c.id))} /></TableCell>
            <TableCell><p className="max-w-64 truncate font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{cn(c.clientId)} · {c.platform}</p></TableCell>
            <TableCell>{c.objective}</TableCell><TableCell><StatusBadge status={c.status} /></TableCell>
            <TableCell className="tabular-nums">{inr(c.budget)}<div className="mt-1 h-1 w-16 rounded bg-secondary"><div className="h-full rounded bg-primary" style={{ width: `${Math.min(100, (c.spend / c.budget) * 100)}%` }} /></div></TableCell>
            <TableCell className="tabular-nums">{inr(c.spend)}</TableCell><TableCell className="tabular-nums">{compact(c.impressions)}</TableCell><TableCell className="tabular-nums">{num(c.clicks)}</TableCell><TableCell className="tabular-nums">{num(c.purchases)}</TableCell><TableCell className="tabular-nums">{inr(c.cpa)}</TableCell><TableCell className="font-medium tabular-nums">{fmtRoas(c.roas)}</TableCell>
            <TableCell><Button size="icon" variant="ghost" className="size-8" aria-label={c.status === "Paused" ? "Resume" : "Pause"} onClick={() => toggle(c.id, c.status)}>{c.status === "Paused" ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}</Button></TableCell>
          </TableRow>
        ))}</TableBody></Table></div></TabsContent>
        <TabsContent value="s" className="mt-3"><div className="overflow-x-auto rounded-lg border bg-card"><Table><TableHeader><TableRow>
          <SortHead k="name" label="Ad set" s={ss} /><SortHead k="audience" label="Audience" s={ss} /><SortHead k="spend" label="Spend" s={ss} /><SortHead k="ctr" label="CTR" s={ss} /><SortHead k="purchases" label="Purch." s={ss} /><SortHead k="cpa" label="CPA" s={ss} /><SortHead k="roas" label="ROAS" s={ss} />
        </TableRow></TableHeader><TableBody>{ss.sorted.map((a) => <TableRow key={a.id}><TableCell><p className="font-medium">{a.name}</p><p className="max-w-56 truncate text-xs text-muted-foreground">{campaigns.find((c) => c.id === a.campaignId)?.name}</p></TableCell><TableCell className="text-muted-foreground">{a.audience}</TableCell><TableCell className="tabular-nums">{inr(a.spend)}</TableCell><TableCell className="tabular-nums">{pct(a.ctr)}</TableCell><TableCell className="tabular-nums">{num(a.purchases)}</TableCell><TableCell className="tabular-nums">{inr(a.cpa)}</TableCell><TableCell className="font-medium tabular-nums">{fmtRoas(a.roas)}</TableCell></TableRow>)}</TableBody></Table></div></TabsContent>
        <TabsContent value="a" className="mt-3"><div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <div className="overflow-x-auto rounded-lg border bg-card"><Table><TableHeader><TableRow>
            <SortHead k="name" label="Ad" s={as} /><SortHead k="format" label="Format" s={as} /><SortHead k="spend" label="Spend" s={as} /><SortHead k="ctr" label="CTR" s={as} /><SortHead k="cpa" label="CPA" s={as} /><SortHead k="roas" label="ROAS" s={as} />
          </TableRow></TableHeader><TableBody>{as.sorted.slice(0, 40).map((a) => <TableRow key={a.id} className={preview?.id === a.id ? "cursor-pointer bg-accent/50" : "cursor-pointer"} onClick={() => setPreview(a)}><TableCell className="max-w-56 truncate font-medium">{a.name}</TableCell><TableCell>{a.format}</TableCell><TableCell className="tabular-nums">{inr(a.spend)}</TableCell><TableCell className="tabular-nums">{pct(a.ctr)}</TableCell><TableCell className="tabular-nums">{inr(a.cpa)}</TableCell><TableCell className="font-medium tabular-nums">{fmtRoas(a.roas)}</TableCell></TableRow>)}</TableBody></Table></div>
          {preview && <Panel title="Creative preview" description="Placeholder artwork — sample creative">
            <div className="mx-auto aspect-[9/16] max-h-96 rounded-lg border p-4" style={{ background: `linear-gradient(160deg, oklch(0.85 0.06 ${preview.hue}), oklch(0.45 0.09 ${preview.hue}))` }}>
              <div className="flex h-full flex-col justify-between"><span className="self-start rounded bg-background/80 px-1.5 py-0.5 text-[10px] font-medium">{preview.format}</span><p className="rounded bg-background/85 p-2 text-sm font-semibold leading-snug">{preview.hook}</p></div>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">{[["Spend", inr(preview.spend)], ["ROAS", fmtRoas(metrics(preview).roas)], ["CTR", pct(metrics(preview).ctr)], ["CPA", inr(metrics(preview).cpa)]].map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
          </Panel>}
        </div></TabsContent>
      </Tabs>
    </>
  );
}
