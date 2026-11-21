// Pure assistant logic: plan gates, risk policy, goals, alert rules, retrieval and context building.
// Kept free of React/state so production services can reuse it server-side.
import { totals } from "@/lib/brand/analytics";
import { PERIOD } from "@/lib/brand/data";
import { can, type BrandRole, type Workspace } from "@/lib/brand/model";
import { metrics, roas, inr, fmtRoas } from "@/lib/format";
import { brandFinance } from "@/lib/brand/analytics";

export const AGENTS = [
  "Orchestrator",
  "Marketing Analyst",
  "Reporting",
  "Brand Knowledge",
  "Communication",
  "Task Management",
  "Alert Monitoring",
  "Creative Strategy",
  "Workflow Execution",
  "Goals & Milestones",
] as const;
export type AgentName = (typeof AGENTS)[number];
export const MODES = ["Ask", "Analyse", "Manage", "Communicate", "Execute"] as const;
export type Mode = (typeof MODES)[number];
export const ACTION_TYPES = [
  "create_task",
  "create_reminder",
  "schedule_meeting",
  "draft_message",
  "approve_item",
] as const;
export type ActionType = (typeof ACTION_TYPES)[number];
export type Risk = "Low" | "Medium" | "High";
export const ACTION_RISK: Record<ActionType, Risk> = {
  draft_message: "Low",
  create_task: "Medium",
  create_reminder: "Medium",
  schedule_meeting: "Medium",
  approve_item: "High",
};
export const ACTION_MODE: Record<ActionType, Mode> = {
  draft_message: "Communicate",
  create_task: "Manage",
  create_reminder: "Manage",
  schedule_meeting: "Manage",
  approve_item: "Execute",
};
export interface ProposedAction {
  type: ActionType;
  title: string;
  detail: string;
  assignee: string | null;
  due: string | null;
  agencyId: string | null;
  targetId: string | null;
  body: string | null;
}
export interface AssistantReply {
  answer: string;
  agent: AgentName;
  dataNote: string;
  sources: string[];
  actions: ProposedAction[];
}

// Configurable feature gates — prices live in the subscription config, never here.
export interface AiFeatures {
  label: string;
  monthlyMessages: number | null;
  communication: boolean;
  deepAnalysis: boolean;
  goals: boolean;
  tasks: boolean;
  knowledge: boolean;
  monitoring: boolean;
}
export const AI_PLAN_FEATURES: Record<string, AiFeatures> = {
  free: { label: "Free", monthlyMessages: 20, communication: false, deepAnalysis: false, goals: false, tasks: false, knowledge: false, monitoring: false },
  pro: { label: "Brand Pro", monthlyMessages: 200, communication: true, deepAnalysis: false, goals: false, tasks: false, knowledge: false, monitoring: false },
  growth: { label: "Brand Growth", monthlyMessages: 1000, communication: true, deepAnalysis: true, goals: true, tasks: true, knowledge: false, monitoring: false },
  premium: { label: "Personal AI Assistant", monthlyMessages: null, communication: true, deepAnalysis: true, goals: true, tasks: true, knowledge: true, monitoring: true },
};
export function aiFeatures(plan: string, premiumAddon: boolean): AiFeatures {
  if (premiumAddon || plan === "enterprise") return AI_PLAN_FEATURES["premium"]!;
  return AI_PLAN_FEATURES[plan] ?? AI_PLAN_FEATURES["free"]!;
}

// ---------- Goals ----------
export const GOAL_METRICS = ["revenue", "spend", "roas", "cac", "purchases", "visits", "conversion", "custom"] as const;
export type GoalMetric = (typeof GOAL_METRICS)[number];
export interface Goal {
  id: string;
  label: string;
  metric: GoalMetric;
  target: number;
  manualCurrent: number;
}
const LOWER_IS_BETTER: GoalMetric[] = ["cac", "spend"];
export function currentMetric(w: Workspace, metric: GoalMetric, manual = 0) {
  const t = totals(w.campaigns);
  switch (metric) {
    case "revenue": return t.revenue;
    case "spend": return t.spend;
    case "roas": return roas(t.revenue, t.spend);
    case "cac": return t.newCustomers ? t.spend / t.newCustomers : 0;
    case "purchases": return t.purchases;
    case "visits": return t.visits;
    case "conversion": return t.visits ? (t.purchases / t.visits) * 100 : 0;
    default: return manual;
  }
}
export function goalProgress(metric: GoalMetric, current: number, target: number) {
  if (target <= 0) return { pct: 0, status: "No target" as const, gap: 0 };
  const lower = LOWER_IS_BETTER.includes(metric);
  const pct = lower ? (current > 0 ? (target / current) * 100 : 0) : (current / target) * 100;
  const achieved = lower ? current > 0 && current <= target : current >= target;
  const status = achieved ? ("Achieved" as const) : pct >= 90 ? ("On track" as const) : ("At risk" as const);
  return { pct: Math.min(100, Math.round(pct)), status, gap: lower ? current - target : target - current };
}
export function formatMetric(metric: GoalMetric, v: number) {
  if (["revenue", "spend", "cac"].includes(metric)) return inr(v);
  if (metric === "roas") return fmtRoas(v);
  if (metric === "conversion") return `${v.toFixed(2)}%`;
  return new Intl.NumberFormat("en-IN").format(Math.round(v));
}

// ---------- Alerts ----------
export const RULE_KINDS = ["roas_below", "cpa_above", "ctr_below", "budget_used_above", "pending_approvals", "overdue_deliverables"] as const;
export type RuleKind = (typeof RULE_KINDS)[number];
export interface AlertRule { id: string; kind: RuleKind; threshold: number; enabled: boolean }
export const RULE_LABELS: Record<RuleKind, string> = {
  roas_below: "ROAS falls below (x)",
  cpa_above: "CPA rises above (₹)",
  ctr_below: "CTR falls below (%)",
  budget_used_above: "Ad budget used above (%)",
  pending_approvals: "Pending approvals at least",
  overdue_deliverables: "Overdue deliverables at least",
};
export interface Alert { id: string; title: string; severity: "Critical" | "Warning" | "Info"; evidence: string; impact: string; action: string; entity: string; link: string }
export function isOverdue(d: { status: string; due: string }, today: string) {
  if (["Completed", "Approved"].includes(d.status)) return false;
  return d.status === "Overdue" || (!!d.due && d.due < today);
}
export function evaluateAlerts(w: Workspace, rules: AlertRule[], today: string, financeAllowed: boolean): Alert[] {
  const t = totals(w.campaigns);
  if (!w.campaigns.length && rules.some((r) => r.enabled && ["roas_below", "cpa_above", "ctr_below", "budget_used_above"].includes(r.kind))) {
    // No data → no metric alerts. Never invent a breach.
  }
  const m = metrics(t);
  const out: Alert[] = [];
  for (const r of rules.filter((x) => x.enabled)) {
    const has = w.campaigns.length > 0;
    if (r.kind === "roas_below" && has && m.roas < r.threshold)
      out.push({ id: r.id, title: "ROAS below threshold", severity: m.roas < r.threshold * 0.9 ? "Critical" : "Warning", evidence: `Blended ROAS ${fmtRoas(m.roas)} vs ${fmtRoas(r.threshold)} threshold (${inr(t.revenue)} attributed revenue / ${inr(t.spend)} spend).`, impact: "Each rupee of ad spend is returning less attributed revenue than configured.", action: "Ask the Marketing Analyst why ROAS is below target and review creative and checkout efficiency.", entity: "All campaigns", link: "/brand/ai-assistant/intelligence" });
    if (r.kind === "cpa_above" && has && t.purchases > 0 && m.cpa > r.threshold)
      out.push({ id: r.id, title: "CPA above limit", severity: "Warning", evidence: `CPA ${inr(m.cpa)} vs ${inr(r.threshold)} limit (${t.purchases} purchases).`, impact: "Acquiring each purchase costs more than the configured limit.", action: "Review the highest-spend campaigns and their conversion rates.", entity: "All campaigns", link: "/brand/marketing/campaigns" });
    if (r.kind === "ctr_below" && has && m.ctr < r.threshold)
      out.push({ id: r.id, title: "Low CTR / creative fatigue signal", severity: "Warning", evidence: `CTR ${m.ctr.toFixed(2)}% vs ${r.threshold}% threshold.`, impact: "Lower click-through can indicate creative fatigue.", action: "Request a creative refresh from the agency.", entity: "Creatives", link: "/brand/deliverables" });
    if (r.kind === "budget_used_above" && financeAllowed && w.profile.budget > 0) {
      const used = (t.spend / w.profile.budget) * 100;
      if (used > r.threshold)
        out.push({ id: r.id, title: "Ad budget threshold exceeded", severity: used > 100 ? "Critical" : "Warning", evidence: `${inr(t.spend)} of ${inr(w.profile.budget)} used (${used.toFixed(0)}%).`, impact: "Remaining budget may not cover the rest of the period.", action: "Review budget pacing before approving more spend.", entity: "Marketing budget", link: "/brand/marketing/budget" });
    }
    if (r.kind === "pending_approvals") {
      const n = w.approvals.filter((a) => a.status === "Pending").length;
      if (n >= r.threshold && n > 0)
        out.push({ id: r.id, title: `${n} approvals waiting for you`, severity: "Info", evidence: w.approvals.filter((a) => a.status === "Pending").map((a) => a.title).slice(0, 3).join("; "), impact: "Agency execution may be delayed until you decide.", action: "Review pending approvals.", entity: "Approvals", link: "/brand/approvals" });
    }
    if (r.kind === "overdue_deliverables") {
      const od = w.deliverables.filter((d) => isOverdue(d, today));
      if (od.length >= r.threshold && od.length > 0)
        out.push({ id: r.id, title: `${od.length} overdue deliverables`, severity: "Warning", evidence: od.map((d) => `${d.title} (due ${d.due})`).slice(0, 3).join("; "), impact: "Missed agency deadlines can delay campaigns.", action: "Ask the agency for an updated delivery date.", entity: "Deliverables", link: "/brand/deliverables" });
    }
  }
  return out;
}

// ---------- Knowledge retrieval (keyword demo; production swaps in embeddings) ----------
export interface KnowledgeDoc { id: string; name: string; category: string; size: number; text: string; status: "Ready" | "Processing not connected"; uploadedAt: string }
const words = (s: string) => s.toLowerCase().match(/[a-z0-9₹]{3,}/g) ?? [];
export function chunk(text: string, size = 700) {
  const parts = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + "\n" + p).length > size && cur) { out.push(cur); cur = p; } else cur = cur ? `${cur}\n${p}` : p;
  }
  if (cur) out.push(cur);
  return out;
}
export function retrieve(docs: KnowledgeDoc[], query: string, k = 3) {
  const q = new Set(words(query));
  if (!q.size) return [];
  return docs
    .filter((d) => d.status === "Ready")
    .flatMap((d) => chunk(d.text).map((text) => ({ source: d.name, text, score: words(text).filter((w) => q.has(w)).length })))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// ---------- Context (role-scoped workspace only) ----------
export interface ContextExtras { goals: Goal[]; tasks: { title: string; assignee: string; due: string; status: string }[]; memory: { kind: string; text: string }[]; docs: KnowledgeDoc[]; alerts: Alert[] }
export function buildContext(w: Workspace, role: BrandRole, x: ContextExtras, query: string) {
  const t = totals(w.campaigns), m = metrics(t);
  const finance = can(role, "finance");
  const lines: string[] = [];
  lines.push(`WORKSPACE: ${w.profile.name} (${w.profile.website}) · ${w.profile.industry} · currency ${w.profile.currency} · user role ${role}`);
  lines.push(`DATA STATUS: All values are SAMPLE DEMO DATA for ${PERIOD.label}. Meta Ads, Google Ads, GA4 and Shopify are NOT connected. Last live sync: never. Revenue is platform-attributed, not store revenue.`);
  if (w.campaigns.length) {
    lines.push(`KPIS: spend ${inr(t.spend)}; attributed revenue ${inr(t.revenue)}; ROAS ${fmtRoas(m.roas)}; purchases ${t.purchases}; CPA ${inr(m.cpa)}; AOV ${inr(t.purchases ? t.revenue / t.purchases : 0)}; impressions ${t.impressions}; reach ${t.reach}; clicks ${t.clicks}; CTR ${m.ctr.toFixed(2)}%; CPC ${inr(m.cpc)}; CPM ${inr(m.cpm)}; website visits ${t.visits}; add to cart ${t.atc}; initiate checkout ${t.checkout}; conversion rate ${t.visits ? ((t.purchases / t.visits) * 100).toFixed(2) : 0}%; new customers ${t.newCustomers}; CAC ${inr(t.newCustomers ? t.spend / t.newCustomers : 0)}. Previous-period comparison data: sample previous period shows spend ${inr(t.spend * 0.875)} and revenue ${inr(t.revenue * 0.92)} (ROAS ${fmtRoas((t.revenue * 0.92) / (t.spend * 0.875 || 1))}).`);
    lines.push("CAMPAIGNS (id | name | platform | objective | spend | revenue | ROAS | purchases | CTR | status):");
    for (const c of w.campaigns) {
      const cm = metrics(c);
      lines.push(`- ${c.id} | ${c.name} | ${c.platform} | ${c.objective} | ${inr(c.spend)} | ${inr(c.revenue)} | ${fmtRoas(cm.roas)} | ${c.purchases} | ${cm.ctr.toFixed(2)}% | ${c.status}`);
    }
  } else lines.push("KPIS: no campaign data in this workspace.");
  lines.push("AGENCIES (id | name | services | status):");
  for (const a of w.agencies) lines.push(`- ${a.id} | ${a.name} | ${a.services.join(", ")} | ${a.status}`);
  lines.push(`TEAM (assignable people): ${w.team.filter((p) => p.status === "Active").map((p) => `${p.name} (${p.role})`).join("; ") || "none"}`);
  lines.push("PENDING APPROVALS (id | title | category | agencyId):");
  for (const a of w.approvals.filter((a) => a.status === "Pending")) lines.push(`- ${a.id} | ${a.title} | ${a.category} | ${a.agencyId}`);
  lines.push("OPEN DELIVERABLES (title | status | due | agencyId):");
  for (const d of w.deliverables.filter((d) => d.status !== "Completed")) lines.push(`- ${d.title} | ${d.status} | ${d.due} | ${d.agencyId}`);
  lines.push(`MEETINGS: ${w.meetings.map((mt) => `${mt.title} on ${mt.date}`).join("; ") || "none"}`);
  lines.push(`REPORTS: ${w.reports.slice(0, 5).map((r) => `${r.title} (${r.status}): ${r.description}`).join(" || ") || "none"}`);
  if (finance) {
    const f = brandFinance(w);
    lines.push(`FINANCE: monthly ad budget ${inr(w.profile.budget)}; agency retainers ${inr(f.retainers)}; other marketing costs ${inr(f.other)}; marketing contribution ${inr(f.contribution)} (not net profit); outstanding invoices ${inr(f.outstanding)}.`);
  } else lines.push("FINANCE: RESTRICTED for this role. Do not discuss budgets, invoices, retainers or contribution.");
  lines.push(`GOALS: ${x.goals.map((g) => { const c = currentMetric(w, g.metric, g.manualCurrent); const p = goalProgress(g.metric, c, g.target); return `${g.label}: current ${formatMetric(g.metric, c)} vs target ${formatMetric(g.metric, g.target)} (${p.pct}%, ${p.status})`; }).join("; ") || "none set"}`);
  lines.push(`OPEN TASKS: ${x.tasks.filter((t) => t.status !== "Done").map((t) => `${t.title} → ${t.assignee} due ${t.due}`).join("; ") || "none"}`);
  lines.push(`ACTIVE ALERTS: ${x.alerts.map((a) => `${a.title} — ${a.evidence}`).join("; ") || "none"}`);
  lines.push(`SAVED BRAND MEMORY (long-term preferences, not live data): ${x.memory.map((mm) => `[${mm.kind}] ${mm.text}`).join("; ") || "none"}`);
  const hits = retrieve(x.docs, query);
  lines.push(hits.length ? "KNOWLEDGE BASE EXCERPTS:" : "KNOWLEDGE BASE EXCERPTS: none relevant.");
  for (const h of hits) lines.push(`[source: ${h.source}]\n${h.text}`);
  return lines.join("\n");
}
