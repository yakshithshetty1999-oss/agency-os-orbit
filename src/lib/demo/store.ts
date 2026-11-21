import { create } from "zustand";
import { persist } from "zustand/middleware";
import * as D from "./data";

const initial = () => ({
  clients: D.clients, employees: D.employees, tasks: D.tasks, campaigns: D.campaigns,
  approvals: D.approvals, invoices: D.invoices, alerts: D.alerts, meetings: D.meetings,
  reports: D.reports, messages: D.messages, automations: D.automations, integrations: D.integrations,
  documents: D.documents, findings: D.findings,
  plan: "growth" as string,
  brandClientId: "evolving-apes",
  profile: { name: "Northwind Growth Co.", website: "northwind.agency", email: "hello@northwind.agency", phone: "+91 80 4567 8900", address: "3rd Floor, 12 Residency Road, Bengaluru 560025", currency: "INR", timezone: "Asia/Kolkata (IST)", brandColor: "Teal", notifyEmail: true, notifyWhatsapp: false, notifyDigest: true, twoFactor: true, sso: false },
});
export type DemoState = ReturnType<typeof initial>;
type Store = DemoState & {
  update: <K extends keyof DemoState>(key: K, fn: (v: DemoState[K]) => DemoState[K]) => void;
  reset: () => void;
};

export const useDemo = create<Store>()(
  persist(
    (set) => ({
      ...initial(),
      update: (key, fn) => set((s) => ({ [key]: fn(s[key]) }) as Partial<Store>),
      reset: () => set(initial()),
    }),
    { name: "agency-os-demo-v1", skipHydration: true },
  ),
);

export const uid = (p: string) => `${p}${Math.random().toString(36).slice(2, 8)}`;
export const useClientName = () => {
  const clients = useDemo((s) => s.clients);
  return (id?: string) => clients.find((c) => c.id === id)?.name ?? "Internal";
};
