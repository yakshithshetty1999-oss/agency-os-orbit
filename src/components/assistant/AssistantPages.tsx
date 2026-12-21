import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import { Bot, FileUp, Lock, Plus, Trash2, Eye, RefreshCw, CheckCircle2, BellRing, Phone, MessageCircle, Mail, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { BrandGuard, Heading, Block, FormField, NativeSelect, Modal, DataTable, exportCsv } from "@/components/brand/ui";
import { totals } from "@/lib/brand/analytics";
import { PERIOD } from "@/lib/brand/data";
import { metrics, inr, fmtRoas, num } from "@/lib/format";
import { AI_PLAN_FEATURES, AGENTS, GOAL_METRICS, MODES, RULE_LABELS, currentMetric, formatMetric, goalProgress, isOverdue, type GoalMetric, type AiFeatures } from "@/lib/assistant/engine";
import { aid } from "@/lib/assistant/store";
import { useAssistant, TODAY } from "./useAssistant";
import { useStartConversation } from "./AssistantChat";
import { readKnowledgeFile } from "./knowledge";

const SAMPLE = <span className="rounded border border-dashed px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">Sample data</span>;

function Gate({ feature, children }: { feature: keyof AiFeatures; children: ReactNode }) {
  const a = useAssistant();
  if (a.features[feature]) return <>{children}</>;
  const plan = Object.values(AI_PLAN_FEATURES).find((p) => p[feature]);
  return (
    <EmptyState title="Not included in your current plan" hint={`This is available from ${plan?.label ?? "a higher plan"}. Plan limits are configurable demo settings — no charge is made.`} action={<Button asChild variant="outline"><Link to="/brand/ai-assistant/settings"><Lock />View assistant plans</Link></Button>} />
  );
}

export function AssistantHomePage() {
  const a = useAssistant();
  const start = useStartConversation();
  const w = a.b.workspace, t = totals(w.campaigns), m = metrics(t);
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const name = (a.account.profile?.display_name || w.profile.contact).split(" ")[0];
  const pending = w.approvals.filter((x) => x.status === "Pending");
  const openTasks = a.space.tasks.filter((x) => x.status === "Open");
  const revenueGoal = a.space.goals.find((g) => g.metric === "revenue");
  const has = w.campaigns.length > 0;
  const insights: { title: string; value: string; note: string; to: string }[] = [
    { title: "Marketing performance", value: has ? `${inr(t.revenue)} revenue` : "No data source connected", note: has ? `${inr(t.spend)} spend · ${t.purchases} purchases` : "Connect Meta Ads, Google Ads or Shopify", to: "/brand/ai-assistant/intelligence" },
    { title: "ROAS movement", value: has ? fmtRoas(m.roas) : "—", note: has ? `vs ${fmtRoas((t.revenue * 0.92) / (t.spend * 0.875 || 1))} sample previous period` : "Data source not connected", to: "/brand/ai-assistant/intelligence" },
    { title: "Revenue milestone", value: revenueGoal && has ? `${goalProgress("revenue", t.revenue, revenueGoal.target).pct}% of ${inr(revenueGoal.target, { compact: true })}` : "No revenue goal", note: "Goal progress is an estimate", to: "/brand/ai-assistant/goals" },
    { title: "Budget consumption", value: a.financeAllowed && w.profile.budget ? `${Math.round((t.spend / w.profile.budget) * 100)}% used` : a.financeAllowed ? "No budget set" : "Finance access required", note: a.financeAllowed ? `${inr(t.spend)} of ${inr(w.profile.budget)}` : "Restricted for your role", to: "/brand/marketing/budget" },
    { title: "Campaign alerts", value: `${a.alerts.length} active`, note: a.alerts[0]?.title ?? "Nothing needs attention", to: "/brand/ai-assistant/alerts" },
    { title: "Pending approvals", value: `${pending.length}`, note: pending[0]?.title ?? "You're all caught up", to: "/brand/approvals" },
    { title: "Upcoming tasks", value: `${openTasks.length} open`, note: openTasks[0] ? `${openTasks[0].title} · ${openTasks[0].due}` : "No open tasks", to: "/brand/ai-assistant/tasks" },
    { title: "Goals progress", value: `${a.space.goals.filter((g) => goalProgress(g.metric, currentMetric(w, g.metric, g.manualCurrent), g.target).status !== "At risk").length}/${a.space.goals.length} on track`, note: "Based on sample data", to: "/brand/ai-assistant/goals" },
  ];
  const quick = ["Generate my Meta Ads report for the last 30 days.", "Analyse my marketing performance.", "Compare the last 7 days with the previous 7 days.", "Is my marketing budget being utilised effectively?", "What approvals are pending?"];
  return (
    <BrandGuard permission="ai">
      <div className="mb-6 rounded-lg border bg-card p-5">
        <p className="text-xs text-muted-foreground">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {w.profile.name}</p>
        <h1 className="mt-1 text-2xl font-semibold">{greet}, {name}.</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">I've reviewed your marketing activity. Here are the important things happening in your business. {SAMPLE}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {quick.map((q, i) => <Button key={q} size="sm" variant={i === 0 ? "default" : "outline"} onClick={() => void start(q)}>{["Generate Meta Ads report", "Analyse performance", "Compare last 7 days", "Check marketing budget", "Review pending approvals"][i]}</Button>)}
          <Button size="sm" variant="outline" asChild><Link to="/brand/ai-assistant/tasks">Create a task</Link></Button>
          <Button size="sm" variant="outline" onClick={() => void start("Draft a message asking my agency about the CPA increase.")}>Draft agency message</Button>
          <Button size="sm" variant="outline" onClick={() => void start("Are we achieving our business goals?")}>Review business goals</Button>
        </div>
        {!a.account.user && <p className="mt-3 text-xs text-muted-foreground">Sign in to chat — conversations are saved privately to your account.</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {insights.map((x) => (
          <Link key={x.title} to={x.to} className="rounded-lg border bg-card p-4 transition-colors hover:border-primary/50">
            <p className="text-xs font-medium text-muted-foreground">{x.title}</p>
            <p className="mt-1.5 text-lg font-semibold">{x.value}</p>
            <p className="mt-1 truncate text-xs text-muted-foreground">{x.note}</p>
          </Link>
        ))}
      </div>
      <Block title="Recent assistant activity" subtitle="Answers, actions and results recorded for this workspace" className="mt-6" action={<Button size="sm" variant="ghost" asChild><Link to="/brand/ai-assistant/history">View all</Link></Button>}>
        {a.space.log.length === 0 ? <p className="text-sm text-muted-foreground">No assistant activity yet. Ask a question to get started.</p> : (
          <ul className="divide-y text-sm">{a.space.log.slice(0, 8).map((l) => <li key={l.id} className="flex flex-wrap items-center gap-2 py-2"><StatusBadge status={l.status} /><span className="font-medium">{l.action}</span><span className="min-w-0 flex-1 truncate text-muted-foreground">{l.detail}</span><span className="text-xs text-muted-foreground">{new Date(l.at).toLocaleString("en-IN")}</span></li>)}</ul>
        )}
      </Block>
    </BrandGuard>
  );
}

export function IntelligencePage() {
  const a = useAssistant();
  const start = useStartConversation();
  const nav = useNavigate({ from: "/brand/ai-assistant/intelligence" });
  const reportParam = useSearch({ from: "/brand/ai-assistant/intelligence" }).report;
  const w = a.b.workspace, t = totals(w.campaigns), m = metrics(t);
  const [platform, setPlatform] = useState("All platforms");
  const [liveReportOpen, setLiveReportOpen] = useState(reportParam === "live");
  const [selectedMetric, setSelectedMetric] = useState<string | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const liveReportButton = <Button size="sm" variant="destructive" onClick={() => setLiveReportOpen(true)}><RefreshCw />Pull live report</Button>;
  const closeLiveReport = (open: boolean) => {
    setLiveReportOpen(open);
    if (!open && reportParam === "live") void nav({ to: "/brand/ai-assistant/intelligence", search: {}, replace: true });
  };
  useEffect(() => { if (reportParam === "live") setLiveReportOpen(true); }, [reportParam]);
  const liveReportDialog = (
    <Modal open={liveReportOpen} onOpenChange={closeLiveReport} title="Pull live report" description="Live reporting is not connected for this workspace.">
      <p className="text-sm text-muted-foreground">Meta Ads, Google Ads, GA4 and Shopify are not connected. No live report has been pulled; existing reports use sample data.</p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => closeLiveReport(false)}>Close</Button>
        <Button asChild><Link to="/brand/settings/integrations">Open Integrations</Link></Button>
      </div>
    </Modal>
  );
  const platforms = ["All platforms", ...new Set(w.campaigns.map((c) => c.platform))];
  const rows = w.campaigns.filter((c) => platform === "All platforms" || c.platform === platform);
  const campaignDetails = <DataTable rows={w.campaigns} columns={[{ key: "name", label: "Campaign", value: (c) => c.name }, { key: "platform", label: "Platform", value: (c) => c.platform }, { key: "spend", label: "Spend", value: (c) => c.spend, render: (c) => inr(c.spend) }, { key: "revenue", label: "Attributed revenue", value: (c) => c.revenue, render: (c) => inr(c.revenue) }, { key: "purchases", label: "Purchases", value: (c) => c.purchases }, { key: "roas", label: "ROAS", value: (c) => metrics(c).roas, render: (c) => fmtRoas(metrics(c).roas) }]} />;
  const campaign = w.campaigns.find((c) => c.id === selectedCampaign);
  const kpis: [string, string, string][] = [
    ["Ad spend", inr(t.spend), "Total advertising spend in the period."],
    ["Revenue (attributed)", inr(t.revenue), "Revenue platforms attribute to ads — not store revenue."],
    ["ROAS", fmtRoas(m.roas), "Attributed revenue ÷ ad spend."],
    ["CAC", inr(t.newCustomers ? t.spend / t.newCustomers : 0), "Ad spend ÷ new customers."],
    ["CPA", inr(m.cpa), "Ad spend ÷ purchases."],
    ["AOV", inr(m.aov), "Revenue ÷ purchases."],
    ["CPC", inr(m.cpc), "Spend ÷ clicks."],
    ["CPM", inr(m.cpm), "Cost per 1,000 impressions."],
    ["CTR", `${m.ctr.toFixed(2)}%`, "Clicks ÷ impressions."],
    ["Conversion rate", `${t.visits ? ((t.purchases / t.visits) * 100).toFixed(2) : 0}%`, "Purchases ÷ website visits."],
    ["Impressions", num(t.impressions), "Times ads were shown."],
    ["Reach", num(t.reach), "Unique people reached."],
    ["Purchases", num(t.purchases), "Attributed purchases."],
    ["Add to cart", num(t.atc), "Add-to-cart events."],
    ["Initiate checkout", num(t.checkout), "Checkouts started."],
    ["LTV", "Not available", "Needs reliable customer data from Shopify — not connected."],
  ];
  const funnel = [["Impressions", t.impressions], ["Clicks", t.clicks], ["Visits", t.visits], ["Add to cart", t.atc], ["Checkout", t.checkout], ["Purchase", t.purchases]] as const;
  const report = (p: string) => {
    const list = w.campaigns.filter((c) => p === "All" || c.platform.includes(p));
    if (!list.length) { toast.error("No campaigns for that platform."); return; }
    exportCsv(`${w.profile.name}-${p}-report-sample`, list.map((c) => { const cm = metrics(c); return { campaign: c.name, platform: c.platform, spend: c.spend, revenue: c.revenue, roas: cm.roas.toFixed(2), purchases: c.purchases, cpa: Math.round(cm.cpa), ctr: cm.ctr.toFixed(2), data: "sample", period: PERIOD.label }; }));
    a.log("Report generated", "Low", "Succeeded", `${p} report (sample data) downloaded`);
  };
  if (!w.campaigns.length) return <BrandGuard permission="ai"><Heading title="Performance Intelligence" description="Reporting and Marketing Analyst agents." actions={liveReportButton} /><EmptyState title="No marketing data source connected" hint="Connect Meta Ads, Google Ads, GA4 or Shopify to analyse performance. Nothing is invented without data." action={<Button asChild><Link to="/brand/settings/integrations">Open Integrations</Link></Button>} />{liveReportDialog}</BrandGuard>;
  return (
    <BrandGuard permission="ai">
      <Heading eyebrow="AI Assistant" title="Performance Intelligence" description={`Reporting and Marketing Analyst agents · ${PERIOD.label} · last live sync: never`} actions={<>{liveReportButton}{SAMPLE}<Button size="sm" variant="outline" onClick={() => report("Meta")}>Meta Ads report</Button><Button size="sm" variant="outline" onClick={() => report("Google")}>Google Ads report</Button><Button size="sm" onClick={() => report("All")}>Full report (CSV)</Button></>} />
      {liveReportDialog}
      <Modal open={!!selectedMetric} onOpenChange={(open) => { if (!open) setSelectedMetric(null); }} title={selectedMetric ?? "Metric details"} description="Sample data · current brand workspace">
        <p className="text-sm text-muted-foreground">{kpis.find(([label]) => label === selectedMetric)?.[2]}</p>
        {selectedMetric === "LTV" ? <p className="text-sm">Customer lifetime value is unavailable until a reliable customer data source is connected.</p> : campaignDetails}
      </Modal>
      <Modal open={!!campaign} onOpenChange={(open) => { if (!open) setSelectedCampaign(null); }} title={campaign?.name ?? "Campaign"} description="Sample campaign data">
        {campaign && <dl className="grid grid-cols-2 gap-4 text-sm">{[["Platform", campaign.platform], ["Spend", inr(campaign.spend)], ["Attributed revenue", inr(campaign.revenue)], ["Purchases", num(campaign.purchases)], ["ROAS", fmtRoas(metrics(campaign).roas)], ["CPA", inr(metrics(campaign).cpa)], ["CTR", `${metrics(campaign).ctr.toFixed(2)}%`], ["Status", campaign.status]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1">{value}</dd></div>)}</dl>}
      </Modal>
      <div className="mb-4 rounded-lg border border-dashed bg-card p-3 text-xs text-muted-foreground">Meta Ads, Google Ads, GA4 and Shopify are not connected. Figures below are illustrative sample data; revenue is platform-attributed, not store revenue. <Link to="/brand/settings/integrations" className="text-primary underline">Manage integrations</Link></div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map(([k, v, d]) => <Button key={k} variant="ghost" aria-label={`Open ${k}`} className="h-auto flex-col items-start whitespace-normal rounded-lg border bg-card p-3 text-left" onClick={() => setSelectedMetric(k)}><span className="text-xs text-muted-foreground">{k}</span><span className="mt-1 text-lg font-semibold tabular-nums">{v}</span><span className="mt-0.5 line-clamp-1 text-[10px] text-muted-foreground">{d}</span></Button>)}
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-[1fr_360px]">
        <Block title="Campaign analysis" subtitle="Flags are rule-based on sample data" action={<NativeSelect label="Platform" value={platform} onChange={setPlatform} options={platforms} />}>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Campaign</th><th>Spend</th><th>ROAS</th><th>CPA</th><th>CTR</th><th>Signal</th><th /></tr></thead>
            <tbody className="divide-y">{rows.map((c) => { const cm = metrics(c); const sig = cm.roas < m.roas ? "Below average ROAS" : cm.ctr < 1 ? "Low CTR" : "Healthy"; return <tr key={c.id}><td className="py-2 pr-2"><Button variant="link" className="h-auto whitespace-normal p-0 text-left" onClick={() => setSelectedCampaign(c.id)}>{c.name}</Button><p className="text-xs text-muted-foreground">{c.platform}</p></td><td>{inr(c.spend)}</td><td>{fmtRoas(cm.roas)}</td><td>{inr(cm.cpa)}</td><td>{cm.ctr.toFixed(2)}%</td><td><StatusBadge status={sig} /></td><td><Button size="sm" variant="ghost" onClick={() => void start(`Analyse the campaign "${c.name}" and tell me what to do next.`)}><Bot />Ask</Button></td></tr>; })}</tbody></table></div>
        </Block>
        <Block title="Conversion funnel" subtitle="Drop-off between each stage">
          <ul className="space-y-2 text-sm">{funnel.map(([k, v], i) => { const prev = funnel[i - 1]?.[1] ?? v; return <li key={k}><Button variant="ghost" className="h-auto w-full justify-between px-0" aria-label={`Open funnel ${k}`} onClick={() => setSelectedMetric(k)}><span>{k}</span><span className="tabular-nums">{num(v)}{i > 0 && <span className="ml-2 text-xs text-muted-foreground">{prev ? ((v / prev) * 100).toFixed(1) : 0}%</span>}</span></Button><Progress value={funnel[0][1] ? Math.round(Math.max(2, (Math.log10(v + 1) / Math.log10(funnel[0][1] + 1)) * 100)) : 0} className="mt-1 h-1.5" /></li>; })}</ul>
          <Button size="sm" variant="outline" className="mt-4 w-full" onClick={() => void start("Where are we losing potential customers in the funnel?")}>Investigate drop-offs</Button>
        </Block>
      </div>
      <Block title="Ask the Marketing Analyst" className="mt-4">
        <div className="flex flex-wrap gap-2">{["Why is my ROAS decreasing?", "Is my CPA increasing?", "Which creatives need to be refreshed?", "Which campaigns are wasting my budget?", "What should I improve this week?"].map((p) => <Button key={p} size="sm" variant="outline" onClick={() => void start(p)}>{p}</Button>)}</div>
      </Block>
    </BrandGuard>
  );
}

const DOC_CATEGORIES = ["Brand guidelines", "Marketing strategy", "Product catalogue", "Business report", "SOP", "Campaign strategy", "Creative framework", "Customer research", "Meeting notes", "Ebook", "Other"];
export function KnowledgePage() {
  const a = useAssistant();
  const fileRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState("Brand guidelines");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All categories");
  const [preview, setPreview] = useState<string | null>(null);
  const [replaceId, setReplaceId] = useState<string | null>(null);
  const docs = a.space.docs.filter((d) => (filter === "All categories" || d.category === filter) && (d.name.toLowerCase().includes(q.toLowerCase()) || d.text.toLowerCase().includes(q.toLowerCase())));
  const doc = a.space.docs.find((d) => d.id === preview);
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    for (const f of Array.from(files)) {
      const d = await readKnowledgeFile(f, category);
      a.mutate((s) => ({ ...s, docs: replaceId ? s.docs.map((x) => (x.id === replaceId ? { ...d, id: x.id, category: x.category } : x)) : [d, ...s.docs], usage: { ...s.usage, docs: s.usage.docs + 1 } }));
      a.log(replaceId ? "Document replaced" : "Document uploaded", "Low", "Succeeded", `${f.name} · ${d.status}`);
    }
    setReplaceId(null);
    toast.success("Knowledge base updated");
  };
  return (
    <BrandGuard permission="ai">
      <Heading eyebrow="AI Assistant" title="Knowledge Base" description="Private brand documents the assistant cites in its answers. Never shared with agencies." actions={<><NativeSelect label="Category for new uploads" value={category} onChange={setCategory} options={DOC_CATEGORIES} /><Button onClick={() => fileRef.current?.click()} disabled={!a.features.knowledge}><FileUp />Upload</Button></>} />
      <input ref={fileRef} type="file" multiple hidden accept=".txt,.md,.csv,.json,.pdf,.docx" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
      <Gate feature="knowledge">
        <div className="mb-4 rounded-lg border border-dashed bg-card p-3 text-xs text-muted-foreground">Text files (.txt, .md, .csv, .json) are searchable right away. PDF and DOCX files are stored, but text extraction isn't connected yet. This demo keeps documents in this browser and uses keyword search; production uses private embeddings per brand.</div>
        <div className="mb-3 flex flex-wrap gap-2"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search documents and content" className="max-w-xs" aria-label="Search documents" /><NativeSelect label="Filter category" value={filter} onChange={setFilter} options={["All categories", ...DOC_CATEGORIES]} /></div>
        {docs.length === 0 ? <EmptyState title="No documents" hint="Upload brand guidelines, product sheets or strategies to ground the assistant's answers." /> : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{docs.map((d) => (
            <div key={d.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-start justify-between gap-2"><p className="min-w-0 break-words text-sm font-medium">{d.name}</p><StatusBadge status={d.status === "Ready" ? "Ready" : "Pending"} /></div>
              <p className="mt-1 text-xs text-muted-foreground">{d.category} · {(d.size / 1024).toFixed(1)} KB · {new Date(d.uploadedAt).toLocaleDateString("en-IN")}</p>
              {d.status !== "Ready" && <p className="mt-1 text-xs text-muted-foreground">Text extraction not connected for this file type.</p>}
              <div className="mt-3 flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => setPreview(d.id)} disabled={!d.text}><Eye />Preview</Button>
                <Button size="sm" variant="ghost" onClick={() => { setReplaceId(d.id); fileRef.current?.click(); }}><RefreshCw />Replace</Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { a.mutate((s) => ({ ...s, docs: s.docs.filter((x) => x.id !== d.id) })); a.log("Document deleted", "Low", "Succeeded", d.name); }}><Trash2 />Delete</Button>
              </div>
            </div>
          ))}</div>
        )}
      </Gate>
      <Modal open={!!doc} onOpenChange={(o) => !o && setPreview(null)} title={doc?.name ?? ""} description={doc?.category ?? ""}><pre className="max-h-[60dvh] overflow-auto whitespace-pre-wrap rounded-md bg-secondary p-3 text-xs">{doc?.text}</pre></Modal>
    </BrandGuard>
  );
}

export function TasksPage() {
  const a = useAssistant();
  const team = a.b.workspace.team.filter((p) => p.status === "Active");
  const [form, setForm] = useState({ title: "", assignee: team[0]?.name ?? "", due: "", recurring: "None", reminder: false });
  const [filter, setFilter] = useState("Open");
  const [err, setErr] = useState("");
  const list = a.space.tasks.filter((t) => filter === "All" || (filter === "Overdue" ? t.status === "Open" && t.due && t.due < TODAY : t.status === filter));
  const add = () => {
    if (form.title.trim().length < 3) return setErr("Enter a task title (3+ characters).");
    if (!form.due) return setErr("Choose a due date.");
    if (!team.some((p) => p.name === form.assignee)) return setErr("Assign to an active workspace member.");
    setErr("");
    a.mutate((s) => ({ ...s, tasks: [{ id: aid("task"), ...form, title: form.title.trim(), status: "Open", source: "Manual", createdAt: new Date().toISOString() }, ...s.tasks] }));
    a.log("Create task", "Medium", "Succeeded", `${form.title} → ${form.assignee}`);
    setForm({ ...form, title: "", due: "" });
    toast.success("Task created");
  };
  return (
    <BrandGuard permission="ai">
      <Heading eyebrow="AI Assistant" title="Tasks & Workflows" description="Tasks and reminders created by you or confirmed from assistant suggestions." actions={<NativeSelect label="Filter tasks" value={filter} onChange={setFilter} options={["Open", "Overdue", "Done", "All"]} />} />
      <Gate feature="tasks">
        <Block title="New task" className="mb-4">
          <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end">
            <FormField label="Task"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Review new ad creatives" /></FormField>
            <FormField label="Assignee"><NativeSelect label="Assignee" value={form.assignee} onChange={(v) => setForm({ ...form, assignee: v })} options={team.map((p) => p.name)} /></FormField>
            <FormField label="Due"><Input type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></FormField>
            <FormField label="Repeat"><NativeSelect label="Repeat" value={form.recurring} onChange={(v) => setForm({ ...form, recurring: v })} options={["None", "Daily", "Weekly", "Monthly"]} /></FormField>
            <Button onClick={add}><Plus />Add</Button>
          </div>
          <label className="mt-3 flex items-center gap-2 text-xs"><Switch checked={form.reminder} onCheckedChange={(v) => setForm({ ...form, reminder: v })} />In-app reminder on the due date</label>
          {err && <p className="mt-2 text-xs text-destructive">{err}</p>}
        </Block>
        {list.length === 0 ? <EmptyState title="No tasks here" hint="Ask the assistant to create one, or add it above." /> : (
          <div className="divide-y rounded-lg border bg-card">{list.map((t) => { const late = t.status === "Open" && t.due && t.due < TODAY; return (
            <div key={t.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
              <button aria-label={t.status === "Done" ? "Reopen task" : "Mark task done"} onClick={() => { a.mutate((s) => ({ ...s, tasks: s.tasks.map((x) => (x.id === t.id ? { ...x, status: x.status === "Done" ? "Open" : "Done" } : x)) })); a.log(t.status === "Done" ? "Task reopened" : "Task completed", "Low", "Succeeded", t.title); }}><CheckCircle2 className={t.status === "Done" ? "size-5 text-success" : "size-5 text-muted-foreground"} /></button>
              <div className="min-w-0 flex-1"><p className={t.status === "Done" ? "text-muted-foreground line-through" : "font-medium"}>{t.title}</p><p className="text-xs text-muted-foreground">{t.assignee} · due {t.due || "—"}{t.recurring !== "None" ? ` · repeats ${t.recurring.toLowerCase()}` : ""}{t.reminder ? " · reminder on" : ""}</p></div>
              {late && <StatusBadge status="Overdue" />}<StatusBadge status={t.source} />
              <Button size="icon" variant="ghost" aria-label="Delete task" onClick={() => a.mutate((s) => ({ ...s, tasks: s.tasks.filter((x) => x.id !== t.id) }))}><Trash2 /></Button>
            </div>); })}</div>
        )}
      </Gate>
    </BrandGuard>
  );
}

const METRIC_LABEL: Record<GoalMetric, string> = { revenue: "Monthly revenue (₹)", spend: "Monthly ad budget (₹, stay under)", roas: "ROAS (x)", cac: "CAC (₹, stay under)", purchases: "Customer acquisitions", visits: "Website traffic", conversion: "Conversion rate (%)", custom: "Custom (enter progress manually)" };
export function GoalsPage() {
  const a = useAssistant();
  const start = useStartConversation();
  const w = a.b.workspace;
  const [form, setForm] = useState({ label: "", metric: "revenue" as GoalMetric, target: "", manualCurrent: "" });
  const add = () => {
    const target = Number(form.target);
    if (!form.label.trim() || !(target > 0)) { toast.error("Enter a goal name and a positive target."); return; }
    a.mutate((s) => ({ ...s, goals: [...s.goals, { id: aid("goal"), label: form.label.trim(), metric: form.metric, target, manualCurrent: Number(form.manualCurrent) || 0 }] }));
    a.log("Goal created", "Low", "Succeeded", form.label);
    setForm({ label: "", metric: "revenue", target: "", manualCurrent: "" });
  };
  return (
    <BrandGuard permission="ai">
      <Heading eyebrow="AI Assistant" title="Goals & Milestones" description="Progress is measured against sample data. Projections are estimates, not guaranteed outcomes." actions={<Button size="sm" onClick={() => void start("Am I achieving my business goals? What is the next realistic milestone?")}><Bot />Review goals with assistant</Button>} />
      <Gate feature="goals">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {a.space.goals.map((g) => { const cur = currentMetric(w, g.metric, g.manualCurrent); const p = goalProgress(g.metric, cur, g.target); return (
            <div key={g.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-start justify-between gap-2"><div><p className="text-sm font-medium">{g.label}</p><p className="text-xs text-muted-foreground">{METRIC_LABEL[g.metric]}</p></div><StatusBadge status={p.status} /></div>
              <p className="mt-3 text-xl font-semibold tabular-nums">{formatMetric(g.metric, cur)} <span className="text-sm font-normal text-muted-foreground">/ {formatMetric(g.metric, g.target)}</span></p>
              <Progress value={p.pct} className="mt-2 h-2" />
              <p className="mt-2 text-xs text-muted-foreground">{p.pct}% of target{p.status === "At risk" && p.gap > 0 ? ` · gap ${formatMetric(g.metric, p.gap)}` : ""}{g.metric === "custom" ? " · manual" : " · sample data"}</p>
              <div className="mt-3 flex gap-1">
                {g.metric === "custom" && <Input type="number" aria-label="Update progress" className="h-8 w-28" defaultValue={g.manualCurrent} onBlur={(e) => a.mutate((s) => ({ ...s, goals: s.goals.map((x) => (x.id === g.id ? { ...x, manualCurrent: Number(e.target.value) || 0 } : x)) }))} />}
                <Button size="sm" variant="ghost" onClick={() => void start(`Explain my progress on "${g.label}" and suggest actions to reach it.`)}>Ask</Button>
                <Button size="sm" variant="ghost" className="ml-auto text-destructive" aria-label="Delete goal" onClick={() => a.mutate((s) => ({ ...s, goals: s.goals.filter((x) => x.id !== g.id) }))}><Trash2 /></Button>
              </div>
            </div>); })}
        </div>
        <Block title="Add a goal" className="mt-4">
          <div className="grid gap-3 md:grid-cols-[2fr_2fr_1fr_1fr_auto] md:items-end">
            <FormField label="Name"><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="December revenue" /></FormField>
            <FormField label="Metric"><NativeSelect label="Metric" value={form.metric} onChange={(v) => setForm({ ...form, metric: v as GoalMetric })} options={GOAL_METRICS} /></FormField>
            <FormField label="Target"><Input type="number" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} /></FormField>
            <FormField label="Current (custom only)"><Input type="number" value={form.manualCurrent} disabled={form.metric !== "custom"} onChange={(e) => setForm({ ...form, manualCurrent: e.target.value })} /></FormField>
            <Button onClick={add}><Plus />Add goal</Button>
          </div>
        </Block>
      </Gate>
    </BrandGuard>
  );
}

export function AlertsPage() {
  const a = useAssistant();
  const start = useStartConversation();
  const all = useMemo(() => a.alerts, [a.alerts]);
  return (
    <BrandGuard permission="ai">
      <Heading eyebrow="AI Assistant" title="Alerts & Monitoring" description={`Rule-based checks on ${a.b.workspace.profile.name} data · detected ${new Date().toLocaleString("en-IN")} · sample data`} />
      <Gate feature="monitoring">
        <div className="space-y-3">
          {all.length === 0 && <EmptyState title="No active alerts" hint="Nothing crossed your thresholds. Alerts only fire when there is enough data." />}
          {all.map((x) => { const st = a.space.alertStatus[x.id]; return (
            <div key={x.id} className="rounded-lg border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2"><StatusBadge status={x.severity} /><p className="text-sm font-semibold">{x.title}</p>{st && <StatusBadge status={st} />}<span className="ml-auto text-xs text-muted-foreground">{x.entity}</span></div>
              <dl className="mt-2 grid gap-1 text-xs sm:grid-cols-3"><div><dt className="text-muted-foreground">Evidence</dt><dd>{x.evidence}</dd></div><div><dt className="text-muted-foreground">Impact</dt><dd>{x.impact}</dd></div><div><dt className="text-muted-foreground">Suggested action</dt><dd>{x.action}</dd></div></dl>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" asChild><Link to={x.link}>Open</Link></Button>
                <Button size="sm" variant="outline" onClick={() => void start(`${x.title}: ${x.evidence} What should I do?`)}><Bot />Ask assistant</Button>
                <Button size="sm" variant="ghost" disabled={!!st} onClick={() => { a.mutate((s) => ({ ...s, alertStatus: { ...s.alertStatus, [x.id]: "Acknowledged" } })); a.log("Alert acknowledged", "Low", "Succeeded", x.title); }}>Acknowledge</Button>
                <Button size="sm" variant="ghost" onClick={() => { a.mutate((s) => ({ ...s, alertStatus: { ...s.alertStatus, [x.id]: "Resolved" } })); a.log("Alert resolved", "Low", "Succeeded", x.title); }}>Resolve</Button>
              </div>
            </div>); })}
          {Object.keys(a.space.alertStatus).length > 0 && <Button size="sm" variant="ghost" onClick={() => a.mutate((s) => ({ ...s, alertStatus: {} }))}>Reopen resolved alerts</Button>}
        </div>
        <Block title="Thresholds" subtitle="Alerts fire only when a rule is enabled and enough data exists" className="mt-6">
          <div className="divide-y">{a.space.rules.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
              <Switch checked={r.enabled} onCheckedChange={(v) => a.mutate((s) => ({ ...s, rules: s.rules.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)) }))} aria-label={`Enable ${RULE_LABELS[r.kind]}`} />
              <span className="flex-1">{RULE_LABELS[r.kind]}</span>
              <Input type="number" step="0.1" className="h-8 w-28" value={r.threshold} aria-label={`${RULE_LABELS[r.kind]} threshold`} onChange={(e) => a.mutate((s) => ({ ...s, rules: s.rules.map((x) => (x.id === r.id ? { ...x, threshold: Number(e.target.value) || 0 } : x)) }))} />
            </div>))}</div>
        </Block>
      </Gate>
    </BrandGuard>
  );
}

export function HistoryPage() {
  const a = useAssistant();
  const [q, setQ] = useState(""), [status, setStatus] = useState("All");
  const rows = a.space.log.filter((l) => (status === "All" || l.status === status) && `${l.action} ${l.detail}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <BrandGuard permission="ai">
      <Heading eyebrow="AI Assistant" title="Assistant History" description="Audit log of assistant answers, confirmed actions and their outcomes for this workspace." actions={<Button size="sm" variant="outline" disabled={!rows.length} onClick={() => exportCsv("assistant-audit-log", rows.map(({ id: _id, ...r }) => r))}>Export CSV</Button>} />
      <div className="mb-3 flex flex-wrap gap-2"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search history" className="max-w-xs" aria-label="Search history" /><NativeSelect label="Status" value={status} onChange={setStatus} options={["All", "Succeeded", "Failed", "Cancelled"]} /><Button size="sm" variant="ghost" asChild><Link to="/brand/ai-assistant/chat">Conversations</Link></Button></div>
      {rows.length === 0 ? <EmptyState title="No history yet" hint="Assistant answers and confirmed actions appear here." /> : (
        <div className="overflow-x-auto rounded-lg border bg-card"><table className="w-full text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="px-4 py-2">When</th><th>Who</th><th>Action</th><th>Risk</th><th>Result</th><th>Detail</th></tr></thead>
          <tbody className="divide-y">{rows.map((l) => <tr key={l.id}><td className="whitespace-nowrap px-4 py-2 text-xs">{new Date(l.at).toLocaleString("en-IN")}</td><td className="text-xs">{l.actor}</td><td className="font-medium">{l.action}</td><td><StatusBadge status={`${l.risk} risk`} /></td><td><StatusBadge status={l.status} /></td><td className="max-w-md truncate pr-4 text-xs text-muted-foreground">{l.detail}</td></tr>)}</tbody></table></div>
      )}
    </BrandGuard>
  );
}

export function AssistantSettingsPage() {
  const a = useAssistant();
  const st = a.space.settings;
  const set = (patch: Partial<typeof st>) => a.mutate((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const [mem, setMem] = useState({ kind: "Business goal", text: "" });
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const featureRows: [keyof AiFeatures, string][] = [["monthlyMessages", "AI messages / month"], ["communication", "Communication drafting"], ["deepAnalysis", "Advanced campaign analysis"], ["tasks", "Task management"], ["goals", "Goal intelligence"], ["knowledge", "Private knowledge base"], ["monitoring", "Proactive monitoring"]];
  return (
    <BrandGuard permission="ai">
      <Heading eyebrow="AI Assistant" title="Assistant Settings" description="Operating modes, memory, notifications and plan access for this workspace." />
      <div className="grid gap-4 xl:grid-cols-2">
        <Block title="Operating modes" subtitle="Every action needs your confirmation; high-risk actions need typed confirmation">
          {MODES.map((m) => <label key={m} className="flex items-center justify-between py-1.5 text-sm"><span>{m}<span className="ml-2 text-xs text-muted-foreground">{{ Ask: "Answer questions", Analyse: "Analyse performance", Manage: "Tasks, reminders, meetings", Communicate: "Draft and post agency messages", Execute: "Approvals inside Brand OS" }[m]}</span></span><Switch checked={st.modes[m]} disabled={m === "Ask"} onCheckedChange={(v) => set({ modes: { ...st.modes, [m]: v } })} aria-label={`${m} mode`} /></label>)}
          <p className="mt-2 text-xs text-muted-foreground">Agents behind one assistant: {AGENTS.join(" · ")}.</p>
        </Block>
        <Block title="Plan & usage" subtitle="Configurable limits — no charge is made in this demo">
          <p className="text-sm">Workspace plan: <b>{AI_PLAN_FEATURES[a.b.workspace.plan]?.label ?? a.b.workspace.plan}</b> · AI access: <b>{a.features.label}</b></p>
          <p className="mt-1 text-xs text-muted-foreground">{a.used} AI messages used this month{a.remaining !== null ? ` · ${a.remaining} left` : " · no limit"} · {a.space.usage.docs} documents processed · 0 WhatsApp messages · 0 calls</p>
          <label className="mt-3 flex items-center justify-between rounded-md border p-3 text-sm"><span>Personal AI Assistant add-on <span className="block text-xs text-muted-foreground">Demo toggle; real billing is not connected</span></span><Switch checked={st.premiumAddon} onCheckedChange={(v) => { set({ premiumAddon: v }); a.log("Assistant plan changed", "Medium", "Succeeded", v ? "Premium add-on enabled (demo)" : "Premium add-on disabled (demo)"); }} aria-label="Personal AI Assistant add-on" /></label>
          <div className="mt-3 overflow-x-auto"><table className="w-full text-xs"><thead><tr className="text-left text-muted-foreground"><th className="py-1">Feature</th>{Object.values(AI_PLAN_FEATURES).map((p) => <th key={p.label}>{p.label}</th>)}</tr></thead>
            <tbody>{featureRows.map(([k, label]) => <tr key={k} className="border-t"><td className="py-1.5">{label}</td>{Object.values(AI_PLAN_FEATURES).map((p) => <td key={p.label}>{k === "monthlyMessages" ? (p.monthlyMessages ?? "Unlimited") : p[k] ? "✓" : "—"}</td>)}</tr>)}</tbody></table></div>
          <Button size="sm" variant="outline" className="mt-3" asChild><Link to="/brand/settings/subscription">Manage subscription</Link></Button>
        </Block>
        <Block title="Assistant memory" subtitle="Long-term preferences — kept separate from live data and never treated as current performance">
          <ul className="divide-y text-sm">{a.space.memory.map((m) => <li key={m.id} className="flex items-start gap-2 py-2"><StatusBadge status={m.kind} />{editing === m.id ? <Textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={2} className="flex-1" /> : <span className="flex-1">{m.text}</span>}
            {editing === m.id ? <Button size="sm" onClick={() => { a.mutate((s) => ({ ...s, memory: s.memory.map((x) => (x.id === m.id ? { ...x, text: editText } : x)) })); setEditing(null); }}>Save</Button> : <Button size="sm" variant="ghost" onClick={() => { setEditing(m.id); setEditText(m.text); }}>Edit</Button>}
            <Button size="icon" variant="ghost" aria-label="Delete memory" onClick={() => a.mutate((s) => ({ ...s, memory: s.memory.filter((x) => x.id !== m.id) }))}><Trash2 /></Button></li>)}</ul>
          <div className="mt-3 flex flex-wrap gap-2"><NativeSelect label="Memory type" value={mem.kind} onChange={(v) => setMem({ ...mem, kind: v })} options={["Business goal", "Product", "Reporting preference", "Communication preference", "Approved workflow", "Important decision"]} /><Input value={mem.text} onChange={(e) => setMem({ ...mem, text: e.target.value })} placeholder="e.g. Prefer WhatsApp-style short summaries" className="min-w-0 flex-1" /><Button size="sm" disabled={!mem.text.trim()} onClick={() => { a.mutate((s) => ({ ...s, memory: [...s.memory, { id: aid("mem"), kind: mem.kind, text: mem.text.trim() }] })); setMem({ ...mem, text: "" }); }}><Plus />Add</Button></div>
        </Block>
        <Block title="Notifications" subtitle="In-app first; other channels need an authorised connection and your consent">
          {[["inApp", "In-app notifications", BellRing, true], ["email", "Email (Gmail)", Mail, false], ["whatsapp", "WhatsApp Business", MessageCircle, false], ["phone", "Phone call alerts (critical only)", Phone, false]].map(([k, label, Icon, available]) => { const I = Icon as typeof BellRing; return (
            <div key={k as string} className="flex items-center gap-3 py-1.5 text-sm"><I className="size-4 text-muted-foreground" /><span className="flex-1">{label as string}{!available && <span className="ml-2 text-xs text-muted-foreground">Connection required</span>}</span><Switch checked={!!st.channels[k as string]} disabled={!available} onCheckedChange={(v) => set({ channels: { ...st.channels, [k as string]: v } })} aria-label={label as string} /></div>); })}
          <div className="mt-3 grid gap-3 sm:grid-cols-3"><FormField label="Quiet hours from"><Input type="time" value={st.quietStart} onChange={(e) => set({ quietStart: e.target.value })} /></FormField><FormField label="Until"><Input type="time" value={st.quietEnd} onChange={(e) => set({ quietEnd: e.target.value })} /></FormField><FormField label="Max alerts per day"><Input type="number" min={1} value={st.maxPerDay} onChange={(e) => set({ maxPerDay: Math.max(1, Number(e.target.value) || 1) })} /></FormField></div>
          <label className="mt-3 flex items-start gap-2 text-xs"><Switch checked={st.consent} onCheckedChange={(v) => set({ consent: v })} aria-label="Consent to external notifications" />I agree to receive WhatsApp messages and calls about this workspace once those services are connected. No messages are sent today.</label>
          <p className="mt-3 text-xs text-muted-foreground">Delivery history: no external notifications have been sent. <Link to="/brand/settings/integrations" className="text-primary underline">Connect services</Link></p>
        </Block>
        <Block title="Voice assistant" subtitle="Available in chat">
          <div className="flex items-start gap-3 text-sm"><Mic className="mt-0.5 size-4 text-muted-foreground" /><p className="text-muted-foreground">Tap the microphone in the chat to speak your message — it's transcribed so you can check it before sending. Tap Listen under any answer to hear it read aloud. Voice uses the same sign-in, permissions and confirmation rules as text — voice alone never authorises financial or campaign changes.</p></div>
        </Block>
        <Block title="Privacy & isolation">
          <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground"><li>Conversations are saved to your account and only you can read them.</li><li>The assistant only receives data your role can see in this workspace; finance data is excluded for roles without finance access.</li><li>Agencies never see your knowledge base, memory or assistant conversations.</li><li>Tasks, goals, documents and settings in this demo are stored in this browser per workspace.</li></ul>
        </Block>
      </div>
    </BrandGuard>
  );
}
