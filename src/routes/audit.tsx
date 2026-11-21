import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { FileDown, ShieldAlert } from "lucide-react";
import { PageHeader, Panel, Kpi } from "@/components/app/ui-bits";
import { FindingCard, score, sevW } from "@/components/app/audit";
import { FilterSelect } from "@/components/app/filters";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDemo, uid } from "@/lib/demo/store";
import { AUDIT_CATEGORIES, TODAY } from "@/lib/demo/data";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/audit")({
  head: () => seo("Marketing Audit", "Diagnose ads, website, funnel, creative and retention issues with evidence-backed recommendations."),
  component: Audit,
});

function Audit() {
  const s = useDemo();
  const nav = useNavigate();
  const [client, setClient] = useState("all");
  const fs = s.findings.filter((f) => client === "all" || f.clientId === client);
  const open = fs.filter((f) => f.status !== "Resolved");
  const gen = () => {
    const cid = client === "all" ? "gut-odos" : client;
    s.update("reports", (l) => [{ id: uid("r"), clientId: cid, type: "Marketing audit", period: "Nov 2026", created: TODAY, status: "Ready", comments: [] }, ...l]);
    toast.success("Audit report generated", { action: { label: "View", onClick: () => nav({ to: "/reports" }) } });
  };
  return (
    <>
      <PageHeader title="Marketing Audit" description="Every finding links to its evidence — or is clearly labelled a hypothesis to test." actions={<><FilterSelect label="Client" value={client} onChange={setClient} all="All clients" options={s.clients.map((c) => ({ value: c.id, label: c.name }))} className="h-8 w-44 text-xs" /><Button size="sm" onClick={gen}><FileDown className="size-3.5" />Generate audit report</Button></>} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Overall audit score" value={`${score(fs)}/100`} hint="weighted by severity" />
        <Kpi label="Critical issues" value={String(open.filter((f) => f.severity === "Critical").length)} />
        <Kpi label="Improvement opportunities" value={String(open.length)} />
        <Kpi label="Resolved" value={String(fs.length - open.length)} />
      </div>
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {AUDIT_CATEGORIES.map((c) => { const cf = fs.filter((f) => f.category === c); const sc = score(cf); return (
          <div key={c} className="rounded-lg border bg-card p-3"><p className="truncate text-xs text-muted-foreground">{c}</p><p className={sc < 70 ? "text-lg font-semibold text-destructive" : sc < 85 ? "text-lg font-semibold text-warning" : "text-lg font-semibold text-success"}>{sc}</p><p className="text-[11px] text-muted-foreground">{cf.length} findings</p></div>
        ); })}
      </div>
      <Tabs defaultValue="all">
        <div className="overflow-x-auto"><TabsList><TabsTrigger value="all">All</TabsTrigger>{AUDIT_CATEGORIES.map((c) => <TabsTrigger key={c} value={c}>{c}</TabsTrigger>)}<TabsTrigger value="history">Audit history</TabsTrigger></TabsList></div>
        {(["all", ...AUDIT_CATEGORIES] as string[]).map((c) => (
          <TabsContent key={c} value={c} className="mt-3 space-y-3">
            {fs.filter((f) => c === "all" || f.category === c).sort((a, b) => sevW[b.severity] - sevW[a.severity]).map((f) => <FindingCard key={f.id} f={f} editable />)}
            {!fs.some((f) => c === "all" || f.category === c) && <Panel><p className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldAlert className="size-4" />No findings in this category for the selected client. Run a new audit to check again.</p></Panel>}
          </TabsContent>
        ))}
        <TabsContent value="history" className="mt-3"><Panel bodyClass="p-0">{[["16 Nov 2026", "The Gut Odos", 58], ["02 Nov 2026", "Evolving Apes", 66], ["20 Oct 2026", "ROZ Health", 84], ["05 Oct 2026", "Aora Spectrum", 88], ["01 Nov 2026", "Kaveri Naturals", 61]].map(([d, c, sc]) => <div key={`${d}${c}`} className="flex items-center gap-3 border-b px-4 py-3 text-sm last:border-0"><span className="w-28 text-muted-foreground">{d}</span><span className="flex-1 font-medium">{c} — full audit</span><span className="font-semibold tabular-nums">{sc}/100</span></div>)}</Panel></TabsContent>
      </Tabs>
    </>
  );
}
