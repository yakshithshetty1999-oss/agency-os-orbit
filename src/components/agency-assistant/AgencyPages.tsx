import { useRef, useState, type ReactNode } from "react";
import { useAdData } from "@/lib/demo/derived";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Bot, FileUp, Lock, Plus, Trash2, Eye, RefreshCw, CheckCircle2, BellRing, Phone, MessageCircle, Mail, Mic, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, Panel, StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { Modal, NativeSelect, FormField, exportCsv } from "@/components/brand/ui";
import { TODAY, type Priority } from "@/lib/demo/data";
import { uid } from "@/lib/demo/store";
import { metrics, inr, fmtRoas, num } from "@/lib/format";
import { AGENCY_AI_PLANS, AGENCY_AGENTS, AGENCY_MODES, AGENCY_RULE_LABELS, clientHealth, rankHealth, type AgencyAiFeatures } from "@/lib/agency-assistant/engine";
import { aaid, type AgencyGoal } from "@/lib/agency-assistant/store";
import { readKnowledgeFile } from "@/components/assistant/knowledge";
import { useAgencyAI } from "./useAgencyAI";
import { useStartAgencyChat } from "./AgencyChat";
import { LANGUAGES, VOICES, useVoiceSettings } from "./voiceSettings";

function VoiceSettingsPanel() {
  const v = useVoiceSettings();
  const [perm, setPerm] = useState<string>("unknown");
  const check = async () => { try { const r = await navigator.permissions.query({ name: "microphone" as PermissionName }); setPerm(r.state); } catch { setPerm("unknown"); } };
  const request = async () => { try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); st.getTracks().forEach((t) => t.stop()); setPerm("granted"); toast.success("Microphone access granted"); } catch { setPerm("denied"); toast.error("Microphone access was denied — allow it in your browser's site settings."); } };
  return (
    <Panel title="Voice assistant" description="Speech-to-text and spoken responses for the same assistant, permissions and confirmations">
      <label className="flex items-center justify-between py-1.5 text-sm"><span>Enable voice assistant</span><Switch checked={v.enabled} onCheckedChange={(x) => v.set({ enabled: x })} aria-label="Enable voice assistant" /></label>
      <label className="flex items-center justify-between py-1.5 text-sm"><span>Enable spoken AI responses</span><Switch checked={v.autoSpeak} disabled={!v.enabled} onCheckedChange={(x) => v.set({ autoSpeak: x })} aria-label="Enable spoken AI responses" /></label>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        <label className="text-xs">Voice<select className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={v.voice} onChange={(e) => v.set({ voice: e.target.value as typeof v.voice })}>{VOICES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
        <label className="text-xs">Speech language<select className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={v.language} onChange={(e) => v.set({ language: e.target.value })}>{LANGUAGES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
        <label className="text-xs">Playback speed<select className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={v.speed} onChange={(e) => v.set({ speed: Number(e.target.value) })}>{[0.75, 1, 1.25, 1.5].map((x) => <option key={x} value={x}>{x}×</option>)}</select></label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm"><span>Microphone permission: <b>{perm}</b></span><Button size="sm" variant="outline" onClick={() => void check()}>Check</Button><Button size="sm" variant="outline" onClick={() => void request()}>Allow microphone</Button></div>
      <p className="mt-2 text-xs text-muted-foreground">Voice messages are saved in your conversation history (marked 🎙) and deleted with the conversation; audio recordings are not stored. Voice never authorises sensitive actions on its own — they still need on-screen confirmation.</p>
    </Panel>
  );
}

function Gate({ feature, children }: { feature: keyof AgencyAiFeatures; children: ReactNode }) {
  const a = useAgencyAI();
  if (a.features[feature]) return <>{children}</>;
  const plan = Object.values(AGENCY_AI_PLANS).find((p) => p[feature]);
  return <EmptyState title="Not included in your current plan" hint={`Available from ${plan?.label ?? "a higher plan"}. Limits are configurable demo settings — nothing is charged.`} action={<Button asChild variant="outline"><Link to="/assistant/settings"><Lock />View AI plans</Link></Button>} />;
}
function useHealth() {
  const a = useAgencyAI();
  const list = a.demo.clients.filter((c) => a.allowed.includes(c.id) && c.status !== "Paused").map((c) => clientHealth(c, a.demo.campaigns, a.ai.targets[c.id] ?? 2.2, 1500));
  return rankHealth(list);
}

export function AgencyAIHome() {
  const a = useAgencyAI();
  const start = useStartAgencyChat();
  const health = useHealth();
  const { demo } = a;
  const tot = health.reduce((t, h) => ({ spend: t.spend + h.spend, revenue: t.revenue + h.revenue }), { spend: 0, revenue: 0 });
  const overdue = demo.tasks.filter((t) => t.status !== "Completed" && t.due < TODAY && (!t.clientId || a.allowed.includes(t.clientId)));
  const pending = demo.approvals.filter((p) => p.status === "Pending" && a.allowed.includes(p.clientId));
  const reportsDue = demo.reports.filter((r) => r.status === "Draft" && a.allowed.includes(r.clientId));
  const hour = new Date().getHours();
  const kpis: [string, string, string, string][] = [
    ["Active clients", `${demo.clients.filter((c) => a.allowed.includes(c.id) && c.status !== "Paused").length}`, "Authorised for you", "/clients"],
    ["Ad accounts", `${new Set(demo.campaigns.filter((c) => a.allowed.includes(c.clientId)).map((c) => `${c.clientId}-${c.platform}`)).size} (sample)`, "0 live connections", "/integrations"],
    ["Combined ad spend", inr(tot.spend), "Last 30 days · sample", "/assistant/marketing"],
    ["Blended attributed revenue", inr(tot.revenue), "Sum of platform-reported revenue", "/assistant/marketing"],
    ["Declining ROAS", `${health.filter((h) => h.roas < h.target).length} clients`, health.filter((h) => h.roas < h.target).map((h) => h.client.name).join(", ") || "None", "/assistant/marketing"],
    ["CPA above ₹1,500", `${health.filter((h) => h.cpa > 1500).length} clients`, health.filter((h) => h.cpa > 1500).map((h) => h.client.name).join(", ") || "None", "/assistant/marketing"],
    ["Pending approvals", `${pending.length}`, pending[0]?.title ?? "None", "/approvals"],
    ["Overdue team tasks", `${overdue.length}`, overdue[0] ? `${overdue[0].title} · ${overdue[0].assignee}` : "None", "/assistant/tasks"],
  ];
  const quick: [string, string][] = [["Analyse all client accounts", "Analyse the performance of all my active clients."], ["Weekly client reports", "Prepare weekly reports for all active clients, one section per client."], ["Identify wasted spend", "Find wasted advertising spend across my clients."], ["Review creative performance", "Review creative performance across my clients and suggest new tests."], ["Check pending approvals", "Which client approvals are pending and what should we follow up?"], ["Draft client update", "Draft a weekly update for Evolving Apes."], ["Review agency performance", "Prepare my weekly agency performance summary."]];
  return (
    <div>
      <div className="mb-6 rounded-lg border bg-card p-5">
        <p className="text-xs text-muted-foreground">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · {demo.profile.name} · acting as {a.actor.name}</p>
        <h1 className="mt-1 text-2xl font-semibold">{hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}, {a.actor.name.split(" ")[0]}.</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">I've reviewed your agency's account activity. Here are the important updates across your clients and team. All figures are sample data — no ad accounts are connected.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {quick.map(([l, p], i) => <Button key={l} size="sm" variant={i === 0 ? "default" : "outline"} onClick={() => void start(p)}>{l}</Button>)}
          <Button size="sm" variant="outline" asChild><Link to="/assistant/tasks">Create team task</Link></Button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{kpis.map(([t, v, n, to]) => <Link key={t} to={to} className="rounded-lg border bg-card p-4 hover:border-primary/50"><p className="text-xs font-medium text-muted-foreground">{t}</p><p className="mt-1.5 text-lg font-semibold">{v}</p><p className="mt-1 truncate text-xs text-muted-foreground">{n}</p></Link>)}</div>
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Panel title="AI insights" description="Each links to the client or task it's about">
          <ul className="divide-y text-sm">
            {health.filter((h) => h.status !== "Healthy").map((h) => <li key={h.client.id} className="flex items-center gap-2 py-2"><StatusBadge status={h.status} /><Link to="/clients/$clientId" params={{ clientId: h.client.id }} className="font-medium hover:underline">{h.client.name}</Link><span className="min-w-0 flex-1 truncate text-muted-foreground">{h.reasons.join(" · ")}</span><Button size="sm" variant="ghost" onClick={() => void start(`Why is ${h.client.name} underperforming and what should we do?`, [h.client.id])}><Bot />Ask</Button></li>)}
            {reportsDue.map((r) => <li key={r.id} className="flex items-center gap-2 py-2"><StatusBadge status="Pending" /><span className="font-medium">{demo.clients.find((c) => c.id === r.clientId)?.name}</span><Link to="/reports" className="flex-1 truncate text-muted-foreground hover:underline">{r.type} report still in draft ({r.period})</Link></li>)}
            {pending.filter((p) => p.deadline <= TODAY).map((p) => <li key={p.id} className="flex items-center gap-2 py-2"><StatusBadge status="Overdue" /><span className="font-medium">{demo.clients.find((c) => c.id === p.clientId)?.name}</span><Link to="/approvals" className="flex-1 truncate text-muted-foreground hover:underline">Approval overdue: {p.title}</Link></li>)}
          </ul>
        </Panel>
        <Panel title="Recent AI activity" action={<Button size="sm" variant="ghost" asChild><Link to="/assistant/history">View all</Link></Button>}>
          {a.ai.log.length === 0 ? <p className="text-sm text-muted-foreground">No assistant activity yet.</p> : <ul className="divide-y text-sm">{a.ai.log.slice(0, 8).map((l) => <li key={l.id} className="flex items-center gap-2 py-2"><StatusBadge status={l.status} /><span className="font-medium">{l.action}</span><span className="min-w-0 flex-1 truncate text-muted-foreground">{l.detail}</span></li>)}</ul>}
        </Panel>
      </div>
    </div>
  );
}

export function MarketingIntelPage() {
  const a = useAgencyAI();
  const start = useStartAgencyChat();
  const health = useHealth();
  const [clientId, setClientId] = useState(health[0]?.client.id ?? "");
  const camps = a.demo.campaigns.filter((c) => c.clientId === clientId);
  const wasted = a.demo.campaigns.filter((c) => a.allowed.includes(c.clientId)).filter((c) => metrics(c).roas < (a.ai.targets[c.clientId] ?? 2.2) * 0.85);
  const report = () => { exportCsv("client-portfolio-report-sample", health.map((h) => ({ client: h.client.name, spend: h.spend, revenue: h.revenue, roas: h.roas.toFixed(2), target: h.target, cpa: Math.round(h.cpa), status: h.status, priority: h.priority, data: "sample" }))); a.log("Portfolio report generated", "Low", "Succeeded", "CSV downloaded (sample data)"); };
  return (
    <div>
      <PageHeader title="Marketing Intelligence" description="Marketing Analyst & Reporting agents · last 30 days · Meta/Google not connected — sample data" actions={<><Button size="sm" variant="outline" onClick={report}>Portfolio report (CSV)</Button><Button size="sm" onClick={() => void start("Analyse the performance of all my active clients and rank them by urgency.")}><Bot />Analyse all clients</Button></>} />
      <Gate feature="multiClient">
        <Panel title="Client performance" description="Ranked by urgency against each client's ROAS target · revenue is platform-attributed">
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Client</th><th>Spend</th><th>Revenue</th><th>ROAS</th><th>Target</th><th>CPA</th><th>Budget used</th><th>Status</th><th>Priority</th><th /></tr></thead>
            <tbody className="divide-y">{health.map((h) => <tr key={h.client.id}><td className="py-2 font-medium">{h.client.name}</td><td>{inr(h.spend)}</td><td>{inr(h.revenue)}</td><td>{fmtRoas(h.roas)}</td><td>{fmtRoas(h.target)}</td><td>{inr(h.cpa)}</td><td>{h.budgetUsed.toFixed(0)}%</td><td><StatusBadge status={h.status} /></td><td><StatusBadge status={h.priority} /></td><td><Button size="sm" variant="ghost" onClick={() => void start(`Analyse ${h.client.name}'s accounts and prepare a performance improvement plan.`, [h.client.id])}><Bot />Ask</Button></td></tr>)}</tbody></table></div>
        </Panel>
      </Gate>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_380px]">
        <Panel title="Campaign drill-down" action={<NativeSelect label="Client" value={clientId} onChange={setClientId} options={health.map((h) => h.client.id)} />}>
          <p className="mb-2 text-xs text-muted-foreground">{a.demo.clients.find((c) => c.id === clientId)?.name}</p>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Campaign</th><th>Spend</th><th>ROAS</th><th>CPA</th><th>CTR</th><th>CPM</th><th>Funnel (ATC→Purchase)</th></tr></thead>
            <tbody className="divide-y">{camps.map((c) => { const m = metrics(c); return <tr key={c.id}><td className="py-2"><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.platform} · {c.status}</p></td><td>{inr(c.spend)}</td><td>{fmtRoas(m.roas)}</td><td>{inr(m.cpa)}</td><td>{m.ctr.toFixed(2)}%</td><td>{inr(m.cpm)}</td><td>{num(c.atc)} → {num(c.checkout)} → {num(c.purchases)}</td></tr>; })}</tbody></table></div>
          <p className="mt-2 text-[11px] text-muted-foreground">Frequency, reach, audience and landing-page data need a connected ad account and GA4. LTV needs Shopify customer data.</p>
        </Panel>
        <Panel title="Possible wasted spend" description="Campaigns 15%+ below client ROAS target">
          {wasted.length === 0 ? <p className="text-sm text-muted-foreground">Nothing flagged.</p> : <ul className="space-y-2 text-sm">{wasted.map((c) => <li key={c.id} className="rounded-md border p-2"><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{a.demo.clients.find((k) => k.id === c.clientId)?.name} · {inr(c.spend)} at {fmtRoas(metrics(c).roas)}</p></li>)}</ul>}
          <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => void start("Find wasted advertising spend across my clients using our optimisation SOP.")}>Investigate with assistant</Button>
        </Panel>
      </div>
    </div>
  );
}

export function ClientIntelPage() {
  const a = useAgencyAI();
  const start = useStartAgencyChat();
  const mine = a.demo.clients.filter((c) => a.allowed.includes(c.id));
  const [id, setId] = useState(mine[0]?.id ?? "");
  const c = mine.find((x) => x.id === id);
  if (!c) return <EmptyState title="No authorised clients" hint="You aren't assigned to any clients." />;
  const h = clientHealth(c, a.demo.campaigns, a.ai.targets[c.id] ?? 2.2, 1500);
  const cost = c.costs.employee + c.costs.software + c.costs.other;
  return (
    <div>
      <PageHeader title="Client Intelligence" description="Everything the assistant knows about each authorised client." actions={<><NativeSelect label="Client" value={id} onChange={setId} options={mine.map((m) => m.id)} /><Button size="sm" onClick={() => void start(`What should we do next for ${c.name}?`, [c.id])}><Bot />What next for {c.name}?</Button></>} />
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title={c.name} description={`${c.industry} · ${c.website} · ${c.city}`}>
          <dl className="space-y-1.5 text-sm"><div>Status: <StatusBadge status={c.status} /></div><div>Manager: {c.manager}</div><div>Services: {c.services.join(", ")}</div><div>Contract: {c.contractStart} → {c.contractEnd}</div><div>Contacts: {c.contacts.map((k) => `${k.name} (${k.role})`).join(", ")}</div>
            <div className="flex items-center gap-2">ROAS target: <Input type="number" step="0.1" className="h-7 w-20" value={a.ai.targets[c.id] ?? 2.2} aria-label="ROAS target" onChange={(e) => a.ai.set((s) => ({ targets: { ...s.targets, [c.id]: Number(e.target.value) || 0 } }))} /></div></dl>
        </Panel>
        <Panel title="Performance (sample)" description="Last 30 days">
          <dl className="grid grid-cols-2 gap-2 text-sm"><div><dt className="text-xs text-muted-foreground">Spend</dt><dd className="font-semibold">{inr(h.spend)}</dd></div><div><dt className="text-xs text-muted-foreground">Revenue</dt><dd className="font-semibold">{inr(h.revenue)}</dd></div><div><dt className="text-xs text-muted-foreground">ROAS</dt><dd className="font-semibold">{fmtRoas(h.roas)}</dd></div><div><dt className="text-xs text-muted-foreground">CPA</dt><dd className="font-semibold">{inr(h.cpa)}</dd></div></dl>
          <div className="mt-3 text-xs"><StatusBadge status={h.status} /> {h.reasons.join(" · ") || "No issues"}</div>
        </Panel>
        <Panel title="Agency view (internal)" description="Never shown to the client">
          {a.finance ? <p className="text-sm">Retainer {inr(c.retainer)}/mo · delivery cost {inr(cost)} · contribution {inr(c.retainer - cost)} ({c.retainer ? Math.round(((c.retainer - cost) / c.retainer) * 100) : 0}%)</p> : <p className="text-sm text-muted-foreground">Finance details restricted for {a.actor.role}.</p>}
          <ul className="mt-2 list-disc pl-4 text-xs text-muted-foreground">{c.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        </Panel>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel title="Approvals"><ul className="space-y-1 text-sm">{a.demo.approvals.filter((p) => p.clientId === c.id).map((p) => <li key={p.id} className="flex items-center gap-2"><StatusBadge status={p.status} /><span className="truncate">{p.title}</span></li>)}</ul></Panel>
        <Panel title="Recent communication"><ul className="space-y-1.5 text-xs">{a.demo.messages.filter((m) => m.clientId === c.id).slice(0, 5).map((m) => <li key={m.id}><b>{m.channel} · {m.from}</b>: {m.text}</li>)}</ul></Panel>
        <Panel title="Reports & meetings"><ul className="space-y-1 text-xs">{a.demo.reports.filter((r) => r.clientId === c.id).map((r) => <li key={r.id}>{r.type} · {r.period} · {r.status}</li>)}{a.demo.meetings.filter((m) => m.clientId === c.id).map((m) => <li key={m.id}>Meeting: {m.title} · {m.date}</li>)}</ul></Panel>
      </div>
      {a.finance && <Panel title="Agency business intelligence" description="Internal — retainers, profitability, renewals, invoices" className="mt-4">
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Client</th><th>Retainer</th><th>Margin</th><th>Contract end</th><th>Overdue invoices</th></tr></thead>
          <tbody className="divide-y">{mine.map((k) => { const cs = k.costs.employee + k.costs.software + k.costs.other; return <tr key={k.id}><td className="py-2">{k.name}</td><td>{inr(k.retainer)}</td><td>{k.retainer ? Math.round(((k.retainer - cs) / k.retainer) * 100) : 0}%</td><td>{k.contractEnd}</td><td>{inr(a.demo.invoices.filter((i) => i.clientId === k.id && i.status === "Overdue").reduce((n, i) => n + i.amount, 0))}</td></tr>; })}</tbody></table></div>
        <div className="mt-3 flex flex-wrap gap-2">{["Which clients generate the highest revenue?", "Which clients have low profitability?", "Which invoices are overdue?", "Which team members are overloaded?", "Which client contracts need renewal?"].map((p) => <Button key={p} size="sm" variant="outline" onClick={() => void start(p)}>{p}</Button>)}</div>
      </Panel>}
    </div>
  );
}

export function CreativeIntelPage() {
  const a = useAgencyAI();
  const start = useStartAgencyChat();
  const adData = useAdData();
  const mine = a.demo.clients.filter((c) => a.allowed.includes(c.id));
  const [id, setId] = useState(mine[0]?.id ?? "");
  // Ad-level sample data from the Agency OS performance module (derived from campaigns).
  const [ads, setAds] = useState<{ name: string; format: string; hook: string; spend: number; ctr: number; roas: number; purchases: number }[] | null>(null);
  const load = async () => {
    const D = await import("@/lib/demo/data");
    const camp = new Set(a.demo.campaigns.filter((c) => c.clientId === id).map((c) => c.id));
    const sets = new Set(adData.adSets.filter((s) => camp.has(s.campaignId)).map((s) => s.id));
    setAds(adData.ads.filter((x) => sets.has(x.adSetId)).map((x) => ({ name: x.name, format: x.format, hook: x.hook, spend: x.spend, ctr: x.impressions ? (x.clicks / x.impressions) * 100 : 0, roas: x.spend ? x.revenue / x.spend : 0, purchases: x.purchases })).sort((p, q) => q.roas - p.roas));
  };
  const byFormat = Object.entries((ads ?? []).reduce<Record<string, { spend: number; rev: number }>>((m, x) => { const f = (m[x.format] ??= { spend: 0, rev: 0 }); f.spend += x.spend; f.rev += x.roas * x.spend; return m; }, {}));
  return (
    <div>
      <PageHeader title="Creative Intelligence" description="Creative Strategist agent · sample ad-level data · applies your creative testing framework when uploaded" actions={<><NativeSelect label="Client" value={id} onChange={(v) => { setId(v); setAds(null); }} options={mine.map((m) => m.id)} /><Button size="sm" onClick={() => void start(`Analyse the last 30 days of ${mine.find((m) => m.id === id)?.name} creatives using our creative testing framework and suggest five new creative tests.`, [id])}><Bot />Suggest 5 creative tests</Button></>} />
      <Gate feature="creative">
        {!ads ? <EmptyState title="Load creative performance" hint="Pulls sample ad-level results for this client from Agency OS." action={<Button onClick={() => void load()}>Load creatives</Button>} /> : (
          <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
            <Panel title="Creatives ranked by ROAS" description="Fatigue signal = CTR under 1% with above-median spend (frequency needs a live ad account)">
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Creative</th><th>Format</th><th>Hook</th><th>Spend</th><th>CTR</th><th>ROAS</th><th>Signal</th></tr></thead>
                <tbody className="divide-y">{ads.map((x, i) => { const med = [...ads].sort((p, q) => p.spend - q.spend)[Math.floor(ads.length / 2)]?.spend ?? 0; const sig = i < 3 ? "Top performer" : x.ctr < 1 && x.spend > med ? "Fatigue signal" : i >= ads.length - 3 ? "Underperforming" : "—"; return <tr key={x.name + i}><td className="py-2">{x.name}</td><td>{x.format}</td><td className="max-w-48 truncate">{x.hook}</td><td>{inr(x.spend)}</td><td>{x.ctr.toFixed(2)}%</td><td>{fmtRoas(x.roas)}</td><td>{sig !== "—" ? <StatusBadge status={sig} /> : "—"}</td></tr>; })}</tbody></table></div>
            </Panel>
            <Panel title="By format">{byFormat.map(([f, v]) => <div key={f} className="mb-2 text-sm"><div className="flex justify-between"><span>{f}</span><span>{fmtRoas(v.spend ? v.rev / v.spend : 0)}</span></div><Progress value={Math.round(Math.min(100, (v.spend ? v.rev / v.spend : 0) * 30))} className="mt-1 h-1.5" /></div>)}
              <p className="mt-3 text-xs text-muted-foreground">Correlation only — a format or hook isn't proven to cause results without a controlled test.</p></Panel>
          </div>
        )}
      </Gate>
    </div>
  );
}

const CATS = ["Marketing framework", "Creative framework", "SOP", "Ad testing framework", "Onboarding process", "Brand audit template", "Case study", "Training material", "Communication template", "Reporting template", "Meeting notes", "Research", "Ebook", "Other"];
export function AgencyKnowledgePage() {
  const a = useAgencyAI();
  const fileRef = useRef<HTMLInputElement>(null);
  const [cat, setCat] = useState("Marketing framework"), [collection, setCollection] = useState("Frameworks"), [access, setAccess] = useState<"All agency" | "Owners & managers">("All agency");
  const [q, setQ] = useState(""), [col, setCol] = useState("All collections"), [preview, setPreview] = useState<string | null>(null), [replace, setReplace] = useState<string | null>(null);
  const cols = ["All collections", ...new Set(a.ai.docs.map((d) => d.collection))];
  const docs = a.ai.docs.filter((d) => (col === "All collections" || d.collection === col) && `${d.name} ${d.text}`.toLowerCase().includes(q.toLowerCase()));
  const doc = a.ai.docs.find((d) => d.id === preview);
  const upload = async (files: FileList | null) => {
    if (!files) return;
    for (const f of Array.from(files)) {
      const d = { ...(await readKnowledgeFile(f, cat)), collection: collection.trim() || "Uploads", access };
      a.ai.set((s) => ({ docs: replace ? s.docs.map((x) => (x.id === replace ? { ...d, id: x.id } : x)) : [d, ...s.docs], usage: { ...s.usage, docs: s.usage.docs + 1 } }));
      a.log(replace ? "Knowledge document replaced" : "Knowledge document uploaded", "Low", "Succeeded", `${f.name} · ${d.status}`);
    }
    setReplace(null); toast.success("Agency knowledge base updated");
  };
  return (
    <div>
      <PageHeader title="Agency Knowledge Base" description="Your private frameworks, SOPs and templates. The assistant applies them — and never reveals them to clients." actions={<Button onClick={() => fileRef.current?.click()} disabled={!a.features.knowledge}><FileUp />Upload</Button>} />
      <input ref={fileRef} type="file" multiple hidden accept=".txt,.md,.csv,.json,.pdf,.docx" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
      <Gate feature="knowledge">
        <Panel title="Upload settings" className="mb-4"><div className="grid gap-3 sm:grid-cols-3"><FormField label="Category"><NativeSelect label="Category" value={cat} onChange={setCat} options={CATS} /></FormField><FormField label="Collection"><Input value={collection} onChange={(e) => setCollection(e.target.value)} /></FormField><FormField label="Who can use it"><NativeSelect label="Access" value={access} onChange={(v) => setAccess(v as typeof access)} options={["All agency", "Owners & managers"]} /></FormField></div>
          <p className="mt-3 text-xs text-muted-foreground">.txt, .md, .csv and .json are searchable right away. PDF/DOCX are stored but text extraction isn't connected yet. Demo uses keyword search in this browser; production uses private per-agency embeddings.</p></Panel>
        <div className="mb-3 flex flex-wrap gap-2"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search documents" className="max-w-xs" aria-label="Search documents" /><NativeSelect label="Collection" value={col} onChange={setCol} options={cols} /></div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{docs.map((d) => (
          <div key={d.id} className="rounded-lg border bg-card p-4">
            <div className="flex items-start justify-between gap-2"><p className="min-w-0 break-words text-sm font-medium">{d.name}</p><StatusBadge status={d.status === "Ready" ? "Ready" : "Pending"} /></div>
            <p className="mt-1 text-xs text-muted-foreground">{d.category} · {d.collection} · {d.access}</p>
            <div className="mt-3 flex gap-1"><Button size="sm" variant="ghost" disabled={!d.text} onClick={() => setPreview(d.id)}><Eye />Preview</Button><Button size="sm" variant="ghost" onClick={() => { setReplace(d.id); fileRef.current?.click(); }}><RefreshCw />Replace</Button><Button size="sm" variant="ghost" className="text-destructive" onClick={() => { a.ai.set((s) => ({ docs: s.docs.filter((x) => x.id !== d.id) })); a.log("Knowledge document deleted", "Low", "Succeeded", d.name); }}><Trash2 />Delete</Button></div>
          </div>))}</div>
        {docs.length === 0 && <EmptyState title="No documents" hint="Upload your frameworks and SOPs." />}
      </Gate>
      <Modal open={!!doc} onOpenChange={(o) => !o && setPreview(null)} title={doc?.name ?? ""} description={doc?.category ?? ""}><pre className="max-h-[60dvh] overflow-auto whitespace-pre-wrap rounded-md bg-secondary p-3 text-xs">{doc?.text}</pre></Modal>
    </div>
  );
}

export function AgencyTasksPage() {
  const a = useAgencyAI();
  const start = useStartAgencyChat();
  const { demo } = a;
  const [form, setForm] = useState({ title: "", clientId: "", assignee: demo.employees[1]?.name ?? "", due: "", priority: "Medium" as Priority, recurring: "None" });
  const [filter, setFilter] = useState("Open"), [err, setErr] = useState("");
  const tasks = demo.tasks.filter((t) => !t.clientId || a.allowed.includes(t.clientId)).filter((t) => filter === "All" || (filter === "Open" ? t.status !== "Completed" : filter === "Overdue" ? t.status !== "Completed" && t.due < TODAY : filter === "AI created" ? t.project === "AI assistant" : t.status === "Completed"));
  const add = () => {
    const person = demo.employees.find((e) => e.name === form.assignee);
    if (form.title.trim().length < 3) return setErr("Enter a task title.");
    if (!form.due) return setErr("Choose a due date.");
    if (!person) return setErr("Choose a team member.");
    if (form.clientId && !["Agency Owner", "Admin"].includes(person.role) && !person.clients.includes(form.clientId)) return setErr(`${person.name} isn't assigned to that client.`);
    setErr("");
    demo.update("tasks", (t) => [{ id: uid("t"), title: form.title.trim(), clientId: form.clientId, assignee: person.name, status: "Not Started", priority: form.priority, due: form.due, project: "AI assistant", ...(form.recurring !== "None" ? { recurring: form.recurring as "Weekly" | "Monthly" } : {}) }, ...t]);
    a.log("Create team task", "Medium", "Succeeded", `${form.title} → ${person.name}`, form.clientId);
    setForm({ ...form, title: "" }); toast.success("Task added to Projects & Tasks");
  };
  const load = demo.employees.map((e) => ({ e, open: demo.tasks.filter((t) => t.assignee === e.name && t.status !== "Completed").length, overdue: demo.tasks.filter((t) => t.assignee === e.name && t.status !== "Completed" && t.due < TODAY).length }));
  return (
    <div>
      <PageHeader title="Tasks & Workflows" description="Uses the same tasks as Projects & Tasks. Assignments are checked against client access." actions={<><Button size="sm" variant="outline" onClick={() => void start("Prepare a weekly team workload summary and flag overloaded people.")}><Bot />Team workload summary</Button><Button size="sm" variant="outline" onClick={() => void start("Create monthly reporting tasks for every active client.")}>Monthly reporting tasks</Button></>} />
      <Gate feature="tasks">
        <Panel title="New task" className="mb-4">
          <div className="grid gap-3 md:grid-cols-6 md:items-end">
            <div className="md:col-span-2"><FormField label="Task"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Creative test: price-anchor hook" /></FormField></div>
            <FormField label="Client"><select aria-label="Client" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="h-9 rounded-md border bg-card px-2 text-xs"><option value="">Internal</option>{demo.clients.filter((c) => a.allowed.includes(c.id)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField>
            <FormField label="Assignee"><NativeSelect label="Assignee" value={form.assignee} onChange={(v) => setForm({ ...form, assignee: v })} options={demo.employees.map((e) => e.name)} /></FormField>
            <FormField label="Due"><Input type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></FormField>
            <FormField label="Priority"><NativeSelect label="Priority" value={form.priority} onChange={(v) => setForm({ ...form, priority: v as Priority })} options={["Low", "Medium", "High", "Urgent"]} /></FormField>
          </div>
          <div className="mt-3 flex items-center gap-3"><NativeSelect label="Repeat" value={form.recurring} onChange={(v) => setForm({ ...form, recurring: v })} options={["None", "Weekly", "Monthly"]} /><Button onClick={add}><Plus />Add task</Button>{err && <span className="text-xs text-destructive">{err}</span>}</div>
        </Panel>
        <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
          <Panel title="Tasks" action={<NativeSelect label="Filter" value={filter} onChange={setFilter} options={["Open", "Overdue", "AI created", "Completed", "All"]} />}>
            {tasks.length === 0 ? <p className="text-sm text-muted-foreground">No tasks.</p> : <ul className="divide-y text-sm">{tasks.map((t) => <li key={t.id} className="flex flex-wrap items-center gap-2 py-2">
              <button aria-label="Toggle complete" onClick={() => demo.update("tasks", (l) => l.map((x) => (x.id === t.id ? { ...x, status: x.status === "Completed" ? "Not Started" : "Completed" } : x)))}><CheckCircle2 className={t.status === "Completed" ? "size-5 text-success" : "size-5 text-muted-foreground"} /></button>
              <div className="min-w-0 flex-1"><p className="font-medium">{t.title}</p><p className="text-xs text-muted-foreground">{demo.clients.find((c) => c.id === t.clientId)?.name ?? "Internal"} · {t.assignee} · due {t.due}{t.recurring ? ` · ${t.recurring}` : ""}</p></div>
              {t.status !== "Completed" && t.due < TODAY && <StatusBadge status="Overdue" />}<StatusBadge status={t.priority} />{t.project === "AI assistant" && <StatusBadge status="AI created" />}</li>)}</ul>}
          </Panel>
          <Panel title="Team workload">{load.map(({ e, open, overdue }) => <div key={e.id} className="mb-2 text-sm"><div className="flex justify-between"><span>{e.name}</span><span className="text-xs text-muted-foreground">{open} open{overdue ? ` · ${overdue} overdue` : ""} · {e.capacity}%</span></div><Progress value={e.capacity} className="mt-1 h-1.5" /></div>)}</Panel>
        </div>
      </Gate>
    </div>
  );
}

export function ClientCommsPage() {
  const a = useAgencyAI();
  const start = useStartAgencyChat();
  const mine = a.demo.clients.filter((c) => a.allowed.includes(c.id));
  const [id, setId] = useState(mine[0]?.id ?? "");
  const c = mine.find((x) => x.id === id);
  const drafts = a.ai.drafts.filter((d) => a.allowed.includes(d.clientId));
  const kinds = ["weekly update", "monthly performance update", "approval request for pending items", "explanation of the latest CPA change", "meeting agenda for our next review", "follow-up on pending decisions", "renewal conversation opener"];
  return (
    <div>
      <PageHeader title="Client Communication" description="Drafts are based on each client's own data. Internal notes and agency frameworks are never included." actions={<NativeSelect label="Client" value={id} onChange={setId} options={mine.map((m) => m.id)} />} />
      <Gate feature="communication">
        <Panel title={`Draft for ${c?.name ?? "client"}`} description="Opens a chat that proposes an editable draft">
          <div className="flex flex-wrap gap-2">{kinds.map((k) => <Button key={k} size="sm" variant="outline" onClick={() => void start(`Draft a ${k} for ${c?.name}.`, [id])}>{k[0]!.toUpperCase() + k.slice(1)}</Button>)}</div>
          <p className="mt-3 text-xs text-muted-foreground">Sending: Brand OS messages work now. Email (Gmail) and WhatsApp Business need a connection in <Link to="/integrations" className="text-primary underline">Integrations</Link> — nothing is sent through them today.</p>
        </Panel>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <Panel title="Saved & posted drafts">{drafts.length === 0 ? <p className="text-sm text-muted-foreground">No drafts yet.</p> : <ul className="space-y-3">{drafts.map((d) => <li key={d.id} className="rounded-md border p-3 text-sm"><div className="flex items-center gap-2"><StatusBadge status={d.status} /><span className="font-medium">{d.title}</span><span className="ml-auto text-xs text-muted-foreground">{a.demo.clients.find((k) => k.id === d.clientId)?.name}</span></div><p className="mt-2 line-clamp-4 whitespace-pre-wrap text-xs text-muted-foreground">{d.body}</p><div className="mt-2 flex gap-1"><Button size="sm" variant="ghost" onClick={() => { void navigator.clipboard?.writeText(d.body); toast.success("Copied"); }}><Copy />Copy</Button><Button size="sm" variant="ghost" className="text-destructive" onClick={() => a.ai.set((s) => ({ drafts: s.drafts.filter((x) => x.id !== d.id) }))}><Trash2 />Delete</Button></div></li>)}</ul>}</Panel>
          <Panel title="Communication history" description={c?.name ?? ""}><ul className="space-y-2 text-xs">{a.demo.messages.filter((m) => m.clientId === id).map((m) => <li key={m.id} className="rounded-md border p-2"><div className="flex gap-2"><b>{m.channel}</b><span>{m.from}</span><span className="ml-auto text-muted-foreground">{m.at}</span></div><p className="mt-1">{m.text}</p></li>)}</ul></Panel>
        </div>
      </Gate>
    </div>
  );
}

const fmtGoal = (g: AgencyGoal, v: number) => (g.unit === "₹" ? inr(v) : g.unit === "x" ? fmtRoas(v) : g.unit === "%" ? `${v}%` : num(v));
export function AgencyGoalsPage() {
  const a = useAgencyAI();
  const start = useStartAgencyChat();
  const [form, setForm] = useState({ scope: "Agency", label: "", target: "", current: "", unit: "₹" as AgencyGoal["unit"] });
  const goals = a.ai.goals.filter((g) => (g.scope === "Agency" ? a.finance || g.unit !== "₹" : a.allowed.includes(g.scope)));
  return (
    <div>
      <PageHeader title="Goals & Milestones" description="Targets vs actual results. Anything forward-looking is an estimate." actions={<Button size="sm" onClick={() => void start("Review agency and client goals: which are at risk and what should we do?")}><Bot />Review goals</Button>} />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{goals.map((g) => { const pct = Math.min(100, Math.round((g.current / g.target) * 100)); const st = pct >= 100 ? "Achieved" : pct >= 90 ? "On track" : "At risk"; return (
        <div key={g.id} className="rounded-lg border bg-card p-4"><div className="flex justify-between gap-2"><div><p className="text-sm font-medium">{g.label}</p><p className="text-xs text-muted-foreground">{g.scope === "Agency" ? "Agency goal" : a.demo.clients.find((c) => c.id === g.scope)?.name}</p></div><StatusBadge status={st} /></div>
          <p className="mt-3 text-xl font-semibold">{fmtGoal(g, g.current)} <span className="text-sm font-normal text-muted-foreground">/ {fmtGoal(g, g.target)}</span></p><Progress value={pct} className="mt-2 h-2" />
          <div className="mt-3 flex items-center gap-1"><Input type="number" aria-label="Update actual" className="h-8 w-28" defaultValue={g.current} onBlur={(e) => a.ai.set((s) => ({ goals: s.goals.map((x) => (x.id === g.id ? { ...x, current: Number(e.target.value) || 0 } : x)) }))} /><Button size="sm" variant="ghost" onClick={() => void start(`Explain progress on "${g.label}" and create an action plan.`, g.scope === "Agency" ? [] : [g.scope])}>Ask</Button><Button size="icon" variant="ghost" className="ml-auto" aria-label="Delete goal" onClick={() => a.ai.set((s) => ({ goals: s.goals.filter((x) => x.id !== g.id) }))}><Trash2 /></Button></div></div>); })}</div>
      <Panel title="Add goal" className="mt-4"><div className="grid gap-3 md:grid-cols-6 md:items-end">
        <FormField label="For"><select aria-label="Goal scope" value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} className="h-9 rounded-md border bg-card px-2 text-xs"><option value="Agency">Agency</option>{a.demo.clients.filter((c) => a.allowed.includes(c.id)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField>
        <div className="md:col-span-2"><FormField label="Goal"><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Lead generation (monthly)" /></FormField></div>
        <FormField label="Unit"><NativeSelect label="Unit" value={form.unit} onChange={(v) => setForm({ ...form, unit: v as AgencyGoal["unit"] })} options={["₹", "x", "%", "#"]} /></FormField>
        <FormField label="Target"><Input type="number" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} /></FormField>
        <Button onClick={() => { if (!form.label.trim() || !(Number(form.target) > 0)) { toast.error("Enter a goal and a positive target."); return; } a.ai.set((s) => ({ goals: [...s.goals, { id: aaid("g"), scope: form.scope, label: form.label.trim(), target: Number(form.target), current: Number(form.current) || 0, unit: form.unit }] })); setForm({ ...form, label: "", target: "" }); }}><Plus />Add</Button>
      </div></Panel>
    </div>
  );
}

export function AgencyAlertsPage() {
  const a = useAgencyAI();
  const start = useStartAgencyChat();
  return (
    <div>
      <PageHeader title="Alerts & Monitoring" description={`Rule-based checks across ${a.allowed.length} authorised clients and the team · sample data`} />
      <Gate feature="monitoring">
        <div className="space-y-3">{a.alerts.length === 0 && <EmptyState title="No active alerts" hint="Nothing crossed your thresholds." />}
          {a.alerts.map((x) => { const st = a.ai.alertStatus[x.id]; return (
            <div key={x.id} className="rounded-lg border bg-card p-4"><div className="flex flex-wrap items-center gap-2"><StatusBadge status={x.severity} /><p className="text-sm font-semibold">{x.title}</p>{st && <StatusBadge status={st} />}<span className="ml-auto text-xs text-muted-foreground">{x.context} · {new Date().toLocaleString("en-IN")}</span></div>
              <dl className="mt-2 grid gap-1 text-xs sm:grid-cols-3"><div><dt className="text-muted-foreground">Evidence</dt><dd>{x.evidence}</dd></div><div><dt className="text-muted-foreground">Impact</dt><dd>{x.impact}</dd></div><div><dt className="text-muted-foreground">Recommended action</dt><dd>{x.action}</dd></div></dl>
              <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" asChild><Link to={x.link}>Open</Link></Button><Button size="sm" variant="outline" onClick={() => void start(`${x.title}: ${x.evidence} What should we do?`)}><Bot />Ask assistant</Button><Button size="sm" variant="ghost" disabled={!!st} onClick={() => { a.ai.set((s) => ({ alertStatus: { ...s.alertStatus, [x.id]: "Acknowledged" } })); a.log("Alert acknowledged", "Low", "Succeeded", x.title); }}>Acknowledge</Button><Button size="sm" variant="ghost" onClick={() => { a.ai.set((s) => ({ alertStatus: { ...s.alertStatus, [x.id]: "Resolved" } })); a.log("Alert resolved", "Low", "Succeeded", x.title); }}>Resolve</Button></div>
            </div>); })}
          {Object.keys(a.ai.alertStatus).length > 0 && <Button size="sm" variant="ghost" onClick={() => a.ai.set(() => ({ alertStatus: {} }))}>Reopen resolved alerts</Button>}
        </div>
        <Panel title="Thresholds" description="One alert per client and rule — no duplicates" className="mt-6">
          {a.ai.rules.map((r) => <div key={r.id} className="flex flex-wrap items-center gap-3 border-b py-2.5 text-sm last:border-0"><Switch checked={r.enabled} aria-label={`Enable ${AGENCY_RULE_LABELS[r.kind]}`} onCheckedChange={(v) => a.ai.set((s) => ({ rules: s.rules.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)) }))} /><span className="flex-1">{AGENCY_RULE_LABELS[r.kind]}</span>{r.kind !== "roas_below_target" && <Input type="number" className="h-8 w-28" value={r.threshold} aria-label={`${AGENCY_RULE_LABELS[r.kind]} threshold`} onChange={(e) => a.ai.set((s) => ({ rules: s.rules.map((x) => (x.id === r.id ? { ...x, threshold: Number(e.target.value) || 0 } : x)) }))} />}</div>)}
          <p className="mt-2 text-xs text-muted-foreground">Client ROAS targets are set on the Client Intelligence page.</p>
        </Panel>
      </Gate>
    </div>
  );
}

export function AgencyHistoryPage() {
  const a = useAgencyAI();
  const [q, setQ] = useState(""), [st, setSt] = useState("All");
  const rows = a.ai.log.filter((l) => (st === "All" || l.status === st) && `${l.action} ${l.detail}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader title="Assistant History" description="Audit log of every answer, confirmed action and outcome." actions={<Button size="sm" variant="outline" disabled={!rows.length} onClick={() => exportCsv("agency-assistant-audit-log", rows.map(({ id: _i, ...r }) => r))}>Export CSV</Button>} />
      <div className="mb-3 flex flex-wrap gap-2"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search history" className="max-w-xs" aria-label="Search history" /><NativeSelect label="Status" value={st} onChange={setSt} options={["All", "Succeeded", "Failed", "Cancelled"]} /><Button size="sm" variant="ghost" asChild><Link to="/ai">Conversations</Link></Button></div>
      {rows.length === 0 ? <EmptyState title="No history yet" hint="Assistant answers and actions appear here." /> : <div className="overflow-x-auto rounded-lg border bg-card"><table className="w-full text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="px-4 py-2">When</th><th>Who</th><th>Action</th><th>Risk</th><th>Result</th><th>Detail</th></tr></thead><tbody className="divide-y">{rows.map((l) => <tr key={l.id}><td className="whitespace-nowrap px-4 py-2 text-xs">{new Date(l.at).toLocaleString("en-IN")}</td><td className="text-xs">{l.actor}</td><td className="font-medium">{l.action}</td><td><StatusBadge status={`${l.risk} risk`} /></td><td><StatusBadge status={l.status} /></td><td className="max-w-md truncate pr-4 text-xs text-muted-foreground">{l.detail}</td></tr>)}</tbody></table></div>}
    </div>
  );
}

export function AgencyAISettingsPage() {
  const a = useAgencyAI();
  const s = a.ai.settings;
  const set = (p: Partial<typeof s>) => a.ai.set((x) => ({ settings: { ...x.settings, ...p } }));
  const [mem, setMem] = useState({ kind: "Agency", text: "" });
  const rows: [keyof AgencyAiFeatures, string][] = [["monthlyMessages", "AI messages / month"], ["multiClient", "Multi-client analysis"], ["creative", "Creative intelligence"], ["tasks", "Task workflows"], ["communication", "Message drafting"], ["knowledge", "Private knowledge base"], ["monitoring", "Proactive alerts"], ["execution", "Approval-based execution"]];
  return (
    <div>
      <PageHeader title="Assistant Settings" description="Who the assistant acts as, operating modes, memory, notifications and plan access." />
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Acting as" description="Preview how client access changes by team member (demo — production uses each person's real sign-in)">
          <NativeSelect label="Acting as" value={a.ai.actingAs} onChange={(v) => a.ai.set(() => ({ actingAs: v }))} options={a.demo.employees.map((e) => e.id)} className="w-full" />
          <p className="mt-2 text-sm">{a.actor.name} · {a.actor.role}</p>
          <p className="mt-1 text-xs text-muted-foreground">Authorised clients: {a.demo.clients.filter((c) => a.allowed.includes(c.id)).map((c) => c.name).join(", ") || "none"} · finance {a.finance ? "visible" : "restricted"}</p>
        </Panel>
        <Panel title="Operating modes" description="Every action needs confirmation; high-risk actions need typed confirmation; campaign changes need a connected ad account">
          {AGENCY_MODES.map((m) => <label key={m} className="flex items-center justify-between py-1.5 text-sm"><span>{m}</span><Switch checked={s.modes[m]} disabled={m === "Ask" || (m === "Execute" && !a.features.execution)} onCheckedChange={(v) => set({ modes: { ...s.modes, [m]: v } })} aria-label={`${m} mode`} /></label>)}
          <p className="mt-2 text-xs text-muted-foreground">One assistant, specialised agents: {AGENCY_AGENTS.join(" · ")}.</p>
        </Panel>
        <Panel title="Plan & usage" description="Configurable limits — nothing is charged">
          <p className="text-sm">Agency OS plan: <b>{a.demo.plan}</b> · AI access: <b>{a.features.label}</b></p>
          <p className="mt-1 text-xs text-muted-foreground">{a.used} AI messages this month{a.remaining !== null ? ` · ${a.remaining} left` : ""} · {a.ai.usage.docs} documents processed · 0 WhatsApp messages · 0 calls</p>
          <label className="mt-3 flex items-center justify-between rounded-md border p-3 text-sm">Premium Personal AI Assistant add-on (demo)<Switch checked={s.premiumAddon} onCheckedChange={(v) => { set({ premiumAddon: v }); a.log("AI plan changed", "Medium", "Succeeded", v ? "Premium add-on on (demo)" : "Premium add-on off (demo)"); }} aria-label="Premium add-on" /></label>
          <label className="mt-2 flex items-center justify-between rounded-md border p-3 text-sm">Enterprise (demo)<Switch checked={s.enterprise} onCheckedChange={(v) => set({ enterprise: v })} aria-label="Enterprise" /></label>
          <div className="mt-3 overflow-x-auto"><table className="w-full text-xs"><thead><tr className="text-left text-muted-foreground"><th className="py-1">Feature</th>{Object.values(AGENCY_AI_PLANS).map((p) => <th key={p.label}>{p.label}</th>)}</tr></thead><tbody>{rows.map(([k, l]) => <tr key={k} className="border-t"><td className="py-1.5">{l}</td>{Object.values(AGENCY_AI_PLANS).map((p) => <td key={p.label}>{k === "monthlyMessages" ? (p.monthlyMessages ?? "Custom") : p[k] ? "✓" : "—"}</td>)}</tr>)}</tbody></table></div>
        </Panel>
        <Panel title="Assistant memory" description="Agency preferences — never treated as live performance data">
          <ul className="divide-y text-sm">{a.ai.memory.map((m) => <li key={m.id} className="flex items-start gap-2 py-2"><StatusBadge status={m.kind} /><Textarea defaultValue={m.text} rows={2} className="flex-1" aria-label="Edit memory" onBlur={(e) => a.ai.set((x) => ({ memory: x.memory.map((y) => (y.id === m.id ? { ...y, text: e.target.value } : y)) }))} /><Button size="icon" variant="ghost" aria-label="Delete memory" onClick={() => a.ai.set((x) => ({ memory: x.memory.filter((y) => y.id !== m.id) }))}><Trash2 /></Button></li>)}</ul>
          <div className="mt-3 flex flex-wrap gap-2"><NativeSelect label="Memory type" value={mem.kind} onChange={(v) => setMem({ ...mem, kind: v })} options={["Agency", "Reporting standard", "Communication style", "Workflow", "User preference"]} /><Input value={mem.text} onChange={(e) => setMem({ ...mem, text: e.target.value })} className="min-w-0 flex-1" placeholder="e.g. Always include next steps with owners" /><Button size="sm" disabled={!mem.text.trim()} onClick={() => { a.ai.set((x) => ({ memory: [...x.memory, { id: aaid("m"), kind: mem.kind, text: mem.text.trim() }] })); setMem({ ...mem, text: "" }); }}><Plus />Add</Button></div>
        </Panel>
        <Panel title="Notifications & escalation" description="In-app first; other channels need authorised connections and consent">
          {([["inApp", "In-app", BellRing, true], ["email", "Email (Gmail)", Mail, false], ["whatsapp", "WhatsApp Business", MessageCircle, false], ["phone", "Phone calls (critical only)", Phone, false]] as const).map(([k, l, I, ok]) => <div key={k} className="flex items-center gap-3 py-1.5 text-sm"><I className="size-4 text-muted-foreground" /><span className="flex-1">{l}{!ok && <span className="ml-2 text-xs text-muted-foreground">Connection required</span>}</span><Switch checked={!!s.channels[k]} disabled={!ok} onCheckedChange={(v) => set({ channels: { ...s.channels, [k]: v } })} aria-label={l} /></div>)}
          <div className="mt-3 grid gap-3 sm:grid-cols-4"><FormField label="Quiet from"><Input type="time" value={s.quietStart} onChange={(e) => set({ quietStart: e.target.value })} /></FormField><FormField label="Until"><Input type="time" value={s.quietEnd} onChange={(e) => set({ quietEnd: e.target.value })} /></FormField><FormField label="Max / day"><Input type="number" min={1} value={s.maxPerDay} onChange={(e) => set({ maxPerDay: Math.max(1, Number(e.target.value) || 1) })} /></FormField><FormField label="Escalate to"><NativeSelect label="Escalate to" value={s.escalation} onChange={(v) => set({ escalation: v })} options={["Agency Owner", "Marketing Manager", "Account Manager"]} /></FormField></div>
          <label className="mt-3 flex items-start gap-2 text-xs"><Switch checked={s.consent} onCheckedChange={(v) => set({ consent: v })} aria-label="Consent" />I consent to WhatsApp messages and calls once those services are connected. Nothing is sent today.</label>
          <p className="mt-2 text-xs text-muted-foreground">Message log, call log and delivery status: no external notifications sent.</p>
        </Panel>
<VoiceSettingsPanel />
        <Panel title="Data isolation"><ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground"><li>The assistant only receives clients the acting team member is assigned to; others are dropped before the request.</li><li>Agency finance, internal notes and knowledge-base content are excluded from client-facing drafts.</li><li>Conversations are saved privately per account; agency knowledge, memory and settings are stored in this browser in the demo.</li><li>Production must re-check membership and client access on the server for every request.</li></ul></Panel>
      </div>
    </div>
  );
}
