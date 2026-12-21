import { metrics, roas, marketingContribution } from "@/lib/format";
import type { BrandCampaign } from "./model";
import { PERIOD } from "./data";
type CampaignNumbers = Partial<Pick<BrandCampaign, "spend" | "revenue" | "impressions" | "reach" | "clicks" | "visits" | "purchases" | "atc" | "checkout" | "newCustomers">>;
const sum = (campaigns: CampaignNumbers[], key: keyof CampaignNumbers) =>
  campaigns.reduce((n, c) => n + (typeof c[key] === "number" ? Number(c[key]) : 0), 0);
export const totals = (c: CampaignNumbers[]) => ({
  spend: sum(c, "spend"),
  revenue: sum(c, "revenue"),
  impressions: sum(c, "impressions"),
  reach: sum(c, "reach"),
  clicks: sum(c, "clicks"),
  visits: sum(c, "visits"),
  purchases: sum(c, "purchases"),
  atc: sum(c, "atc"),
  checkout: sum(c, "checkout"),
  newCustomers: sum(c, "newCustomers"),
});
const metricKeys = [
  "spend",
  "revenue",
  "impressions",
  "reach",
  "clicks",
  "visits",
  "purchases",
  "atc",
  "checkout",
  "newCustomers",
] as const;
const distribute = (n: number, weights: number[]) => {
  const total = weights.reduce((a, b) => a + b, 0);
  let running = 0,
    prior = 0;
  return weights.map((weight, i) => {
    running += weight;
    const current = i === 29 ? n : Math.round((running / total) * n);
    const value = current - prior;
    prior = current;
    return value;
  });
};
function campaignDaily(c: CampaignNumbers) {
  const weights = Array.from(
    { length: 30 },
    (_, i) => 1 + 0.22 * Math.sin(i / 3) + 0.1 * Math.cos(i / 1.8),
  );
  const values = Object.fromEntries(
    metricKeys.map((key) => [
      key,
      distribute(
        c[key] ?? 0,
        key === "revenue"
          ? weights.map((w, i) => w * (1.08 - i * 0.005 + 0.07 * Math.cos(i / 2.2)))
          : weights,
      ),
    ]),
  ) as Record<(typeof metricKeys)[number], number[]>;
  return weights.map((_, i) => {
    const date = new Date(PERIOD.start + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() + i);
    const row = Object.fromEntries(metricKeys.map((key) => [key, values[key][i] ?? 0])) as Record<
      (typeof metricKeys)[number],
      number
    >;
    return {
      date: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }),
      ...row,
      roas: roas(row.revenue, row.spend),
    };
  });
}
// Chart, table and KPI date filters all select the exact same deterministic sample rows.
export function dailySeries(c: CampaignNumbers[]) {
  const template = campaignDaily({
    ...totals([]),
  });
  const all = c.map(campaignDaily);
  return template.map((row, i) => {
    const sums = Object.fromEntries(
      metricKeys.map((key) => [key, all.reduce((n, days) => n + (days[i]?.[key] ?? 0), 0)]),
    ) as Record<(typeof metricKeys)[number], number>;
    return { ...row, ...sums, roas: roas(sums.revenue, sums.spend) };
  });
}
export function filteredCampaigns(
  c: BrandCampaign[],
  channel: string,
  start: string,
  end: string,
): BrandCampaign[] {
  return c
    .filter((c) => channel === "All channels" || c.platform === channel)
    .map((c) => {
      const days = campaignDaily(c).filter((d) => d.date >= start && d.date <= end);
      const sums = Object.fromEntries(
        metricKeys.map((key) => [key, days.reduce((n, d) => n + d[key], 0)]),
      ) as Record<(typeof metricKeys)[number], number>;
      return { ...c, ...sums };
    });
}
export const changePercent = (current: number, previous: number) =>
  previous ? (current / previous - 1) * 100 : 0;
export function performanceCards(c: BrandCampaign[]) {
  const t = totals(c),
    m = metrics(t);
  const p = {
    ...t,
    spend: t.spend * 0.875,
    revenue: t.revenue * 0.92,
    impressions: (t.impressions * 11) / 12,
    reach: (t.reach * 620) / 650,
    clicks: (t.clicks * 286) / 300,
    visits: (t.visits * 25636) / 25000,
    purchases: (t.purchases * 282) / 300,
    atc: (t.atc * 1750) / 2060,
    checkout: t.checkout * 0.9,
    newCustomers: t.newCustomers,
  };
  const pm = metrics(p);
  const money = (n: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(n);
  const number = (n: number) =>
    new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);
  const percentage = (n: number) => n.toFixed(2) + "%";
  const ratio = (a: number, b: number) => (b ? a / b : 0);
  const defs: [string, number, number, (n: number) => string, string, boolean][] = [
    ["Total ad spend", t.spend, p.spend, money, "Sample advertising expenditure", true],
    ["Revenue", t.revenue, p.revenue, money, "Attributed revenue, not incremental sales", false],
    ["ROAS", m.roas, pm.roas, (n) => n.toFixed(2) + "x", "Attributed revenue / ad spend", false],
    [
      "CAC",
      ratio(t.spend, t.newCustomers),
      ratio(p.spend, p.newCustomers),
      money,
      "Ad spend / sample new customers",
      true,
    ],
    ["CPA", m.cpa, pm.cpa, money, "Ad spend / purchases", true],
    ["AOV", m.aov, pm.aov, money, "Revenue / purchases", false],
    ["CPM", m.cpm, pm.cpm, money, "Ad spend / impressions × 1,000", true],
    ["CPC", m.cpc, pm.cpc, money, "Ad spend / clicks", true],
    ["CTR", m.ctr, pm.ctr, percentage, "Clicks / impressions × 100", false],
    [
      "Conversion rate",
      ratio(t.purchases, t.visits) * 100,
      ratio(p.purchases, p.visits) * 100,
      percentage,
      "Purchases / website visits × 100",
      false,
    ],
    ["Impressions", t.impressions, p.impressions, number, "Sample delivered ad impressions", false],
    [
      "Reach",
      t.reach,
      p.reach,
      number,
      "Illustrative reach; cross-platform deduplication unavailable",
      false,
    ],
    ["Purchases", t.purchases, p.purchases, number, "Sample attributed purchases", false],
    ["Add to cart", t.atc, p.atc, number, "Sample add-to-cart events", false],
    [
      "Initiate checkout",
      t.checkout,
      p.checkout,
      number,
      "Sample initiated checkout events",
      false,
    ],
  ];
  return [
    ...defs.map(([label, value, previous, format, definition, inverse]) => ({
      label,
      value: format(value),
      previous: format(previous),
      change: changePercent(value, previous),
      definition,
      inverse,
    })),
    {
      label: "LTV",
      value: "Not available",
      previous: "No cohort data",
      change: 0,
      definition: "Lifetime value needs customer cohort data and is not fabricated.",
      inverse: false,
    },
  ];
}
export function brandFinance(w: {
  campaigns: CampaignNumbers[];
  agencies: { status: string; retainer?: number }[];
  expenses: { category: string; amount: number }[];
  invoices: { status: string; amount: number }[];
}) {
  const t = totals(w.campaigns),
    // Agency retainers from agency records (source of truth for retainer amounts)
    // Accept both "Active" (demo agencies) and "Connected" (seed workspace)
    retainers = w.agencies
      .filter((a) => a.status === "Active" || a.status === "Connected")
      .reduce((n, a) => n + (a.retainer ?? 0), 0),
    // Other marketing expenses from expense ledger EXCLUDING:
    // - Agency Fees (already counted in retainers)
    // - Advertising (already counted in campaign spend t.spend)
    // - Retainer category (legacy, same as Agency Fees)
    other = w.expenses
      .filter((e) => !["Advertising", "Agency Fees", "Retainer"].includes(e.category))
      .reduce((n, e) => n + e.amount, 0);
  return {
    ...t,
    retainers,
    other,
    contribution: marketingContribution(t.revenue, t.spend, retainers, other),
    outstanding: w.invoices.filter((i) => i.status !== "Paid").reduce((n, i) => n + i.amount, 0),
  };
}
export const campaignMetrics = (c: BrandCampaign) => metrics(c);
export function forecast(spend: number, scenario: string) {
  const rate = scenario === "Conservative" ? 1.5 : scenario === "Optimistic" ? 2.25 : 1.875;
  return { spend, revenue: Math.round(spend * rate), roas: rate };
}
