import type { Ad, AdSet, Campaign } from "./data";

/** Ad sets and ads are derived from campaigns so no sample records are bundled. */
export function deriveAdSets(campaigns: Campaign[]): AdSet[] {
  const split = (cp: Campaign, parts: [string, string, number][]): AdSet[] =>
    parts.map(([name, audience, f], i) => ({ id: `${cp.id}-as${i + 1}`, campaignId: cp.id, name, audience, spend: Math.round(cp.spend * f), impressions: Math.round(cp.impressions * f), clicks: Math.round(cp.clicks * f * (1 + (i - 1) * 0.08)), purchases: Math.round(cp.purchases * f * (1.1 - i * 0.1)), revenue: Math.round(cp.revenue * f * (1.1 - i * 0.1)) }));
  return campaigns.flatMap((cp) => split(cp, [["Broad 18–44", "Broad, India Tier 1+2", 0.5], ["Lookalike 3% Purchasers", "LAL 3% — 180d buyers", 0.3], ["Interest Stack", "Interests: fitness, D2C", 0.2]]));
}
const hooks = ["“I stopped buying from big brands…”", "Founder story — 30s", "Before / after split", "Price anchor: under ₹999", "Unboxing ASMR", "Doctor explains in 15s"];
const formats: Ad["format"][] = ["UGC", "Video", "Static", "Carousel"];
export function deriveAds(adSets: AdSet[]): Ad[] {
  return adSets.flatMap((s, si) =>
  [0.55, 0.45].map((f, i) => ({ id: `${s.id}-ad${i + 1}`, adSetId: s.id, name: `${formats[(si + i) % 4]} — ${hooks[(si + i) % hooks.length]!.replace(/[“”]/g, "").slice(0, 28)}`, format: formats[(si + i) % 4]!, hook: hooks[(si + i) % hooks.length]!, spend: Math.round(s.spend * f), impressions: Math.round(s.impressions * f), clicks: Math.round(s.clicks * f * (i ? 0.85 : 1.12)), purchases: Math.round(s.purchases * f * (i ? 0.8 : 1.16)), revenue: Math.round(s.revenue * f * (i ? 0.8 : 1.16)), hue: (si * 47 + i * 120) % 360 })),
);
}

import { useMemo } from "react";
import { useDemo } from "./store";
/** Ad sets and ads for the signed-in workspace's campaigns. */
export function useAdData() {
  const campaigns = useDemo((s) => s.campaigns);
  return useMemo(() => { const adSets = deriveAdSets(campaigns); return { adSets, ads: deriveAds(adSets) }; }, [campaigns]);
}
