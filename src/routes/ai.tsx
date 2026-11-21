import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { LineChart, Target, Palette, Briefcase, Bot } from "lucide-react";
import { PageHeader } from "@/components/app/ui-bits";
import { AIChat, type Reply } from "@/components/app/AIChat";
import { useDemo, uid } from "@/lib/demo/store";
import { ads, TODAY } from "@/lib/demo/data";
import { inr, fmtRoas, metrics, pct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/ai")({
  head: () => seo("AI Marketing Assistant", "Analyst, strategist, creative, agency and workflow AI modes for marketing agencies."),
  component: AI,
});

const MODES = [
  { id: "analyst", name: "AI Marketing Analyst", icon: LineChart, desc: "Analyse performance, explain KPI changes, spot anomalies, summarise reports." },
  { id: "strategist", name: "AI Marketing Strategist", icon: Target, desc: "Diagnose problems, suggest optimisations and campaign structures, build action plans." },
  { id: "creative", name: "AI Creative Strategist", icon: Palette, desc: "Find winning hooks, suggest angles, write creative briefs and tests." },
  { id: "agency", name: "AI Agency Assistant", icon: Briefcase, desc: "Summarise meetings, draft client updates, find pending tasks, prep weekly reports." },
  { id: "workflow", name: "AI Workflow Agent", icon: Bot, desc: "Create tasks, prepare reports, set reminders and request approvals — with your approval." },
] as const;
const PROMPTS = ["Why did ROAS decline this month?", "Which campaigns are wasting budget?", "Identify the best-performing creatives.", "What should we optimise next?", "Prepare a client performance summary.", "Create a 7-day action plan."];

function AI() {
  const s = useDemo();
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("analyst");
  const respond = (q: string): Reply => {
    const t = q.toLowerCase();
    const camps = s.campaigns.map((c) => ({ ...c, ...metrics(c), client: s.clients.find((x) => x.id === c.clientId)?.name ?? "" }));
    const waste = camps.filter((c) => c.roas < 2).sort((a, b) => a.roas - b.roas);
    const topAds = [...ads].map((a) => ({ ...a, ...metrics(a) })).sort((a, b) => b.roas - a.roas).slice(0, 3);
    if (t.includes("roas") && (t.includes("decline") || t.includes("drop") || t.includes("why"))) return { text: `Blended ROAS fell ~6% vs October (sample data). Main drivers:\n\n1. Evolving Apes — ROAS ${fmtRoas(750000 / 400000)} vs 2.2x target. Link CTR dropped 1.38% → 1.12% and top-ad frequency is 4.1 → creative fatigue (evidence: audit finding).\n2. The Gut Odos — CPA up 28% after interest ad sets saturated; no retargeting running.\n3. ROZ Health is offsetting the decline at ${fmtRoas(1950000 / 650000)}.\n\nConfidence: medium. Store data (Shopify) isn't connected, so this uses platform-reported revenue only.` };
    if (t.includes("wast")) return { text: `Campaigns below 2.0x ROAS (platform-reported):\n\n${waste.map((c) => `• ${c.name} (${c.client}) — ${inr(c.spend)} spend, ${fmtRoas(c.roas)} ROAS, CPA ${inr(c.cpa)}`).join("\n")}\n\nSuggestion: cut 20–30% of budget from the weakest ad sets and shift it to ROZ | Retargeting | DPA (${fmtRoas(438000 / 110000)}).`, proposal: { label: "Create task “Reallocate budget from sub-2x campaigns” for Neha Kulkarni, due 24 Nov", run: () => { s.update("tasks", (l) => [{ id: uid("t"), title: "Reallocate budget from sub-2x campaigns", clientId: "gut-odos", assignee: "Neha Kulkarni", status: "Not Started", priority: "High", due: "2026-11-24", project: "Optimisation" }, ...l]); return "Task created for Neha Kulkarni"; } } };
    if (t.includes("creative") || t.includes("hook")) return { text: `Top creatives by ROAS (sample data):\n\n${topAds.map((a, i) => `${i + 1}. ${a.name} — ${fmtRoas(a.roas)} ROAS, CTR ${pct(a.ctr)}\n   Hook: ${a.hook}`).join("\n")}\n\nPattern: UGC with a problem-first opening outperforms polished statics by ~1.3x. Recommended test: 3 new “founder story” variants for Evolving Apes (hypothesis — not yet tested on that account).` };
    if (t.includes("optimis") || t.includes("optimiz") || t.includes("next")) return { text: `Priority list (from Marketing Audit evidence):\n\nP1 · The Gut Odos — launch retargeting (no visitor/ATC campaigns running). Est. +12–18% blended ROAS.\nP1 · Evolving Apes — refresh creatives; frequency 4.1 on top ads.\nP1 · The Gut Odos — checkout conversion 41% vs 60% benchmark.\nP2 · ROZ Health — replenishment email at day 25 (repeat rate 18%).\n\nItems marked as hypothesis in the audit should be A/B tested before scaling.` };
    if (t.includes("summary") || t.includes("summar")) return { text: `Client performance summary — November MTD (sample):\n\n${s.clients.map((c) => `• ${c.name}: ${inr(c.spend)} spend → ${inr(c.revenue)} revenue (${fmtRoas(c.spend ? c.revenue / c.spend : 0)})`).join("\n")}\n\nTotal managed spend ${inr(s.clients.reduce((a, c) => a + c.spend, 0))}. Two accounts are below target ROAS; one contract renewal (Aora Spectrum) is due 14 Dec.`, proposal: { label: "Generate a weekly performance report draft for every active client", run: () => { s.update("reports", (l) => [...s.clients.map((c) => ({ id: uid("r"), clientId: c.id, type: "Weekly performance" as const, period: "18–24 Nov 2026", created: TODAY, status: "Draft" as const, comments: [] })), ...l]); return `${s.clients.length} report drafts created in Reports`; } } };
    if (t.includes("7-day") || t.includes("action plan") || t.includes("plan")) return { text: "7-day action plan (Evolving Apes + The Gut Odos focus):\n\nDay 1 — Pause ads with frequency > 3.5; brief 6 UGC creatives.\nDay 2 — Launch TGO 7-day retargeting (pending client approval).\nDay 3 — Consolidate TGO interest ad sets into broad.\nDay 4 — Ship trust badges on EA product pages (hypothesis test).\nDay 5 — Upload new creatives; set ROAS guardrail automation.\nDay 6 — Mid-week check: CPA, CTR, frequency.\nDay 7 — Client update + adjust budgets.", proposal: { label: "Create 3 tasks for Days 1–3 and assign them to the account owners", run: () => { s.update("tasks", (l) => [{ id: uid("t"), title: "Pause high-frequency ads", clientId: "evolving-apes", assignee: "Neha Kulkarni", status: "Not Started", priority: "High", due: "2026-11-22", project: "7-day plan" }, { id: uid("t"), title: "Launch 7-day retargeting", clientId: "gut-odos", assignee: "Rahul Verma", status: "Not Started", priority: "High", due: "2026-11-23", project: "7-day plan" }, { id: uid("t"), title: "Consolidate interest ad sets", clientId: "gut-odos", assignee: "Rahul Verma", status: "Not Started", priority: "Medium", due: "2026-11-24", project: "7-day plan" }, ...l]); return "3 tasks created in Projects & Tasks"; } } };
    if (mode === "agency" || t.includes("pending") || t.includes("follow")) { const p = s.tasks.filter((x) => x.status !== "Completed" && x.due <= "2026-11-24"); return { text: `Due by 24 Nov:\n${p.map((x) => `• ${x.title} — ${x.assignee}`).join("\n")}\n\nSuggested follow-ups: reply to Rohan (Evolving Apes) about the ROAS dip; send Ishita (The Gut Odos) the CPA recovery plan before Saturday's call.` }; }
    if (mode === "workflow" || t.includes("remind")) return { text: "I can set that up. Here's what I'd do:", proposal: { label: "Create a reminder alert “Send ROZ Health monthly report” for 30 Nov", run: () => { s.update("alerts", (l) => [{ id: uid("al"), category: "Task", title: "Send ROZ Health monthly report", detail: "Reminder created by AI Workflow Agent.", at: "2026-11-21T21:30", read: false, severity: "info" }, ...l]); return "Reminder added to Reminders & Alerts"; } } };
    return { text: `In ${MODES.find((m) => m.id === mode)?.name} mode I can help with that using sample data. Try one of the suggested prompts, or ask about a specific client like “How is ROZ Health doing?”.${t.includes("roz") ? `\n\nROZ Health: ${inr(650000)} spend, ${inr(1950000)} revenue, ROAS 3.00x — the strongest account this month.` : ""}` };
  };
  const M = MODES.find((m) => m.id === mode)!;
  return (
    <>
      <PageHeader title="AI Marketing Assistant" description="Five specialised modes. The assistant never runs high-impact actions without your explicit approval." />
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="space-y-2">{MODES.map((m) => (
          <button key={m.id} onClick={() => setMode(m.id)} className={cn("flex w-full gap-3 rounded-lg border bg-card p-3 text-left transition", mode === m.id ? "border-primary ring-1 ring-primary/30" : "hover:border-primary/30")}>
            <m.icon className={cn("mt-0.5 size-4 shrink-0", mode === m.id ? "text-primary" : "text-muted-foreground")} /><span><span className="block text-sm font-medium">{m.name}</span><span className="block text-xs text-muted-foreground">{m.desc}</span></span>
          </button>
        ))}</div>
        <AIChat key={mode} prompts={PROMPTS} respond={respond} intro={`Hi Yakshith — ${M.name} here. ${M.desc} What would you like to look at?`} />
      </div>
    </>
  );
}
