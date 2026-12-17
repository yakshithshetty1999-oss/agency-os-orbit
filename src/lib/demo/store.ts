import { create } from "zustand";
import { persist } from "zustand/middleware";
import type * as D from "./data";
import type * as B from "./brandData";
import type * as M from "./brandMarketingData";
import type * as A from "./agencyManagementData";
import type * as F from "./financeData";
import { getAgencySeed } from "./seed.functions";

export const initialDemoState = () => ({
  clients: [] as D.Client[], employees: [] as D.Employee[], tasks: [] as D.Task[], campaigns: [] as D.Campaign[],
  approvals: [] as D.Approval[], invoices: [] as D.Invoice[], alerts: [] as D.Alert[], meetings: [] as D.Meeting[],
  reports: [] as D.Report[], messages: [] as D.Message[], automations: [] as D.Automation[], integrations: [] as D.Integration[],
  documents: [] as D.Doc[], findings: [] as D.Finding[],
  revenueTrend: [] as { month: string; revenue: number; expenses: number; profit: number }[],
  brands: [] as B.Brand[],
  marketingPlans: [] as M.MarketingPlan[],
  marketingStrategies: [] as M.MarketingStrategy[],
  brandGuidelines: [] as M.BrandGuideline[],
  contentStrategies: [] as M.ContentStrategy[],
  marketingChannels: [] as M.MarketingChannel[],
  marketingCalendarEvents: [] as M.MarketingCalendarEvent[],
  // Agency Management entities
  agencies: [] as A.Agency[],
  agencyAssignments: [] as A.AgencyAssignment[],
  agencyServices: [] as A.AgencyService[],
  agencyContracts: [] as A.AgencyContract[],
  agencyMembers: [] as A.AgencyMember[],
  agencyPerformanceReviews: [] as A.AgencyPerformanceReview[],
  // Finance entities
  budgets: [] as F.Budget[],
  expenses: [] as F.Expense[],
  revenue: [] as F.Revenue[],
  // marketingCampaigns removed - using canonical D.Campaign instead
  // Sample records are fetched after sign-in; false until they arrive.
  seeded: false,
  plan: "growth" as string,
  brandClientId: "evolving-apes",
  profile: { name: "Northwind Growth Co.", website: "northwind.agency", email: "hello@northwind.agency", phone: "+91 80 4567 8900", address: "3rd Floor, 12 Residency Road, Bengaluru 560025", currency: "INR", timezone: "Asia/Kolkata (IST)", brandColor: "Teal", notifyEmail: true, notifyWhatsapp: false, notifyDigest: true, twoFactor: true, sso: false },
});
export type DemoState = ReturnType<typeof initialDemoState>;

// Anyone who opened the demo before the owner was renamed has the old name
// frozen in their saved state; rewrite it on the way back in.
export const migratePersisted = (v: unknown): unknown =>
  typeof v === "string"
    ? v
        .replace(/Vikram Shetty/g, "Yakshith Shetty")
        .replace(/vikram@/gi, "yakshith@")
        .replace(/\bVikram\b/g, "Yakshith")
    : Array.isArray(v)
      ? v.map(migratePersisted)
      : v && typeof v === "object"
        ? Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, migratePersisted(x)]))
        : v;

type Store = DemoState & {
  update: <K extends keyof DemoState>(key: K, fn: (v: DemoState[K]) => DemoState[K]) => void;
  reset: () => void;
};

export const useDemo = create<Store>()(
  persist(
    (set) => ({
      ...initialDemoState(),
      update: (key, fn) => set((s) => ({ [key]: fn(s[key]) }) as Partial<Store>),
      reset: () => { set(initialDemoState()); void loadAgencySeed(true); },
    }),
    { name: "agency-os-demo-v1", version: 2, migrate: (state) => migratePersisted(state) as DemoState, skipHydration: true },
  ),
);

export const uid = (p: string) => `${p}${Math.random().toString(36).slice(2, 8)}`;
export const useClientName = () => {
  const clients = useDemo((s) => s.clients);
  return (id?: string) => clients.find((c) => c.id === id)?.name ?? "Internal";
};

/** Fill an empty workspace with the signed-in sample records; never overwrites saved work. */
export async function loadAgencySeed(force = false) {
  const s = useDemo.getState();
  if (!force && (s.seeded || s.clients.length || s.employees.length || s.brands.length || s.marketingPlans.length)) {
    if (!s.revenueTrend?.length) { try { const seed = await getAgencySeed(); useDemo.setState({ revenueTrend: seed.revenueTrend }); } catch { /* signed out */ } }
    return;
  }
  try {
    const seed = await getAgencySeed();
    // Also load demo brands, marketing data, agency management data, and finance data
    const { demoBrands } = await import("./brandData");
    const {
      demoMarketingPlans,
      demoMarketingStrategies,
      demoBrandGuidelines,
      demoContentStrategies,
      demoMarketingChannels,
      demoMarketingCalendarEvents
    } = await import("./brandMarketingData");
    const {
      demoAgencies,
      demoAgencyAssignments,
      demoAgencyServices,
      demoAgencyContracts,
      demoAgencyMembers,
      demoAgencyPerformanceReviews,
    } = await import("./agencyManagementData");
    const {
      demoBudgets,
      demoExpenses,
      demoRevenue,
    } = await import("./financeData");
    useDemo.setState({
      ...seed,
      brands: demoBrands,
      marketingPlans: demoMarketingPlans,
      marketingStrategies: demoMarketingStrategies,
      brandGuidelines: demoBrandGuidelines,
      contentStrategies: demoContentStrategies,
      marketingChannels: demoMarketingChannels,
      marketingCalendarEvents: demoMarketingCalendarEvents,
      agencies: demoAgencies,
      agencyAssignments: demoAgencyAssignments,
      agencyServices: demoAgencyServices,
      agencyContracts: demoAgencyContracts,
      agencyMembers: demoAgencyMembers,
      agencyPerformanceReviews: demoAgencyPerformanceReviews,
      budgets: demoBudgets,
      expenses: demoExpenses,
      revenue: demoRevenue,
      seeded: true
    });
  } catch { /* signed out: keep empty */ }
}
