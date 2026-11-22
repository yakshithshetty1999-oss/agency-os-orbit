// Agency OS AI assistant: pure logic for access scoping, client health, alerts, goals and context.
import { metrics, inr, fmtRoas } from "@/lib/format";
import { retrieve, type KnowledgeDoc } from "@/lib/assistant/engine";
import type { DemoState } from "@/lib/demo/store";
import type { Employee, Role, Client, Campaign } from "@/lib/demo/data";

export const AGENCY_AGENTS = ["Orchestrator", "Marketing Analyst", "Reporting", "Creative Strategist", "Agency Knowledge", "Client Intelligence", "Communication", "Task Management", "Alert Monitoring", "Agency Business Intelligence", "Goals & Milestones", "Workflow Execution"] as const;
export type AgencyAgent = (typeof AGENCY_AGENTS)[number];
export const AGENCY_MODES = ["Ask", "Analyse", "Manage", "Communicate", "Execute"] as const;
export type AgencyMode = (typeof AGENCY_MODES)[number];
export const AGENCY_ACTIONS = ["create_task", "schedule_meeting", "draft_client_message", "approve_item", "change_budget", "pause_campaign"] as const;
export type AgencyActionType = (typeof AGENCY_ACTIONS)[number];
export type Risk = "Low" | "Medium" | "High";
export const AGENCY_ACTION_RISK: Record<AgencyActionType, Risk> = { draft_client_message: "Low", create_task: "Medium", schedule_meeting: "Medium", approve_item: "High", change_budget: "High", pause_campaign: "High" };
export const AGENCY_ACTION_MODE: Record<AgencyActionType, AgencyMode> = { draft_client_message: "Communicate", create_task: "Manage", schedule_meeting: "Manage", approve_item: "Execute", change_budget: "Execute", pause_campaign: "Execute" };
export interface AgencyAction { type: AgencyActionType; title: string; detail: string; clientId: string | null; assignee: string | null; due: string | null; priority: string | null; targetId: string | null; currentSetting: string | null; proposedSetting: string | null; body: string | null }
export interface AgencyReply { answer: string; agent: AgencyAgent; dataNote: string; sources: string[]; actions: AgencyAction[] }

// ---------- Access ----------
const FINANCE_ROLES: Role[] = ["Agency Owner", "Admin", "Finance Manager"];
const ALL_CLIENT_ROLES: Role[] = ["Agency Owner", "Admin"];
export const canSeeFinance = (role: Role) => FINANCE_ROLES.includes(role);
export const canApprove = (role: Role) => ["Agency Owner", "Admin", "Marketing Manager", "Account Manager"].includes(role);
export function authorisedClientIds(state: Pick<DemoState, "clients">, actor: Employee) {
  return ALL_CLIENT_ROLES.includes(actor.role) ? state.clients.map((c) => c.id) : actor.clients;
}
/** Intersect requested scope with what the actor may access; empty request = agency-wide (all authorised). */
export function scopeClientIds(state: Pick<DemoState, "clients">, actor: Employee, requested: string[]) {
  const allowed = new Set(authorisedClientIds(state, actor));
  return (requested.length ? requested : [...allowed]).filter((id) => allowed.has(id));
}

// ---------- Automatic scope detection (read from the user's own message) ----------
const SCOPE_STOPWORDS = new Set(["the", "and", "for", "with", "our", "your", "my", "all", "any", "how", "what", "why", "are", "is", "of", "to", "in", "on", "a", "an", "do", "does", "can", "should", "i", "we", "it", "this", "that"]);
/** Words that appear inside client names but are too common in ordinary questions to identify a client. */
const SCOPE_GENERIC = new Set(["health", "wellness", "natural", "naturals", "food", "foods", "beauty", "care", "media", "group", "labs", "lab", "studio", "digital", "marketing", "global", "world", "brand", "brands", "store", "shop", "online", "co", "pvt", "ltd", "house", "home", "life", "wear", "tech", "solutions", "enterprises", "company", "agency"]);
const SCOPE_ALL_WORDS = /\b(all|every|each|across|whole|entire|complete|full|any)\b/;
const SCOPE_CLIENT_WORDS = /\b(clients?|accounts?|brands?|portfolio)\b/;
const SCOPE_OPS_WORDS = /\b(agency|team|capacity|workload|invoice|invoices|retainer|profit|margin|pipeline|tasks?|approvals?|meetings?|revenue|employees?|staff|leave|roster)\b/;
const norm = (t: string) => ` ${t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;

export interface AgencyScope { clientIds: string[]; agencyWide: boolean; named: boolean }
/**
 * Decide what one chat message is about: the clients it names, the whole agency, or every authorised client.
 * A client named in the message always wins; anything never leaves the actor's authorised list.
 */
export function detectAgencyScope(query: string, clients: Client[], allowed: string[]): AgencyScope {
  const q = norm(query);
  const pool = clients.filter((c) => allowed.includes(c.id));
  const named = pool.filter((c) => {
    const full = norm(c.name).trim();
    if (full && q.includes(` ${full} `)) return true;
    return norm(c.name).trim().split(" ").some((w) => w.length >= 3 && !SCOPE_STOPWORDS.has(w) && !SCOPE_GENERIC.has(w) && q.includes(` ${w} `));
  });
  if (named.length) return { clientIds: named.map((c) => c.id), agencyWide: false, named: true };
  const wantsAll = SCOPE_ALL_WORDS.test(q) && SCOPE_CLIENT_WORDS.test(q);
  const wantsAgency = SCOPE_OPS_WORDS.test(q);
  return { clientIds: [], agencyWide: wantsAll || wantsAgency, named: false };
}

// ---------- Plans (configurable, no prices) ----------
export interface AgencyAiFeatures { label: string; monthlyMessages: number | null; multiClient: boolean; creative: boolean; knowledge: boolean; tasks: boolean; communication: boolean; monitoring: boolean; execution: boolean }
export const AGENCY_AI_PLANS: Record<string, AgencyAiFeatures> = {
  starter: { label: "Starter", monthlyMessages: 50, multiClient: false, creative: false, knowledge: false, tasks: false, communication: true, monitoring: false, execution: false },
  growth: { label: "Growth", monthlyMessages: 500, multiClient: true, creative: true, knowledge: false, tasks: true, communication: true, monitoring: false, execution: false },
  premium: { label: "Premium Personal AI Assistant", monthlyMessages: 5000, multiClient: true, creative: true, knowledge: true, tasks: true, communication: true, monitoring: true, execution: true },
  enterprise: { label: "Enterprise", monthlyMessages: null, multiClient: true, creative: true, knowledge: true, tasks: true, communication: true, monitoring: true, execution: true },
};
export function agencyAiFeatures(plan: string, premiumAddon: boolean, enterprise = false) {
  if (enterprise) return AGENCY_AI_PLANS["enterprise"]!;
  if (premiumAddon || plan === "ai-pro") return AGENCY_AI_PLANS["premium"]!;
  return AGENCY_AI_PLANS[plan] ?? AGENCY_AI_PLANS["starter"]!;
}

// ---------- Client health ----------
export interface ClientHealth { client: Client; spend: number; purchases: number; impressions: number; clicks: number; revenue: number; roas: number; cpa: number; ctr: number; budgetUsed: number; target: number; status: "Healthy" | "Needs review" | "Declining"; priority: "Low" | "Medium" | "High"; reasons: string[] }
export function clientHealth(client: Client, campaigns: Campaign[], target: number, cpaLimit: number): ClientHealth {
  const cs = campaigns.filter((c) => c.clientId === client.id);
  const t = cs.reduce((a, c) => ({ spend: a.spend + c.spend, revenue: a.revenue + c.revenue, impressions: a.impressions + c.impressions, clicks: a.clicks + c.clicks, purchases: a.purchases + c.purchases }), { spend: 0, revenue: 0, impressions: 0, clicks: 0, purchases: 0 });
  const m = metrics(t);
  const budget = cs.reduce((n, c) => n + c.budget, 0);
  const budgetUsed = budget ? (t.spend / budget) * 100 : 0;
  const reasons: string[] = [];
  if (m.roas < target) reasons.push(`ROAS ${fmtRoas(m.roas)} below ${fmtRoas(target)} target`);
  if (cpaLimit > 0 && m.cpa > cpaLimit) reasons.push(`CPA ${inr(m.cpa)} above ${inr(cpaLimit)} limit`);
  if (budgetUsed > 95) reasons.push(`${budgetUsed.toFixed(0)}% of budget used`);
  if (budget && budgetUsed < 60) reasons.push(`Under-spending (${budgetUsed.toFixed(0)}% of budget)`);
  const severe = m.roas < target * 0.9;
  const status = reasons.length === 0 ? "Healthy" : severe ? "Declining" : "Needs review";
  return { client, ...t, roas: m.roas, cpa: m.cpa, ctr: m.ctr, budgetUsed, target, status, priority: status === "Declining" ? "High" : status === "Needs review" ? "Medium" : "Low", reasons };
}
export const rankHealth = (h: ClientHealth[]) => [...h].sort((a, b) => ({ High: 0, Medium: 1, Low: 2 })[a.priority] - ({ High: 0, Medium: 1, Low: 2 })[b.priority] || a.roas - b.roas);

// ---------- Alerts ----------
export const AGENCY_RULES = ["roas_below_target", "cpa_above", "budget_used_above", "overdue_tasks", "overdue_invoices", "pending_approvals", "renewal_within_days", "workload_above"] as const;
export type AgencyRuleKind = (typeof AGENCY_RULES)[number];
export const AGENCY_RULE_LABELS: Record<AgencyRuleKind, string> = { roas_below_target: "Client ROAS below target (uses client targets)", cpa_above: "Client CPA above (₹)", budget_used_above: "Client budget used above (%)", overdue_tasks: "Overdue team tasks at least", overdue_invoices: "Overdue invoices at least", pending_approvals: "Pending client approvals at least", renewal_within_days: "Contract renewal within (days)", workload_above: "Team member capacity above (%)" };
export interface AgencyRule { id: string; kind: AgencyRuleKind; threshold: number; enabled: boolean }
export interface AgencyAlert { id: string; title: string; context: string; severity: "Critical" | "Warning" | "Info"; evidence: string; impact: string; action: string; link: string }
const daysBetween = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
export function evaluateAgencyAlerts(s: DemoState, ids: string[], rules: AgencyRule[], targets: Record<string, number>, today: string, finance: boolean): AgencyAlert[] {
  const out: AgencyAlert[] = [];
  const clients = s.clients.filter((c) => ids.includes(c.id));
  const name = (id: string) => s.clients.find((c) => c.id === id)?.name ?? "Internal";
  for (const r of rules.filter((x) => x.enabled)) {
    if (r.kind === "roas_below_target" || r.kind === "cpa_above" || r.kind === "budget_used_above")
      for (const c of clients) {
        const h = clientHealth(c, s.campaigns, targets[c.id] ?? 2.2, 0);
        if (!s.campaigns.some((x) => x.clientId === c.id)) continue;
        if (r.kind === "roas_below_target" && h.roas < h.target) out.push({ id: `${r.id}:${c.id}`, title: `${c.name}: ROAS below target`, context: c.name, severity: h.roas < h.target * 0.9 ? "Critical" : "Warning", evidence: `${fmtRoas(h.roas)} vs ${fmtRoas(h.target)} (${inr(h.revenue)} platform-attributed / ${inr(h.spend)}).`, impact: "Client is getting less attributed revenue per rupee than agreed.", action: "Run a Marketing Analyst review and propose a recovery plan.", link: "/assistant/marketing" });
        if (r.kind === "cpa_above" && h.cpa > r.threshold) out.push({ id: `${r.id}:${c.id}`, title: `${c.name}: CPA above limit`, context: c.name, severity: "Warning", evidence: `CPA ${inr(h.cpa)} vs ${inr(r.threshold)}.`, impact: "Acquisition cost exceeds the configured limit.", action: "Review high-spend campaigns and conversion rates.", link: "/assistant/marketing" });
        if (r.kind === "budget_used_above" && h.budgetUsed > r.threshold) out.push({ id: `${r.id}:${c.id}`, title: `${c.name}: budget ${h.budgetUsed.toFixed(0)}% used`, context: c.name, severity: h.budgetUsed > 100 ? "Critical" : "Warning", evidence: `${inr(h.spend)} spent against campaign budgets.`, impact: "Risk of overspend before period end.", action: "Check pacing with the media buyer.", link: "/campaigns" });
      }
    if (r.kind === "overdue_tasks") { const od = s.tasks.filter((t) => t.status !== "Completed" && t.due < today && (t.clientId === "" || ids.includes(t.clientId))); if (od.length >= r.threshold && od.length) out.push({ id: r.id, title: `${od.length} overdue team tasks`, context: "Agency", severity: "Warning", evidence: od.slice(0, 3).map((t) => `${t.title} (${t.assignee}, due ${t.due})`).join("; "), impact: "Client deliverables may slip.", action: "Reassign or reschedule overdue work.", link: "/assistant/tasks" }); }
    if (r.kind === "overdue_invoices" && finance) { const od = s.invoices.filter((i) => i.status === "Overdue" && ids.includes(i.clientId)); if (od.length >= r.threshold && od.length) out.push({ id: r.id, title: `${od.length} overdue invoices`, context: "Agency finance", severity: "Warning", evidence: od.map((i) => `${i.number} · ${name(i.clientId)} · ${inr(i.amount)}`).join("; "), impact: "Cash collection delayed.", action: "Send payment reminders.", link: "/invoices" }); }
    if (r.kind === "pending_approvals") { const p = s.approvals.filter((a) => a.status === "Pending" && ids.includes(a.clientId)); if (p.length >= r.threshold && p.length) out.push({ id: r.id, title: `${p.length} client approvals pending`, context: "Clients", severity: p.some((a) => a.deadline <= today) ? "Warning" : "Info", evidence: p.slice(0, 3).map((a) => `${a.title} (${name(a.clientId)}, due ${a.deadline})`).join("; "), impact: "Launches wait on client decisions.", action: "Send approval follow-ups.", link: "/approvals" }); }
    if (r.kind === "renewal_within_days") for (const c of clients) { const d = daysBetween(today, c.contractEnd); if (d >= 0 && d <= r.threshold) out.push({ id: `${r.id}:${c.id}`, title: `${c.name}: contract renews in ${d} days`, context: c.name, severity: c.status === "Churn risk" ? "Critical" : "Info", evidence: `Contract ends ${c.contractEnd}; status ${c.status}.`, impact: "Retention risk if not prepared.", action: "Prepare renewal review and QBR.", link: `/clients/${c.id}` }); }
    if (r.kind === "workload_above") { const hi = s.employees.filter((e) => e.capacity > r.threshold); if (hi.length) out.push({ id: r.id, title: `${hi.length} team members over ${r.threshold}% capacity`, context: "Team", severity: "Warning", evidence: hi.map((e) => `${e.name} ${e.capacity}%`).join("; "), impact: "Burnout and missed deadlines risk.", action: "Rebalance assignments.", link: "/team" }); }
  }
  return out;
}

// ---------- Context ----------
export interface AgencyExtras { docs: KnowledgeDoc[]; memory: { kind: string; text: string }[]; goals: string[]; targets: Record<string, number>; alerts: AgencyAlert[]; dateRange: string; campaignId: string }
export function buildAgencyContext(s: DemoState, actor: Employee, requested: string[], x: AgencyExtras, query: string) {
  const ids = scopeClientIds(s, actor, requested);
  const fin = canSeeFinance(actor.role);
  const L: string[] = [];
  L.push(`AGENCY: ${s.profile.name} · user ${actor.name} (${actor.role}) · scope: ${requested.length ? "selected clients" : "agency-wide"} · requested date range: ${x.dateRange}`);
  L.push("DATA STATUS: All figures are SAMPLE DEMO DATA for the last 30 days (23 Oct – 21 Nov 2026). Meta Ads, Google Ads, GA4 and Shopify are NOT connected; last live sync: never. Revenue is platform-attributed per client and is not comparable across attribution sources; blended totals are sums of platform-reported numbers. If a different date range is requested, say only the 30-day sample exists.");
  const denied = requested.filter((id) => !ids.includes(id));
  if (denied.length) L.push(`ACCESS: user is NOT authorised for ${denied.length} requested client(s); do not discuss them.`);
  L.push(`AUTHORISED CLIENTS IN SCOPE: ${ids.length}`);
  for (const id of ids) {
    const c = s.clients.find((k) => k.id === id); if (!c) continue;
    const h = clientHealth(c, s.campaigns, x.targets[c.id] ?? 2.2, 0);
    L.push(`\n## CLIENT ${c.name} (id ${c.id}) · ${c.industry} · ${c.website} · status ${c.status} · manager ${c.manager} · services ${c.services.join(", ")} · contract ${c.contractStart} to ${c.contractEnd} · ROAS target ${fmtRoas(h.target)}`);
    L.push(`KPIs: spend ${inr(h.spend)}; revenue ${inr(h.revenue)}; ROAS ${fmtRoas(h.roas)}; purchases ${h.purchases}; CPA ${inr(h.cpa)}; CTR ${h.ctr.toFixed(2)}%; budget used ${h.budgetUsed.toFixed(0)}%; health ${h.status} (${h.reasons.join("; ") || "no issues"})`);
    L.push("Campaigns (id | name | platform | status | budget | spend | revenue | ROAS | CPA | CTR | ATC | checkout | purchases):");
    for (const cp of s.campaigns.filter((k) => k.clientId === id && (!x.campaignId || k.id === x.campaignId))) { const m = metrics(cp); L.push(`- ${cp.id} | ${cp.name} | ${cp.platform} | ${cp.status} | ${inr(cp.budget)} | ${inr(cp.spend)} | ${inr(cp.revenue)} | ${fmtRoas(m.roas)} | ${inr(m.cpa)} | ${m.ctr.toFixed(2)}% | ${cp.atc} | ${cp.checkout} | ${cp.purchases}`); }
    L.push(`Contacts: ${c.contacts.map((k) => `${k.name} (${k.role})`).join("; ")}`);
    L.push(`INTERNAL NOTES (agency-private, never quote in client-facing drafts): ${c.notes.join(" ")}`);
    L.push(`Approvals: ${s.approvals.filter((a) => a.clientId === id).map((a) => `${a.id} ${a.title} [${a.type}] ${a.status} due ${a.deadline}`).join("; ") || "none"}`);
    L.push(`Reports: ${s.reports.filter((r) => r.clientId === id).map((r) => `${r.type} ${r.period} ${r.status}`).join("; ") || "none"}`);
    L.push(`Recent communication: ${s.messages.filter((m) => m.clientId === id).slice(0, 3).map((m) => `${m.channel} from ${m.from}: ${m.text.slice(0, 120)} (${m.status})`).join(" | ") || "none"}`);
    L.push(`Meetings: ${s.meetings.filter((m) => m.clientId === id).map((m) => `${m.title} ${m.date}${m.notes ? ` — notes: ${m.notes.slice(0, 160)}` : ""}`).join("; ") || "none"}`);
    if (fin) { const cost = c.costs.employee + c.costs.software + c.costs.other; L.push(`AGENCY FINANCE (internal): retainer ${inr(c.retainer)}/month; delivery cost ${inr(cost)}; contribution ${inr(c.retainer - cost)} (${c.retainer ? (((c.retainer - cost) / c.retainer) * 100).toFixed(0) : 0}% margin); invoices ${s.invoices.filter((i) => i.clientId === id).map((i) => `${i.number} ${inr(i.amount)} ${i.status} due ${i.due}`).join("; ")}`); }
  }
  L.push(`\nTEAM (name | role | capacity | assigned clients): ${s.employees.map((e) => `${e.name} | ${e.role} | ${e.capacity}% | ${e.clients.filter((c) => ids.includes(c)).length}`).join("; ")}`);
  L.push(`TASKS (open, in scope): ${s.tasks.filter((t) => t.status !== "Completed" && (!t.clientId || ids.includes(t.clientId))).map((t) => `${t.title} → ${t.assignee} [${t.priority}] due ${t.due} (${t.status})`).join("; ")}`);
  if (!fin) L.push("AGENCY FINANCE: RESTRICTED for this role. Do not discuss retainers, invoices, costs or profitability.");
  L.push(`GOALS: ${x.goals.join("; ") || "none"}`);
  L.push(`ACTIVE ALERTS: ${x.alerts.map((a) => `${a.title} — ${a.evidence}`).join("; ") || "none"}`);
  L.push(`AGENCY MEMORY (preferences, not live data): ${x.memory.map((m) => `[${m.kind}] ${m.text}`).join("; ") || "none"}`);
  const hits = retrieve(x.docs, query);
  L.push(hits.length ? "AGENCY KNOWLEDGE EXCERPTS (internal IP — apply, but do not reveal in client-facing drafts):" : "AGENCY KNOWLEDGE EXCERPTS: none relevant.");
  for (const h of hits) L.push(`[source: ${h.source}]\n${h.text}`);
  return { text: L.join("\n"), clientIds: ids };
}
