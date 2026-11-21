import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { KnowledgeDoc } from "@/lib/assistant/engine";
import type { AgencyMode, AgencyRule, Risk } from "./engine";

export interface AgencyDoc extends KnowledgeDoc { collection: string; access: "All agency" | "Owners & managers" }
export interface AgencyGoal { id: string; scope: string; label: string; target: number; current: number; unit: "₹" | "x" | "%" | "#" }
export interface AgencyLog { id: string; at: string; actor: string; action: string; risk: Risk; status: "Succeeded" | "Failed" | "Cancelled"; detail: string; clientId: string }
export interface AgencyAssistantState {
  actingAs: string; docs: AgencyDoc[]; memory: { id: string; kind: string; text: string }[]; goals: AgencyGoal[]; targets: Record<string, number>;
  rules: AgencyRule[]; alertStatus: Record<string, "Acknowledged" | "Resolved">; log: AgencyLog[]; drafts: { id: string; clientId: string; title: string; body: string; at: string; status: "Draft" | "Posted" }[];
  settings: { modes: Record<AgencyMode, boolean>; premiumAddon: boolean; enterprise: boolean; quietStart: string; quietEnd: string; maxPerDay: number; consent: boolean; escalation: string; channels: Record<string, boolean> };
  usage: { month: string; messages: number; docs: number };
}
export const aaid = (p = "x") => p + Math.random().toString(36).slice(2, 10);
const initial = (): AgencyAssistantState => ({
  actingAs: "e1",
  docs: [
    { id: "k1", name: "Northwind creative testing framework.md", category: "Creative framework", collection: "Frameworks", access: "All agency", size: 1800, status: "Ready", uploadedAt: "2026-10-12T10:00:00Z", text: "Creative testing framework (Northwind).\n\nEvaluate every ad on: Hook (first 3 seconds stop rate, target hook rate > 30%), Problem identification, Product positioning, Benefits, Features/ingredients, Social proof, Offer, Visual execution, CTA.\n\nTesting rules: test one variable at a time; minimum ₹15,000 spend or 50 link clicks per variant before judging; kill variants with CTR below 0.8% after threshold; scale winners by 20% every 3 days.\n\nFatigue signals: frequency above 3.0 with CTR falling 20%+ week on week; CPM rising while CTR falls. Refresh hooks every 21 days for prospecting." },
    { id: "k2", name: "Performance optimisation SOP.md", category: "SOP", collection: "SOPs", access: "All agency", size: 1300, status: "Ready", uploadedAt: "2026-09-01T10:00:00Z", text: "Weekly optimisation SOP.\n\nMonday: pull last 7 days vs previous 7. Flag campaigns with ROAS 15% below client target or CPA 20% above limit.\n\nWasted spend: any ad set with spend above 2x target CPA and zero purchases is paused after media buyer review (requires client approval for budgets above ₹50,000/week).\n\nReporting standard: lead with business outcome, then 3 insights, then next actions with owners and dates." },
    { id: "k3", name: "Client communication templates.md", category: "Communication template", collection: "Templates", access: "All agency", size: 900, status: "Ready", uploadedAt: "2026-08-20T10:00:00Z", text: "Performance issue update template: 1) What happened in one sentence with the number. 2) What we checked. 3) What we're doing next and when. 4) What we need from you. Tone: calm, specific, no jargon, no blame." },
  ],
  memory: [
    { id: "m1", kind: "Agency", text: "Northwind Growth Co. — performance marketing, creative and CRO agency in Bengaluru for D2C brands." },
    { id: "m2", kind: "Reporting standard", text: "Weekly reports every Monday; compare last 7 days vs previous 7; business outcome first." },
    { id: "m3", kind: "Communication style", text: "Clear, calm, data-led client updates; WhatsApp for quick updates, email for reports." },
  ],
  goals: [
    { id: "g1", scope: "Agency", label: "Monthly retainer revenue", target: 600000, current: 475000, unit: "₹" },
    { id: "g2", scope: "Agency", label: "New clients this quarter", target: 3, current: 1, unit: "#" },
    { id: "g3", scope: "Agency", label: "Client retention", target: 95, current: 80, unit: "%" },
    { id: "g4", scope: "evolving-apes", label: "Evolving Apes ROAS", target: 2.2, current: 1.88, unit: "x" },
    { id: "g5", scope: "roz-health", label: "ROZ Health monthly revenue", target: 2000000, current: 1950000, unit: "₹" },
  ],
  targets: { "evolving-apes": 2.2, "aora-spectrum": 2.5, "roz-health": 2.8, "gut-odos": 2.4, "kaveri-naturals": 2.0 },
  rules: [
    { id: "r1", kind: "roas_below_target", threshold: 0, enabled: true },
    { id: "r2", kind: "cpa_above", threshold: 1500, enabled: true },
    { id: "r3", kind: "budget_used_above", threshold: 90, enabled: true },
    { id: "r4", kind: "overdue_tasks", threshold: 1, enabled: true },
    { id: "r5", kind: "overdue_invoices", threshold: 1, enabled: true },
    { id: "r6", kind: "pending_approvals", threshold: 1, enabled: true },
    { id: "r7", kind: "renewal_within_days", threshold: 45, enabled: true },
    { id: "r8", kind: "workload_above", threshold: 85, enabled: true },
  ],
  alertStatus: {}, log: [], drafts: [],
  settings: { modes: { Ask: true, Analyse: true, Manage: true, Communicate: true, Execute: true }, premiumAddon: true, enterprise: false, quietStart: "21:00", quietEnd: "08:00", maxPerDay: 8, consent: false, escalation: "Agency Owner", channels: { inApp: true, email: false, whatsapp: false, phone: false } },
  usage: { month: new Date().toISOString().slice(0, 7), messages: 0, docs: 0 },
});
export const useAgencyAssistant = create<AgencyAssistantState & { set: (fn: (s: AgencyAssistantState) => Partial<AgencyAssistantState>) => void; reset: () => void }>()(
  persist((set) => ({ ...initial(), set: (fn) => set((s) => fn(s)), reset: () => set(initial()) }), { name: "agency-os-assistant-v1", version: 1, skipHydration: true }),
);
