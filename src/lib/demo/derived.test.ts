import { describe, expect, it } from "vitest";
import type { Campaign } from "./data";
import { deriveAdSets, deriveAds } from "./derived";

const campaign: Campaign = {
  id: "campaign-1",
  clientId: "client-1",
  name: "Sample campaign",
  objective: "Sales",
  status: "Active",
  platform: "Meta",
  budget: 200,
  spend: 101,
  impressions: 1013,
  clicks: 7,
  atc: 2,
  checkout: 1,
  purchases: 5,
  revenue: 103,
};

const metrics = ["spend", "impressions", "clicks", "purchases", "revenue"] as const;

function sum<T extends Record<(typeof metrics)[number], number>>(
  rows: T[],
  metric: (typeof metrics)[number],
) {
  return rows.reduce((total, row) => total + row[metric], 0);
}

describe("derived campaign children", () => {
  it("allocates every child metric to the exact parent total deterministically", () => {
    const adSets = deriveAdSets([campaign]);
    const repeatedAdSets = deriveAdSets([campaign]);

    expect(adSets).toEqual(repeatedAdSets);
    for (const metric of metrics) {
      expect(sum(adSets, metric)).toBe(campaign[metric]);
    }

    const ads = deriveAds(adSets);
    expect(ads).toEqual(deriveAds(adSets));
    for (const adSet of adSets) {
      const children = ads.filter((ad) => ad.adSetId === adSet.id);
      for (const metric of metrics) {
        expect(sum(children, metric)).toBe(adSet[metric]);
      }
    }
  });
});
