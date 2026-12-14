// Pure My Marketing Workspace rules (tested). The database enforces the same
// approval and sharing authority in triggers, so a server service can reuse this.

export const MARKETING_CHANNELS = ["Meta Ads", "Google Ads", "GA4", "SEO", "Shopify"] as const;
export type MarketingChannel = (typeof MARKETING_CHANNELS)[number];

export const INSIGHT_STATUSES = ["Draft", "Submitted", "Approved", "Revision Required"] as const;
export const REPORT_STATUSES = ["Draft", "Submitted", "Approved", "Revision Required"] as const;
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;

/** Raw numbers as delivered by a platform. Absent means "we have no data", never zero. */
export interface RawMetrics {
  spend?: number;
  impressions?: number;
  reach?: number;
  linkClicks?: number;
  clicks?: number;
  landingViews?: number;
  addToCart?: number;
  initiateCheckout?: number;
  purchases?: number;
  purchaseValue?: number;
  storeRevenue?: number;
}

export interface DerivedMetrics {
  spend: number | null;
  impressions: number | null;
  reach: number | null;
  frequency: number | null;
  cpm: number | null;
  linkClicks: number | null;
  ctr: number | null;
  conversionRate: number | null;
  cpc: number | null;
  lpv: number | null;
  addToCart: number | null;
  initiateCheckout: number | null;
  purchases: number | null;
  purchaseValue: number | null;
  storeRevenue: number | null;
  cpa: number | null;
  roas: number | null;
}

const positive = (n: number | undefined): number | null => (typeof n === "number" && n > 0 ? n : null);
const rate = (a: number | null, b: number | null) => (a !== null && b !== null && b > 0 ? a / b : null);

/**
 * Derived marketing metrics. Every ratio is null when its inputs are missing,
 * so the UI can never display an invented ROAS, CPA or CTR.
 */
export function deriveMetrics(m: RawMetrics): DerivedMetrics {
  const spend = positive(m.spend);
  const impressions = positive(m.impressions);
  const reach = positive(m.reach);
  const clicks = positive(m.clicks ?? m.linkClicks);
  const linkClicks = positive(m.linkClicks ?? m.clicks);
  const purchases = positive(m.purchases);
  const conversionPurchases =
    typeof m.purchases === "number" && Number.isFinite(m.purchases) && m.purchases >= 0
      ? m.purchases
      : null;
  const purchaseValue = positive(m.purchaseValue ?? m.storeRevenue);
  const storeRevenue = positive(m.storeRevenue ?? m.purchaseValue);
  return {
    spend,
    impressions,
    reach,
    frequency: rate(impressions, reach),
    cpm: spend !== null && impressions !== null ? (spend / impressions) * 1000 : null,
    linkClicks,
    ctr: clicks !== null && impressions !== null ? (clicks / impressions) * 100 : null,
    conversionRate:
      clicks !== null && conversionPurchases !== null
        ? (conversionPurchases / clicks) * 100
        : null,
    cpc: rate(spend, clicks),
    lpv: positive(m.landingViews),
    addToCart: positive(m.addToCart),
    initiateCheckout: positive(m.initiateCheckout),
    purchases,
    purchaseValue,
    storeRevenue,
    cpa: rate(spend, purchases),
    roas: rate(purchaseValue, spend),
  };
}

/** True when nothing at all was reported, so the panel must say "no data". */
export const hasAnyData = (m: RawMetrics) => Object.values(m).some((v) => typeof v === "number" && v > 0);

/** Percentage change from the previous period; null when either side is missing. */
export function periodDelta(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

export interface WorkflowItem {
  status: string;
  created_by: string;
  reviewer_id: string | null;
  shared_with_brand?: boolean;
}
export interface Actor {
  userId: string;
  isReviewer: boolean;
  isManager: boolean;
  canShare: boolean;
}

/** Statuses the acting person may move an insight or report to. */
export function nextWorkflowStatuses(item: WorkflowItem, who: Actor): string[] {
  const author = item.created_by === who.userId;
  const decides = who.isReviewer || who.isManager;
  const out: string[] = [];
  switch (item.status) {
    case "Draft":
      if (author || who.isManager) out.push("Submitted");
      break;
    case "Submitted":
      if (decides && !author) out.push("Approved", "Revision Required");
      break;
    case "Revision Required":
      if (author || who.isManager) out.push("Submitted", "Draft");
      break;
    case "Approved":
      break;
  }
  return out;
}

/** Only the author (or a manager) may edit the content of a draft or rejected item. */
export function canEditContent(item: WorkflowItem, who: Actor): boolean {
  if (item.status === "Approved") return false;
  if (item.status === "Submitted") return who.isManager;
  return item.created_by === who.userId || who.isManager;
}

/** A report reaches the brand only once approved, by someone allowed to share it. */
export function canShareWithBrand(item: WorkflowItem, who: Actor): boolean {
  return item.status === "Approved" && !item.shared_with_brand && (who.canShare || who.isReviewer || who.isManager);
}

/** Clients this person may open: assigned list, plus clients they have work on. */
export function scopedClientIds<T extends { id: string }>(
  clients: T[],
  access: { seesAll: boolean; assignedIds: string[]; workedClientIds: string[] },
): string[] {
  const ids = clients.map((c) => c.id);
  if (access.seesAll) return ids;
  const allowed = new Set([...access.assignedIds, ...access.workedClientIds]);
  return ids.filter((id) => allowed.has(id));
}

/** Deterministic daily series for the labelled sample period (no live platform call). */
export function sampleDailySeries(spend: number, revenue: number, days: number) {
  const out: { day: number; spend: number; revenue: number; roas: number }[] = [];
  for (let i = 0; i < days; i++) {
    const wave = 1 + 0.18 * Math.sin(i / 3.2);
    const daySpend = Math.round((spend / days) * wave);
    const dayRevenue = Math.round((revenue / days) * wave * (1 + 0.06 * Math.cos(i / 2.5)));
    out.push({ day: i + 1, spend: daySpend, revenue: dayRevenue, roas: daySpend > 0 ? +(dayRevenue / daySpend).toFixed(2) : 0 });
  }
  return out;
}
