// Product C local demo state, keyed by Brand OS workspace id (conversations live in Cloud per user).
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AlertRule, Goal, KnowledgeDoc, Mode, Risk } from "./engine";

export interface AssistantTask { id: string; title: string; assignee: string; due: string; status: "Open" | "Done"; recurring: string; reminder: boolean; source: "AI assistant" | "Manual"; createdAt: string }
export interface MemoryItem { id: string; kind: string; text: string }
export interface LogEntry { id: string; at: string; actor: string; action: string; risk: Risk; status: "Succeeded" | "Failed" | "Cancelled"; detail: string }
export interface AssistantSettings { modes: Record<Mode, boolean>; premiumAddon: boolean; quietStart: string; quietEnd: string; maxPerDay: number; consent: boolean; channels: Record<string, boolean> }
export interface AssistantSpace { tasks: AssistantTask[]; goals: Goal[]; docs: KnowledgeDoc[]; memory: MemoryItem[]; rules: AlertRule[]; alertStatus: Record<string, "Acknowledged" | "Resolved">; log: LogEntry[]; settings: AssistantSettings; usage: { month: string; messages: number; docs: number } }

export const aid = (p = "a") => p + Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();
export function defaultSpace(workspaceId: string): AssistantSpace {
  const demo = workspaceId === "evolving-apes";
  return {
    tasks: demo
      ? [
          { id: "t1", title: "Review November agency report", assignee: "Rohan Mehta", due: "2026-11-24", status: "Open", recurring: "None", reminder: true, source: "Manual", createdAt: "2026-11-18T09:00:00Z" },
          { id: "t2", title: "Confirm Hero Dose launch creatives", assignee: "Sana Kapoor", due: "2026-11-19", status: "Open", recurring: "None", reminder: false, source: "Manual", createdAt: "2026-11-15T09:00:00Z" },
        ]
      : [],
    goals: demo
      ? [
          { id: "g1", label: "Monthly revenue", metric: "revenue", target: 1000000, manualCurrent: 0 },
          { id: "g2", label: "ROAS target", metric: "roas", target: 2.2, manualCurrent: 0 },
          { id: "g3", label: "CAC target", metric: "cac", target: 1500, manualCurrent: 0 },
          { id: "g4", label: "Website traffic", metric: "visits", target: 30000, manualCurrent: 0 },
          { id: "g5", label: "Hero Dose launch (pre-orders)", metric: "custom", target: 500, manualCurrent: 120 },
        ]
      : [],
    docs: demo
      ? [
          { id: "d1", name: "Evolving Apes brand guidelines.md", category: "Brand guidelines", size: 1400, status: "Ready", uploadedAt: "2026-11-02T10:00:00Z", text: "Brand voice: bold, playful and science-backed. We speak like a knowledgeable gym buddy, never like a doctor. Avoid medical claims such as cure or treat.\n\nVisual identity: forest green and off-white, real people, natural light, no stock imagery. Always show the product in use.\n\nAudience: urban Indians aged 22-40 who train 3+ times a week and want clean, convenient nutrition." },
          { id: "d2", name: "Hero Dose product sheet.md", category: "Product catalogue", size: 1100, status: "Ready", uploadedAt: "2026-11-10T10:00:00Z", text: "Hero Dose: daily greens + adaptogen powder, 30 servings, MRP ₹2,499. Key benefits: energy without crash, digestion support, 12 superfoods. Launch target: December 2026.\n\nPositioning: the easiest daily health habit for busy people. Hook ideas: 'one scoop, done', 'greens that taste good'. Proof points: third-party lab tested, FSSAI approved." },
        ]
      : [],
    memory: demo
      ? [
          { id: "m1", kind: "Business goal", text: "Reach ₹10 lakh monthly revenue with ROAS of at least 2.2x." },
          { id: "m2", kind: "Reporting preference", text: "Weekly summaries every Monday; compare with the previous 7 days." },
          { id: "m3", kind: "Product", text: "Hero Dose launches in December 2026." },
        ]
      : [],
    rules: [
      { id: "r1", kind: "roas_below", threshold: 2, enabled: true },
      { id: "r2", kind: "cpa_above", threshold: 1200, enabled: true },
      { id: "r3", kind: "ctr_below", threshold: 1, enabled: true },
      { id: "r4", kind: "budget_used_above", threshold: 90, enabled: true },
      { id: "r5", kind: "pending_approvals", threshold: 1, enabled: true },
      { id: "r6", kind: "overdue_deliverables", threshold: 1, enabled: true },
    ],
    alertStatus: {},
    log: [],
    settings: { modes: { Ask: true, Analyse: true, Manage: true, Communicate: true, Execute: true }, premiumAddon: demo, quietStart: "21:00", quietEnd: "08:00", maxPerDay: 5, consent: false, channels: { inApp: true, email: false, whatsapp: false, phone: false } },
    usage: { month: now().slice(0, 7), messages: 0, docs: 0 },
  };
}
interface Store { spaces: Record<string, AssistantSpace>; mutate: (workspaceId: string, fn: (s: AssistantSpace) => AssistantSpace) => void; resetSpace: (workspaceId: string) => void }
export const useAssistantStore = create<Store>()(
  persist(
    (set) => ({
      spaces: {},
      mutate: (id, fn) => set((s) => ({ spaces: { ...s.spaces, [id]: fn(s.spaces[id] ?? defaultSpace(id)) } })),
      resetSpace: (id) => set((s) => ({ spaces: { ...s.spaces, [id]: defaultSpace(id) } })),
    }),
    { name: "brand-os-assistant-v1", version: 1, skipHydration: true },
  ),
);
