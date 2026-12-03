import { Link, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Pencil, Mail, Phone, FileText, Lock, Download } from "lucide-react";
import { Panel, Kpi, StatusBadge, ClientDot, EmptyState, MetricTag } from "@/components/app/ui-bits";
import { ClientDialog } from "@/components/app/forms";
import { MultiChart } from "@/components/app/charts";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useDemo } from "@/lib/demo/store";
import { daily, TODAY } from "@/lib/demo/data";
import { inr, num, fmtRoas, roas, fmtDate, metrics, pct } from "@/lib/format";
import { ClientImportedDocs } from "@/components/imports/ImportPages";

const TABS = ["Overview", "Performance", "Relationship", "Delivery", "Documents", "Payments", "Notes"];

export function ClientProfilePage() {
  const { clientId } = useParams({ from: "/clients/$clientId" });
  const s = useDemo();
  const c = s.clients.find((x) => x.id === clientId);
  const [edit, setEdit] = useState(false);
  const [note, setNote] = useState("");
  const m = c ? metrics(c) : undefined;
  const camps = c ? s.campaigns.filter((x) => x.clientId === c.id) : [];
  const tasks = c ? s.tasks.filter((t) => t.clientId === c.id) : [];
  const invs = c ? s.invoices.filter((i) => i.clientId === c.id) : [];
  const reps = c ? s.reports.filter((r) => r.clientId === c.id) : [];
  const msgs = c ? s.messages.filter((x) => x.clientId === c.id) : [];
  const docs = c ? s.documents.filter((d) => d.clientId === c.id) : [];
  const share = c ? c.spend / 1580000 || 0.1 : 0;
  const series = c ? daily.map((d) => ({ ...d, spend: Math.round(d.spend * share), revenue: Math.round(d.revenue * share * (roas(c.revenue, c.spend) / 2.5 || 1)) })) : [];

  if (!c || !m) {
    return (
      <EmptyState
        title="Client not found"
        hint="This client may have been removed. Go back to the directory."
        action={<Button asChild size="sm"><Link to="/clients">All clients</Link></Button>}
      />
    );
  }

  return (
    <>
      <Link to="/clients" className="mb-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3" />All clients</Link>
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3"><ClientDot color={c.color} name={c.name} />
          <div><div className="flex items-center gap-2"><h1 className="text-xl font-semibold">{c.name}</h1><StatusBadge status={c.status} /></div><p className="text-sm text-muted-foreground">{c.industry} · {c.city} · Managed by {c.manager}</p></div></div>
        <Button size="sm" variant="outline" onClick={() => setEdit(true)}><Pencil className="size-3.5" />Edit client</Button>
      </div>
      <Tabs defaultValue="Overview">
        <div className="overflow-x-auto"><TabsList className="h-auto">{TABS.map((t) => <TabsTrigger key={t} value={t} className="text-xs">{t}</TabsTrigger>)}</TabsList></div>

        <TabsContent value="Overview" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi label="Ad spend (MTD)" value={inr(c.spend)} tag="Platform" /><Kpi label="Revenue (MTD)" value={inr(c.revenue)} tag="Platform" />
            <Kpi label="ROAS" value={fmtRoas(m.roas)} tag="Calculated" /><Kpi label="Monthly retainer" value={inr(c.retainer)} />
          </div>
          <Panel title="Spend vs revenue — last 30 days"><MultiChart data={series} x="date" money series={[{ key: "spend", label: "Spend", type: "bar" }, { key: "revenue", label: "Revenue", type: "line" }]} /></Panel>
          <Panel title="Brand information"><dl className="grid gap-4 text-sm sm:grid-cols-3">
            {[["Website", c.website], ["Industry", c.industry], ["Headquarters", c.city], ["Contract", `${fmtDate(c.contractStart)} → ${fmtDate(c.contractEnd)}`], ["Ad budget", `${inr(c.adBudget)} / month`], ["Account manager", c.manager]].map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="mt-0.5 font-medium">{v || "—"}</dd></div>)}
          </dl></Panel>
        </TabsContent>

        <TabsContent value="Performance" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            <Kpi label="Impressions" value={num(c.impressions)} tag="Platform" /><Kpi label="Clicks" value={num(c.clicks)} tag="Platform" /><Kpi label="CTR" value={pct(m.ctr)} tag="Calculated" />
            <Kpi label="CPC" value={inr(m.cpc)} tag="Calculated" /><Kpi label="Purchases" value={num(c.purchases)} tag="Platform" /><Kpi label="CPA" value={inr(m.cpa)} tag="Calculated" />
          </div>
          <Panel title="Campaigns" bodyClass="p-0 overflow-x-auto"><table className="w-full text-sm"><thead className="text-xs text-muted-foreground"><tr className="border-b">{["Campaign", "Status", "Spend", "Revenue", "ROAS"].map((h) => <th key={h} className="px-4 py-2 text-left font-medium">{h}</th>)}</tr></thead>
            <tbody>{camps.map((x) => <tr key={x.id} className="border-b last:border-0"><td className="px-4 py-2">{x.name}</td><td className="px-4"><StatusBadge status={x.status} /></td><td className="px-4 tabular-nums">{inr(x.spend)}</td><td className="px-4 tabular-nums">{inr(x.revenue)}</td><td className="px-4 tabular-nums">{fmtRoas(roas(x.revenue, x.spend))}</td></tr>)}</tbody></table>
            {!camps.length && <div className="p-4"><EmptyState title="No campaigns" hint="Connect an ad account in Integrations to see campaigns here." /></div>}</Panel>
          <Panel title="Connected ad accounts" description="Derived sample accounts — no live API connection." className="md:hidden">
            <div className="space-y-2">
              {[{ p: "Meta Ads", id: `act_${(c.name.length * 7919).toString().padStart(9, "4")}` }, ...(c.services.includes("Google Ads") ? [{ p: "Google Ads", id: `${c.name.length}42-118-90${c.name.length}` }] : [])].map((a) => (
                <div key={a.p} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2"><div><p className="text-sm font-medium">{a.p}</p><p className="font-mono text-xs text-muted-foreground">{a.id}</p></div><StatusBadge status="Connected (demo)" /></div>
              ))}
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="Relationship" className="mt-4 space-y-4">
          <div>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Contacts</h3>
            <div className="grid gap-3 md:grid-cols-2">
              {c.contacts.length ? c.contacts.map((p, i) => (
                <Panel key={`${p.email}-${i}`}><p className="font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{p.role}</p>
                  <div className="mt-3 space-y-1 text-sm">{p.email ? <a href={`mailto:${p.email}`} className="flex items-center gap-2 text-primary"><Mail className="size-3.5" />{p.email}</a> : null}{p.phone && <p className="flex items-center gap-2"><Phone className="size-3.5" />{p.phone}</p>}</div></Panel>
              )) : <EmptyState title="No contacts yet" hint="Edit the client to add contacts." />}
            </div>
          </div>
          <Panel title="Communication history" description="Demo log — email & WhatsApp integrations are not connected." bodyClass="p-0">
            {msgs.length ? msgs.map((x) => <div key={x.id} className="border-b px-4 py-3 last:border-0"><div className="flex items-center gap-2 text-xs"><Badge variant="outline">{x.channel}</Badge><span className="font-medium">{x.from}</span><span className="text-muted-foreground">{fmtDate(x.at)}</span><StatusBadge status={x.status} className="ml-auto" /></div><p className="mt-1.5 text-sm">{x.text}</p></div>) : <div className="p-4"><EmptyState title="No conversations" hint="Log a conversation from the Communication Hub." /></div>}
          </Panel>
        </TabsContent>

        <TabsContent value="Delivery" className="mt-4 space-y-4">
          <Panel title="Marketing services"><div className="flex flex-wrap gap-2">{c.services.map((x) => <Badge key={x} variant="secondary" className="px-3 py-1">{x}</Badge>)}</div><p className="mt-3 text-xs text-muted-foreground">Scope billed under the {inr(c.retainer)} monthly retainer.</p></Panel>
          <Panel title="Ad accounts" description="Sample accounts — no live API connection." className="hidden md:block">
            <div className="grid gap-3 md:grid-cols-2">
              {[{ p: "Meta Ads", id: `act_${(c.name.length * 7919).toString().padStart(9, "4")}` }, ...(c.services.includes("Google Ads") ? [{ p: "Google Ads", id: `${c.name.length}42-118-90${c.name.length}` }] : [])].map((a) => (
                <Panel key={a.p} className="bg-background"><div className="flex items-center justify-between"><div><p className="font-medium">{a.p}</p><p className="font-mono text-xs text-muted-foreground">{a.id}</p></div><StatusBadge status="Connected (demo)" /></div><p className="mt-2 text-xs text-muted-foreground">Derived identifier for demo purposes.</p></Panel>
              ))}
            </div>
          </Panel>
          <Panel title="Tasks & projects" bodyClass="p-0">
            {tasks.length ? tasks.map((t) => <div key={t.id} className="flex items-center gap-3 border-b px-4 py-2.5 text-sm last:border-0"><span className="flex-1">{t.title}<span className="ml-2 text-xs text-muted-foreground">{t.project}</span></span><span className="text-xs text-muted-foreground">{t.assignee}</span><StatusBadge status={t.status} /></div>) : <div className="p-4"><EmptyState title="No tasks" hint="Create a task from Projects & Tasks." /></div>}
          </Panel>
          <Panel title="Reports" bodyClass="p-0">
            {reps.length ? reps.map((r) => <div key={r.id} className="flex items-center gap-3 border-b px-4 py-2.5 text-sm last:border-0"><FileText className="size-4 text-muted-foreground" /><span className="flex-1">{r.type} — {r.period}</span><StatusBadge status={r.status} /></div>) : <div className="p-4"><EmptyState title="No reports yet" hint="Generate one from the Reports page." action={<Button size="sm" variant="outline" asChild><Link to="/reports">Go to Reports</Link></Button>} /></div>}
          </Panel>
        </TabsContent>

        <TabsContent value="Documents" className="mt-4"><Panel title="Documents & contracts" bodyClass="p-0">
          {docs.map((d) => <div key={d.id} className="flex items-center gap-3 border-b px-4 py-2.5 text-sm last:border-0"><FileText className="size-4 text-muted-foreground" /><span className="flex-1">{d.name}<span className="ml-2 text-xs text-muted-foreground">{d.kind} · {d.size}</span></span>{d.shared ? <Badge variant="secondary">Shared with brand</Badge> : <Badge variant="outline"><Lock className="size-3" />Internal</Badge>}<Button variant="ghost" size="icon" className="size-8" aria-label="Download" onClick={() => toast("Demo file — download simulated", { description: d.name })}><Download className="size-3.5" /></Button></div>)}
          {!docs.length && <div className="p-4"><EmptyState title="No documents" hint="Uploaded contracts and briefs appear here." /></div>}
        </Panel><ClientImportedDocs clientId={c.id} /></TabsContent>

        <TabsContent value="Payments" className="mt-4"><Panel title="Invoices" bodyClass="p-0">
          {invs.map((i) => <div key={i.id} className="flex items-center gap-3 border-b px-4 py-2.5 text-sm last:border-0"><span className="font-mono text-xs">{i.number}</span><span className="flex-1 text-muted-foreground">{i.description}</span><span className="tabular-nums">{inr(i.amount)}</span><StatusBadge status={i.status} /></div>)}
          {!invs.length && <div className="p-4"><EmptyState title="No invoices" hint="Create an invoice from Invoices & Payments." /></div>}
        </Panel></TabsContent>

        <TabsContent value="Notes" className="mt-4"><Panel title={<span className="flex items-center gap-1.5"><Lock className="size-3.5" />Internal notes</span>} description="Visible to agency team only — never shown in Brand OS.">
          <ul className="space-y-2">{c.notes.map((n, i) => <li key={i} className="rounded-md bg-secondary px-3 py-2 text-sm">{n}</li>)}</ul>
          <div className="mt-3 flex flex-col gap-2"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add an internal note…" />
            <Button size="sm" className="self-end" disabled={!note.trim()} onClick={() => { s.update("clients", (l) => l.map((x) => (x.id === c.id ? { ...x, notes: [...x.notes, `${note.trim()} — ${fmtDate(TODAY)}`] } : x))); setNote(""); toast.success("Note added"); }}>Add note</Button></div>
        </Panel></TabsContent>
      </Tabs>
      <p className="mt-6 flex items-center gap-2 text-[11px] text-muted-foreground"><MetricTag tag="Platform" />sample data, not live ad-platform data.</p>
      <ClientDialog open={edit} onOpenChange={setEdit} client={c} />
    </>
  );
}
