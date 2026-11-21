import { metrics, roas, marketingContribution } from "@/lib/format";
import type { BrandCampaign, Workspace } from "./model";
import { PERIOD } from "./data";
const sum = (campaigns: BrandCampaign[], key: keyof BrandCampaign) =>
  campaigns.reduce((n, c) => n + (typeof c[key] === "number" ? Number(c[key]) : 0), 0);
export const totals = (c: BrandCampaign[]) => ({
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
// Deterministic demo daily rows sum exactly to campaign totals. Dates/filters select those rows.
export function dailySeries(c: BrandCampaign[]) {
  const t = totals(c);
  const weights = Array.from(
    { length: 30 },
    (_, i) => 1 + 0.22 * Math.sin(i / 3) + 0.1 * Math.cos(i / 1.8),
  );
  const total = weights.reduce((a, b) => a + b, 0);
  const values = (n: number) => {
    let cumulative = 0;
    return weights.map((v, i) => {
      const previous = cumulative;
      cumulative =
        i === 29 ? n : Math.round((weights.slice(0, i + 1).reduce((a, b) => a + b, 0) / total) * n);
      return cumulative - previous;
    });
  };
  const spend = values(t.spend),
    revenue = values(t.revenue),
    purchases = values(t.purchases);
  return weights.map((_, i) => {
    const date = new Date(PERIOD.start + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() + i);
    const s = spend[i] ?? 0,
      r = revenue[i] ?? 0;
    return {
      date: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }),
      spend: s,
      revenue: r,
      purchases: purchases[i] ?? 0,
      roas: roas(r, s),
    };
  });
}
export function filteredCampaigns(
  c: BrandCampaign[],
  channel: string,
  start: string,
  end: string,
): BrandCampaign[] {
  const count = dailySeries(c).filter((d) => d.date >= start && d.date <= end).length;
  const scale = count / 30;
  return c
    .filter((c) => channel === "All channels" || c.platform === channel)
    .map((c) => ({
      ...c,
      ...Object.fromEntries(
        [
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
        ].map((key) => [key, Math.round(Number(c[key as keyof BrandCampaign]) * scale)]),
      ),
    }));
}
export function brandFinance(w: Workspace) {
  const t = totals(w.campaigns),
    retainers = w.agencies
      .filter((a) => a.status === "Connected")
      .reduce((n, a) => n + a.retainer, 0),
    other = w.expenses
      .filter((e) => !["Advertising", "Retainer"].includes(e.category))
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
