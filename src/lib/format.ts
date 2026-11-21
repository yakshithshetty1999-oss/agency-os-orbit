export const inr = (n: number, opts: { compact?: boolean } = {}) => {
  if (opts.compact) {
    const a = Math.abs(n);
    if (a >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
    if (a >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
    if (a >= 1e3) return `₹${(n / 1e3).toFixed(1)}K`;
  }
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
};
export const num = (n: number) => new Intl.NumberFormat("en-IN").format(Math.round(n));
export const compact = (n: number) => {
  if (n >= 1e7) return `${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `${(n / 1e5).toFixed(2)} L`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.round(n));
};
export const pct = (n: number, d = 2) => `${n.toFixed(d)}%`;
export const roas = (revenue: number, spend: number) => (spend > 0 ? revenue / spend : 0);
export const fmtRoas = (r: number) => `${r.toFixed(2)}x`;

/** Brand-side marketing contribution, not company net profit or incremental revenue. */
export const marketingContribution = (revenue: number, adSpend: number, retainers: number, otherCosts: number) =>
  revenue - adSpend - retainers - otherCosts;

/** Contribution = Retainer Revenue − Direct Client Costs */
export const contribution = (retainer: number, directCosts: number) => retainer - directCosts;
/** Contribution Margin = (Contribution / Retainer Revenue) × 100 */
export const contributionMargin = (retainer: number, directCosts: number) =>
  retainer > 0 ? (contribution(retainer, directCosts) / retainer) * 100 : 0;

export const metrics = (m: { spend: number; impressions: number; clicks: number; purchases: number; revenue: number }) => ({
  ctr: m.impressions ? (m.clicks / m.impressions) * 100 : 0,
  cpc: m.clicks ? m.spend / m.clicks : 0,
  cpm: m.impressions ? (m.spend / m.impressions) * 1000 : 0,
  cpa: m.purchases ? m.spend / m.purchases : 0,
  roas: roas(m.revenue, m.spend),
  aov: m.purchases ? m.revenue / m.purchases : 0,
});

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
