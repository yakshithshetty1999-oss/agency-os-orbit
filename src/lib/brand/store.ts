import { create } from "zustand";
import { persist } from "zustand/middleware";
import { emptyWorkspace } from "./data";
import { getBrandSeed } from "@/lib/demo/seed.functions";
import {
  can,
  type Workspace,
  type BrandRole,
  normalizeBrandRole,
  type Collection,
  type BrandApi,
  type Agency,
} from "./model";
export const brandId = (prefix = "b") => prefix + Math.random().toString(36).slice(2, 10);
export function approvalDecision(
  workspace: Workspace,
  approvalId: string,
  status: "Approved" | "Rejected" | "Changes requested",
  comment: string,
  actor: string,
  at: string,
): Workspace {
  const approval = workspace.approvals.find((a) => a.id === approvalId);
  if (!approval || approval.status !== "Pending") return workspace;
  return {
    ...workspace,
    approvals: workspace.approvals.map((a) =>
      a.id === approvalId
        ? { ...a, status, comments: [...a.comments, { by: actor, text: comment || status, at }] }
        : a,
    ),
    decisions: [
      {
        id: brandId("decision"),
        approvalId,
        date: at,
        agencyId: approval.agencyId,
        observation: "Blended sample ROAS 1.88x versus 2.20x target.",
        recommendation: approval.description,
        decision: status,
        actor,
        executionDate: "",
        taskId: workspace.deliverables.find((d) => d.agencyId === approval.agencyId)?.id ?? "",
        campaignId: workspace.campaigns.find((c) => c.agencyId === approval.agencyId)?.id ?? "",
        outcome: "Awaiting execution and measured outcome.",
        evidence:
          "23 Oct – 21 Nov 2026 sample data; ₹4,00,000 spend and ₹7,50,000 attributed revenue.",
      },
      ...workspace.decisions,
    ],
    activity: [
      {
        id: brandId("event"),
        at,
        actor,
        title: `${approval.title} — ${status}`,
        kind: "Decision",
        target: "/brand/decisions",
        agencyId: approval.agencyId,
      },
      ...workspace.activity,
    ],
  };
}
interface BrandStore {
  workspaces: Workspace[];
  activeId: string;
  role: BrandRole;
  setActive: (id: string) => void;
  setRole: (role: BrandRole) => void;
  update: (fn: (w: Workspace) => Workspace, event?: string) => void;
  createWorkspace: (profile: Workspace["profile"], id?: string) => string;
  decide: (
    id: string,
    status: "Approved" | "Rejected" | "Changes requested",
    comment: string,
  ) => void;
  reset: () => void;
}
export const initialBrandState = () => ({
  workspaces: [emptyWorkspace()],
  activeId: "evolving-apes",
  role: "Brand Owner" as BrandRole,
});
export const useBrandStore = create<BrandStore>()(
  persist(
    (set, get) => ({
      ...initialBrandState(),
      setActive: (activeId) => set({ activeId }),
      setRole: (role) => set({ role }),
      update: (fn, event) =>
        set((s) => ({
          workspaces: s.workspaces.map((w) => {
            if (w.id !== s.activeId) return w;
            const next = fn(w);
            return event
              ? {
                  ...next,
                  activity: [
                    {
                      id: brandId("event"),
                      at: new Date().toISOString(),
                      actor: w.profile.contact,
                      title: event,
                      kind: "Workspace",
                      target: "/brand/communication/activity",
                      agencyId: "",
                    },
                    ...next.activity,
                  ],
                }
              : next;
          }),
        })),
      createWorkspace: (profile, id = brandId("workspace")) => {
        if (!can(get().role, "admin")) return "";
        const base = emptyWorkspace(id, profile.name);
        const workspace: Workspace = {
          ...base,
          profile,
          campaigns: [],
          agencies: [],
          reports: [],
          deliverables: [],
          approvals: [],
          meetings: [],
          documents: [],
          invoices: [],
          expenses: [],
          payments: [],
          messages: [],
          team: [
            {
              id: brandId("team"),
              name: profile.contact,
              email: profile.email,
              role: "Brand Owner",
              status: "Active",
            },
          ],
          decisions: [],
          activity: [],
          notifications: [],
          insights: [],
          chats: [],
          onboarded: true,
        };
        set((s) => ({
          workspaces: [...s.workspaces, workspace],
          activeId: id,
          role: "Brand Owner",
        }));
        return id;
      },
      decide: (id, status, comment) => {
        if (!can(get().role, "approve")) return;
        get().update((w) =>
          approvalDecision(w, id, status, comment, w.profile.contact, new Date().toISOString()),
        );
      },
      reset: () => { set(initialBrandState()); void loadBrandSeeds(); },
    }),
    {
      name: "brand-os-demo-v1",
      version: 2,
      skipHydration: true,
      // v2: only Brand Owner and Brand Manager remain; map retired roles in saved data.
      migrate: (persisted) => {
        const st = (persisted ?? {}) as { role?: unknown; workspaces?: { team?: { role?: unknown }[] }[] };
        return {
          ...st,
          role: normalizeBrandRole(st.role),
          workspaces: (st.workspaces ?? []).map((w) => ({
            ...w,
            team: (w.team ?? []).map((m) => ({ ...m, role: normalizeBrandRole(m.role) })),
          })),
        } as never;
      },
    },
  ),
);
// Clearly separated demo adapter: no external traffic, no OAuth success, no credentials.
export const demoBrandApi: BrandApi = {
  getWorkspace: async (id) => {
    const w = useBrandStore.getState().workspaces.find((w) => w.id === id);
    if (!w) throw new Error("Workspace not found");
    return w;
  },
  decide: async (workspaceId, id, status, comment) => {
    const s = useBrandStore.getState();
    if (workspaceId !== s.activeId) throw new Error("Workspace mismatch");
    if (!can(s.role, "approve")) throw new Error("Approval permission required");
    s.decide(id, status, comment);
  },
  connectAgency: async (workspaceId, agency) => {
    const s = useBrandStore.getState();
    if (workspaceId !== s.activeId || !can(s.role, "admin"))
      throw new Error("Workspace administrator required");
    const record: Agency = {
      ...agency,
      id: brandId("agency"),
      contact: "Pending acceptance",
      status: "Invitation sent (demo)",
      start: "",
      end: "",
      retainer: 0,
      manager: "Unassigned",
      lastActivity: new Date().toISOString(),
      grants: [],
      team: [],
    };
    s.update(
      (w) => ({ ...w, agencies: [...w.agencies, record] }),
      "Agency invitation saved (demo)",
    );
  },
};
export function updateRecord(
  w: Workspace,
  collection: Collection,
  id: string,
  patch: Partial<Workspace[Collection][number]>,
): Workspace {
  return { ...w, [collection]: w[collection].map((r) => (r.id === id ? { ...r, ...patch } : r)) };
}

const isBlankShell = (w: Workspace) => !w.profile.website && !w.campaigns.length && !w.team.length;
/** Replace blank workspace shells with the signed-in sample workspace; saved work is never overwritten. */
export async function loadBrandSeeds() {
  const blanks = useBrandStore.getState().workspaces.filter(isBlankShell);
  await Promise.all(blanks.map(async (w) => {
    try {
      const seed = await getBrandSeed({ data: { id: w.id, name: w.profile.name || "Brand workspace" } });
      useBrandStore.setState((s) => ({ workspaces: s.workspaces.map((x) => (x.id === w.id && isBlankShell(x) ? seed : x)) }));
    } catch { /* signed out: keep the blank shell */ }
  }));
}
