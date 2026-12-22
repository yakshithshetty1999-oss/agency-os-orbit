import { describe, expect, it } from "vitest";
import {
  summarizeBrandMarketing,
  filterMarketingPlans,
  filterMarketingCampaigns,
  filterMarketingChannels,
  filterCalendarEvents,
  getUpcomingCalendarEvents,
  getOverdueCalendarEvents,
  collectPlanTags,
  collectCampaignTags,
  collectChannels,
  calculatePlanProgress,
  calculateCampaignRoas,
  calculateCampaignCtr,
  calculateCampaignCvr,
  getPlanStatusOrder,
  getCampaignStatusOrder,
} from "./brandMarketingMetrics";
import {
  demoMarketingPlans,
  demoMarketingCampaigns,
  demoMarketingChannels,
  demoMarketingCalendarEvents,
  demoContentStrategies,
  demoMarketingStrategies,
  type MarketingPlan,
  type MarketingCampaign,
  type MarketingChannel,
  type MarketingCalendarEvent,
} from "./brandMarketingData";
import { demoBrands } from "./brandData";
import { clients } from "./seed.server";

describe("Brand Marketing - Metrics", () => {
  const brandId = "b1";

  describe("summarizeBrandMarketing", () => {
    it("calculates correct totals for brand b1", () => {
      const summary = summarizeBrandMarketing(
        brandId,
        demoMarketingPlans,
        demoMarketingCampaigns,
        demoMarketingChannels,
        demoContentStrategies,
        demoMarketingCalendarEvents,
      );

      expect(summary.plans.total).toBe(2); // mp1, mp2
      expect(summary.plans.byStatus.Active).toBe(1);
      expect(summary.plans.byStatus.Completed).toBe(1);
      expect(summary.plans.totalBudget).toBe(350000);
      expect(summary.plans.activeCount).toBe(1);

      expect(summary.campaigns.total).toBe(3); // mc1, mc2, mc3
      expect(summary.campaigns.byStatus.Active).toBe(2);
      expect(summary.campaigns.byStatus.Completed).toBe(1);
      expect(summary.campaigns.overallRoas).toBeCloseTo(3.39, 1);

      expect(summary.channels.total).toBe(4);
      expect(summary.channels.activeCount).toBe(4);
      expect(summary.channels.byType.SEO).toBe(1);
      expect(summary.channels.byType["Social Media"]).toBe(1);
      expect(summary.channels.byType["Paid Ads"]).toBe(1);
      expect(summary.channels.byType.Email).toBe(1);

      expect(summary.contentStrategy.hasStrategy).toBe(true);
      expect(summary.contentStrategy.pillarCount).toBe(4);
      expect(summary.contentStrategy.formatCount).toBe(6);

      expect(summary.calendar.totalEvents).toBe(5);
      expect(summary.calendar.upcomingEvents).toBeGreaterThanOrEqual(0);
    });

    it("handles brand with no marketing data", () => {
      const summary = summarizeBrandMarketing(
        "b999", // non-existent brand
        demoMarketingPlans,
        demoMarketingCampaigns,
        demoMarketingChannels,
        demoContentStrategies,
        demoMarketingCalendarEvents,
      );

      expect(summary.plans.total).toBe(0);
      expect(summary.campaigns.total).toBe(0);
      expect(summary.channels.total).toBe(0);
      expect(summary.contentStrategy.hasStrategy).toBe(false);
      expect(summary.calendar.totalEvents).toBe(0);
    });
  });

  describe("filterMarketingPlans", () => {
    it("filters by query", () => {
      const filtered = filterMarketingPlans(demoMarketingPlans, { query: "sustainable", brandId: "b1" });
      expect(filtered.length).toBe(2);
      expect(filtered.every((p) => p.name.toLowerCase().includes("sustainable") || p.description.toLowerCase().includes("sustainable") || p.objectives.some((o) => o.toLowerCase().includes("sustainable")) || p.tags.some((t) => t.toLowerCase().includes("sustainable")))).toBe(true);
    });

    it("filters by status", () => {
      const filtered = filterMarketingPlans(demoMarketingPlans, { status: "Active", brandId: "b1" });
      expect(filtered.length).toBe(1);
      expect(filtered[0]!.status).toBe("Active");
    });

    it("filters by brand", () => {
      const filtered = filterMarketingPlans(demoMarketingPlans, { brandId: "b2" });
      expect(filtered.length).toBe(1);
      expect(filtered[0]!.brandId).toBe("b2");
    });
  });

  describe("filterMarketingCampaigns", () => {
    it("filters by query", () => {
      const filtered = filterMarketingCampaigns(demoMarketingCampaigns, { query: "sustainable", brandId: "b1" });
      expect(filtered.length).toBe(3);
      expect(filtered.every((c) => c.name.toLowerCase().includes("sustainable") || c.description.toLowerCase().includes("sustainable") || c.objective.toLowerCase().includes("sustainable") || c.tags.some((t) => t.toLowerCase().includes("sustainable")))).toBe(true);
    });

    it("filters by status", () => {
      const filtered = filterMarketingCampaigns(demoMarketingCampaigns, { status: "Active", brandId: "b1" });
      expect(filtered.length).toBe(2);
      expect(filtered.every((c) => c.status === "Active")).toBe(true);
    });

    it("filters by plan", () => {
      const filtered = filterMarketingCampaigns(demoMarketingCampaigns, { planId: "mp1", brandId: "b1" });
      expect(filtered.length).toBe(2);
      expect(filtered.every((c) => c.planId === "mp1")).toBe(true);
    });

    it("filters by channel", () => {
      const filtered = filterMarketingCampaigns(demoMarketingCampaigns, { channel: "Content", brandId: "b1" });
      expect(filtered.length).toBe(1);
      expect(filtered[0]!.channel).toBe("Content");
    });
  });

  describe("filterMarketingChannels", () => {
    it("filters by type", () => {
      const filtered = filterMarketingChannels(demoMarketingChannels, { type: "SEO", brandId: "b1" });
      expect(filtered.length).toBe(1);
      expect(filtered[0]!.type).toBe("SEO");
    });

    it("filters by status", () => {
      const filtered = filterMarketingChannels(demoMarketingChannels, { status: "Active", brandId: "b1" });
      expect(filtered.length).toBe(4);
      expect(filtered.every((c) => c.status === "Active")).toBe(true);
    });
  });

  describe("filterCalendarEvents", () => {
    it("filters by type", () => {
      const events = demoMarketingCalendarEvents.filter((e) => e.brandId === "b1");
      const filtered = filterCalendarEvents(events, { type: "Content Publish" });
      expect(filtered.length).toBe(2);
      expect(filtered.every((e) => e.type === "Content Publish")).toBe(true);
    });

    it("filters by status", () => {
      const events = demoMarketingCalendarEvents.filter((e) => e.brandId === "b1");
      const filtered = filterCalendarEvents(events, { status: "Completed" });
      expect(filtered.length).toBe(3);
      expect(filtered.every((e) => e.status === "Completed")).toBe(true);
    });
  });

  describe("getUpcomingCalendarEvents", () => {
    it("returns upcoming events sorted by date", () => {
      const events = demoMarketingCalendarEvents.filter((e) => e.brandId === "b1");
      const upcoming = getUpcomingCalendarEvents(events, 3);
      expect(upcoming.length).toBeLessThanOrEqual(3);
      for (let i = 1; i < upcoming.length; i++) {
        expect(new Date(upcoming[i - 1]!.startDate).getTime()).toBeLessThanOrEqual(
          new Date(upcoming[i]!.startDate).getTime()
        );
      }
    });
  });

  describe("getOverdueCalendarEvents", () => {
    it("returns overdue events sorted by date", () => {
      const events = demoMarketingCalendarEvents.filter((e) => e.brandId === "b1");
      const overdue = getOverdueCalendarEvents(events);
      for (let i = 1; i < overdue.length; i++) {
        expect(new Date(overdue[i - 1]!.endDate).getTime()).toBeLessThanOrEqual(
          new Date(overdue[i]!.endDate).getTime()
        );
      }
    });
  });

  describe("collectPlanTags", () => {
    it("returns unique sorted tags", () => {
      const tags = collectPlanTags(demoMarketingPlans.filter((p) => p.brandId === "b1"));
      expect(tags).toContain("Q1");
      expect(tags).toContain("Sustainable Growth");
      expect(tags).toContain("Organic");
    });
  });

  describe("collectCampaignTags", () => {
    it("returns unique sorted tags", () => {
      const tags = collectCampaignTags(demoMarketingCampaigns.filter((c) => c.brandId === "b1"));
      expect(tags).toContain("Content Series");
      expect(tags).toContain("Sustainability");
      expect(tags).toContain("Organic");
    });
  });

  describe("collectChannels", () => {
    it("returns unique sorted channels", () => {
      const channels = collectChannels(demoMarketingPlans.filter((p) => p.brandId === "b1"));
      expect(channels).toContain("Content");
      expect(channels).toContain("Social Media");
      expect(channels).toContain("Email");
      expect(channels).toContain("Paid Ads");
    });
  });

  describe("calculatePlanProgress", () => {
    it("calculates progress percentage", () => {
      const plan = demoMarketingPlans[0]!; // mp1: budget 150000, spent 45000
      const progress = calculatePlanProgress(plan);
      expect(progress).toBeCloseTo(30, 0);
    });

    it("returns 0 for zero budget", () => {
      const plan = { ...demoMarketingPlans[0]!, budget: 0 };
      const progress = calculatePlanProgress(plan);
      expect(progress).toBe(0);
    });
  });

  describe("calculateCampaignRoas", () => {
    it("calculates ROAS", () => {
      const campaign = demoMarketingCampaigns[0]!; // mc1: revenue 45000, spend 12000
      const roas = calculateCampaignRoas(campaign);
      expect(roas).toBeCloseTo(3.75, 1);
    });

    it("returns null for zero spend", () => {
      const campaign = { ...demoMarketingCampaigns[0]!, actualSpend: 0 };
      const roas = calculateCampaignRoas(campaign);
      expect(roas).toBeNull();
    });
  });

  describe("calculateCampaignCtr", () => {
    it("calculates CTR", () => {
      const campaign = demoMarketingCampaigns[0]!; // impressions 85000, clicks 3200
      const ctr = calculateCampaignCtr(campaign);
      expect(ctr).toBeCloseTo(3.76, 1);
    });

    it("returns null for zero impressions", () => {
      const campaign = { ...demoMarketingCampaigns[0]!, impressions: 0 };
      const ctr = calculateCampaignCtr(campaign);
      expect(ctr).toBeNull();
    });
  });

  describe("calculateCampaignCvr", () => {
    it("calculates conversion rate", () => {
      const campaign = demoMarketingCampaigns[0]!; // clicks 3200, conversions 150
      const cvr = calculateCampaignCvr(campaign);
      expect(cvr).toBeCloseTo(4.69, 1);
    });

    it("returns null for zero clicks", () => {
      const campaign = { ...demoMarketingCampaigns[0]!, clicks: 0 };
      const cvr = calculateCampaignCvr(campaign);
      expect(cvr).toBeNull();
    });
  });

  describe("getPlanStatusOrder", () => {
    it("returns correct order for plan statuses", () => {
      expect(getPlanStatusOrder("Draft")).toBe(0);
      expect(getPlanStatusOrder("Planned")).toBe(1);
      expect(getPlanStatusOrder("Active")).toBe(2);
      expect(getPlanStatusOrder("Completed")).toBe(3);
      expect(getPlanStatusOrder("Paused")).toBe(4);
      expect(getPlanStatusOrder("Archived")).toBe(5);
    });
  });

  describe("getCampaignStatusOrder", () => {
    it("returns correct order for campaign statuses", () => {
      expect(getCampaignStatusOrder("Draft")).toBe(0);
      expect(getCampaignStatusOrder("Planned")).toBe(1);
      expect(getCampaignStatusOrder("Active")).toBe(2);
      expect(getCampaignStatusOrder("Paused")).toBe(3);
      expect(getCampaignStatusOrder("Completed")).toBe(4);
      expect(getCampaignStatusOrder("Archived")).toBe(5);
    });
  });
});