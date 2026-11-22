import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Agency, Message } from "./model";

export type BrandLogAction = "viewed" | "clicked" | "changed" | "created" | "deleted" | "message";
export interface BrandLog {
  id: string;
  workspaceId: string;
  at: string;
  actor: string;
  role: string;
  action: BrandLogAction;
  detail: string;
  path: string;
  demo?: boolean;
}

const ago = (m: number) => new Date(Date.now() - m * 60000).toISOString();
const seed = (workspaceId: string): BrandLog[] =>
  ([
    [8, "Ananya Mehta (Demo)", "Brand Owner", "viewed", "Opened Business Overview", "/brand/dashboard"],
    [15, "Ananya Mehta (Demo)", "Brand Owner", "changed", "Approved campaign “Diwali Gifting Sprint”", "/brand/approvals"],
    [32, "Rohan Iyer (Demo)", "Marketing Manager", "clicked", "Clicked “Export CSV” on Marketing Reports", "/brand/marketing/reports"],
    [47, "Rohan Iyer (Demo)", "Marketing Manager", "viewed", "Opened Performance Dashboard", "/brand/marketing/performance"],
    [70, "Kavya Desai (Demo)", "Finance Manager", "changed", "Marked invoice INV-2026-118 as paid (₹1,20,000)", "/brand/business/invoices"],
    [95, "Kavya Desai (Demo)", "Finance Manager", "viewed", "Opened Expenses", "/brand/business/expenses"],
    [130, "Ananya Mehta (Demo)", "Brand Owner", "created", "Invited Sameer Joshi as Viewer", "/brand/settings/team"],
    [180, "Sameer Joshi (Demo)", "Viewer", "viewed", "Opened Marketing Contribution", "/brand/marketing-overview"],
    [240, "Rohan Iyer (Demo)", "Marketing Manager", "clicked", "Sent message to Northwind Growth Co.", "/brand/communication/messages"],
    [320, "Ananya Mehta (Demo)", "Brand Owner", "changed", "Changed Rohan Iyer’s role to Marketing Manager", "/brand/settings/team"],
    [420, "Ananya Mehta (Demo)", "Brand Owner", "deleted", "Removed draft brief “Winter teaser”", "/brand/deliverables"],
    [600, "Kavya Desai (Demo)", "Finance Manager", "changed", "Updated November marketing budget to ₹4,00,000", "/brand/marketing/budget"],
  ] as const).map(([m, actor, role, action, detail, path], i) => ({
    id: `seed-${workspaceId}-${i}`, workspaceId, at: ago(m), actor, role, action, detail, path, demo: true,
  }));

/** Adds the actual active-workspace conversation history without exposing another workspace. */
export function makeBrandMessageLogs(
  workspaceId: string,
  messages: Message[],
  agencies: Pick<Agency, "id" | "name">[],
): BrandLog[] {
  return messages.map((message) => {
    const agency = agencies.find((item) => item.id === message.agencyId);
    return {
      id: `message-${workspaceId}-${message.id}`,
      workspaceId,
      at: message.at,
      actor: message.author,
      role: "Conversation",
      action: "message",
      detail: `${agency?.name ?? "Agency conversation"} · ${message.text}`,
      path: "/brand/communication/messages",
      demo: true,
    };
  });
}

interface LogStore {
  logs: BrandLog[];
  seeded: string[];
  add: (l: Omit<BrandLog, "id" | "at">) => void;
  ensureSeed: (workspaceId: string) => void;
}
export const useBrandLogs = create<LogStore>()(
  persist(
    (set, get) => ({
      logs: [],
      seeded: [],
      add: (l) =>
        set((s) => ({
          logs: [{ ...l, id: Math.random().toString(36).slice(2), at: new Date().toISOString() }, ...s.logs].slice(0, 1000),
        })),
      ensureSeed: (id) => {
        if (get().seeded.includes(id)) return;
        set((s) => ({ seeded: [...s.seeded, id], logs: [...s.logs, ...seed(id)] }));
      },
    }),
    { name: "brand-os-logs" },
  ),
);
