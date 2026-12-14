import type { Ad, AdSet, Campaign } from "./data";

function allocateInteger(total: number, weights: readonly number[]): number[] {
  const roundedTotal = Math.round(total);
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
  const quotas = weights.map((weight) => (roundedTotal * weight) / weightTotal);
  const allocated = quotas.map(Math.floor);
  const remainder = roundedTotal - allocated.reduce((sum, value) => sum + value, 0);
  const order = quotas
    .map((quota, index) => ({ index, fraction: quota - Math.floor(quota) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);

  for (let i = 0; i < remainder; i++) {
    const index = order[i]?.index;
    if (index !== undefined) allocated[index] = (allocated[index] ?? 0) + 1;
  }

  return allocated;
}

/** Ad sets and ads are derived from campaigns so no sample records are bundled. */
export function deriveAdSets(campaigns: Campaign[]): AdSet[] {
  const split = (cp: Campaign, parts: [string, string, number][]): AdSet[] => {
    const shares = parts.map(([, , fraction]) => fraction);
    const clicks = allocateInteger(
      cp.clicks,
      parts.map(([, , fraction], i) => fraction * (1 + (i - 1) * 0.08)),
    );
    const purchaseShares = parts.map(
      ([, , fraction], i) => fraction * (1.1 - i * 0.1),
    );
    const spend = allocateInteger(cp.spend, shares);
    const impressions = allocateInteger(cp.impressions, shares);
    const purchases = allocateInteger(cp.purchases, purchaseShares);
    const revenue = allocateInteger(cp.revenue, purchaseShares);

    return parts.map(([name, audience], i) => ({
      id: `${cp.id}-as${i + 1}`,
      campaignId: cp.id,
      name,
      audience,
      spend: spend[i] ?? 0,
      impressions: impressions[i] ?? 0,
      clicks: clicks[i] ?? 0,
      purchases: purchases[i] ?? 0,
      revenue: revenue[i] ?? 0,
    }));
  };
  return campaigns.flatMap((cp) => split(cp, [["Broad 18–44", "Broad, India Tier 1+2", 0.5], ["Lookalike 3% Purchasers", "LAL 3% — 180d buyers", 0.3], ["Interest Stack", "Interests: fitness, D2C", 0.2]]));
}
const hooks = ["“I stopped buying from big brands…”", "Founder story — 30s", "Before / after split", "Price anchor: under ₹999", "Unboxing ASMR", "Doctor explains in 15s"];
const formats: Ad["format"][] = ["UGC", "Video", "Static", "Carousel"];
export function deriveAds(adSets: AdSet[]): Ad[] {
  return adSets.flatMap((s, si) => {
    const shares = [0.55, 0.45];
    const spend = allocateInteger(s.spend, shares);
    const impressions = allocateInteger(s.impressions, shares);
    const clicks = allocateInteger(
      s.clicks,
      shares.map((share, i) => share * (i ? 0.85 : 1.12)),
    );
    const purchaseShares = shares.map((share, i) => share * (i ? 0.8 : 1.16));
    const purchases = allocateInteger(s.purchases, purchaseShares);
    const revenue = allocateInteger(s.revenue, purchaseShares);

    return shares.map((_, i) => ({
      id: `${s.id}-ad${i + 1}`,
      adSetId: s.id,
      name: `${formats[(si + i) % 4]} — ${hooks[(si + i) % hooks.length]!.replace(/[“”]/g, "").slice(0, 28)}`,
      format: formats[(si + i) % 4]!,
      hook: hooks[(si + i) % hooks.length]!,
      spend: spend[i] ?? 0,
      impressions: impressions[i] ?? 0,
      clicks: clicks[i] ?? 0,
      purchases: purchases[i] ?? 0,
      revenue: revenue[i] ?? 0,
      hue: (si * 47 + i * 120) % 360,
    }));
  });
}

import { useMemo } from "react";
import { useDemo } from "./store";
/** Ad sets and ads for the signed-in workspace's campaigns. */
export function useAdData() {
  const campaigns = useDemo((s) => s.campaigns);
  return useMemo(() => { const adSets = deriveAdSets(campaigns); return { adSets, ads: deriveAds(adSets) }; }, [campaigns]);
}
