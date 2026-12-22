// Brand Marketing metrics and utility functions
import type {
  MarketingPlan,
  MarketingCampaign,
  MarketingChannel,
  ContentStrategy,
  MarketingCalendarEvent,
  MarketingStrategy,
  BrandGuideline,
  MarketingPlanStatus,
  CampaignStatus,
  ChannelStatus,
  ChannelType,
  CalendarEventType
} from "./brandMarketingData";
import type { Brand } from "./brandData";
import type { Campaign, Client } from "./data";

export interface BrandMarketingSummary {
  plans: {
    total: number;
    byStatus: Record<MarketingPlanStatus, number>;
    totalBudget: number;
    totalAllocated: number;
    totalSpent: number;
    activeCount: number;
  };
  campaigns: {
    total: number;
    byStatus: Record<CampaignStatus, number>;
    activeCount: number;
    totalPlannedBudget: number;
    totalActualSpend: number;
    totalImpressions: number;
    totalClicks: number;
    totalConversions: number;
    totalRevenue: number;
    overallRoas: number;
  };
  channels: {
    total: number;
    byType: Record<ChannelType, number>;
    byStatus: Record<ChannelStatus, number>;
    activeCount: number;
  };
  contentStrategy: {
    hasStrategy: boolean;
    pillarCount: number;
    formatCount: number;
  };
  calendar: {
    totalEvents: number;
    upcomingEvents: number;
    byType: Record<CalendarEventType, number>;
    byStatus: Record<string, number>;
  };
}

export function summarizeBrandMarketing(
  brandId: string,
  plans: MarketingPlan[],
  campaigns: (MarketingCampaign | Campaign)[],
  channels: MarketingChannel[],
  contentStrategies: ContentStrategy[],
  calendarEvents: MarketingCalendarEvent[],
): BrandMarketingSummary {
  const brandPlans = plans.filter((p) => p.brandId === brandId);
  const brandCampaigns = campaigns.filter((c) => c.brandId === brandId);
  const brandChannels = channels.filter((c) => c.brandId === brandId);
  const brandContentStrategies = contentStrategies.filter((c) => c.brandId === brandId);
  const brandCalendarEvents = calendarEvents.filter((e) => e.brandId === brandId);

  // Plan summary
  const planByStatus: Record<MarketingPlanStatus, number> = {
    Draft: 0, Planned: 0, Active: 0, Completed: 0, Paused: 0, Archived: 0,
  };
  let totalPlanBudget = 0;
  let totalPlanAllocated = 0;
  let totalPlanSpent = 0;

  brandPlans.forEach((p) => {
    planByStatus[p.status]++;
    totalPlanBudget += p.budget;
    totalPlanAllocated += p.allocatedBudget;
    totalPlanSpent += p.spentBudget;
  });

  // Campaign summary
  const campaignByStatus: Record<CampaignStatus, number> = {
    Draft: 0, Planned: 0, Active: 0, Paused: 0, Completed: 0, Archived: 0, Learning: 0,
  };
  let totalCampaignPlannedBudget = 0;
  let totalCampaignActualSpend = 0;
  let totalCampaignImpressions = 0;
  let totalCampaignClicks = 0;
  let totalCampaignConversions = 0;
  let totalCampaignRevenue = 0;

  brandCampaigns.forEach((c) => {
    campaignByStatus[c.status]++;
    totalCampaignPlannedBudget += c.plannedBudget ?? ("budget" in c ? c.budget : 0);
    totalCampaignActualSpend += ("actualSpend" in c ? c.actualSpend : c.spend);
    totalCampaignImpressions += c.impressions;
    totalCampaignClicks += c.clicks;
    totalCampaignConversions += ("conversions" in c ? c.conversions : c.purchases);
    totalCampaignRevenue += c.revenue;
  });

  const overallRoas = totalCampaignActualSpend > 0
    ? totalCampaignRevenue / totalCampaignActualSpend
    : 0;

  // Channel summary
  const channelByType: Record<ChannelType, number> = {
    SEO: 0, "Social Media": 0, "Paid Ads": 0, Email: 0, Website: 0, Content: 0, Influencer: 0, Other: 0,
  };
  const channelByStatus: Record<ChannelStatus, number> = {
    Active: 0, Inactive: 0, Planned: 0, Archived: 0,
  };
  let activeChannelCount = 0;

  brandChannels.forEach((c) => {
    channelByType[c.type]++;
    channelByStatus[c.status]++;
    if (c.status === "Active") activeChannelCount++;
  });

  // Content strategy summary
  const contentStrategy = brandContentStrategies[0];

  // Calendar summary
  const calendarByType: Record<CalendarEventType, number> = {
    "Campaign Launch": 0, "Content Publish": 0, Milestone: 0, Review: 0, Meeting: 0, Other: 0,
  };
  const calendarByStatus: Record<string, number> = {
    Scheduled: 0, "In Progress": 0, Completed: 0, Cancelled: 0,
  };
  let upcomingEvents = 0;
  const now = new Date();

  brandCalendarEvents.forEach((e) => {
    calendarByType[e.type]++;
    calendarByStatus[e.status] = (calendarByStatus[e.status] ?? 0) + 1;
    if (new Date(e.startDate) >= now && e.status !== "Cancelled") {
      upcomingEvents++;
    }
  });

  return {
    plans: {
      total: brandPlans.length,
      byStatus: planByStatus,
      totalBudget: totalPlanBudget,
      totalAllocated: totalPlanAllocated,
      totalSpent: totalPlanSpent,
      activeCount: planByStatus.Active,
    },
    campaigns: {
      total: brandCampaigns.length,
      byStatus: campaignByStatus,
      activeCount: campaignByStatus.Active,
      totalPlannedBudget: totalCampaignPlannedBudget,
      totalActualSpend: totalCampaignActualSpend,
      totalImpressions: totalCampaignImpressions,
      totalClicks: totalCampaignClicks,
      totalConversions: totalCampaignConversions,
      totalRevenue: totalCampaignRevenue,
      overallRoas,
    },
    channels: {
      total: brandChannels.length,
      byType: channelByType,
      byStatus: channelByStatus,
      activeCount: activeChannelCount,
    },
    contentStrategy: {
      hasStrategy: !!contentStrategy,
      pillarCount: contentStrategy?.pillars.length || 0,
      formatCount: contentStrategy?.formats.length || 0,
    },
    calendar: {
      totalEvents: brandCalendarEvents.length,
      upcomingEvents,
      byType: calendarByType,
      byStatus: calendarByStatus,
    },
  };
}

export function filterMarketingPlans(
  plans: MarketingPlan[],
  filters: {
    query?: string;
    status?: string;
    brandId?: string;
    dateFrom?: string;
    dateTo?: string;
  }
): MarketingPlan[] {
  const { query = "", status = "all", brandId, dateFrom, dateTo } = filters;

  return plans.filter((plan) => {
    if (brandId && plan.brandId !== brandId) return false;
    if (status !== "all" && plan.status !== status) return false;
    if (dateFrom && plan.startDate < dateFrom) return false;
    if (dateTo && plan.endDate > dateTo) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const matches =
        plan.name.toLowerCase().includes(q) ||
        plan.description.toLowerCase().includes(q) ||
        plan.objectives.some((o) => o.toLowerCase().includes(q)) ||
        plan.tags.some((t) => t.toLowerCase().includes(q));
      if (!matches) return false;
    }
    return true;
  });
}

export function filterMarketingCampaigns(
  campaigns: MarketingCampaign[],
  filters: {
    query?: string;
    status?: string;
    brandId?: string;
    planId?: string;
    channel?: string;
    dateFrom?: string;
    dateTo?: string;
  }
): MarketingCampaign[] {
  const { query = "", status = "all", brandId, planId, channel, dateFrom, dateTo } = filters;

  return campaigns.filter((campaign) => {
    if (brandId && campaign.brandId !== brandId) return false;
    if (planId && campaign.planId !== planId) return false;
    if (status !== "all" && campaign.status !== status) return false;
    if (channel && campaign.channel !== channel) return false;
    if (dateFrom && campaign.startDate < dateFrom) return false;
    if (dateTo && campaign.endDate > dateTo) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const matches =
        campaign.name.toLowerCase().includes(q) ||
        campaign.description.toLowerCase().includes(q) ||
        campaign.objective.toLowerCase().includes(q) ||
        campaign.tags.some((t) => t.toLowerCase().includes(q));
      if (!matches) return false;
    }
    return true;
  });
}

export function filterMarketingChannels(
  channels: MarketingChannel[],
  filters: {
    query?: string;
    brandId?: string;
    type?: string;
    status?: string;
  }
): MarketingChannel[] {
  const { query = "", brandId, type, status } = filters;

  return channels.filter((channel) => {
    if (brandId && channel.brandId !== brandId) return false;
    if (type && channel.type !== type) return false;
    if (status && channel.status !== status) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const matches =
        channel.platform.toLowerCase().includes(q) ||
        channel.accountName.toLowerCase().includes(q) ||
        channel.url.toLowerCase().includes(q) ||
        channel.objectives.some((o) => o.toLowerCase().includes(q));
      if (!matches) return false;
    }
    return true;
  });
}

export function filterCalendarEvents(
  events: MarketingCalendarEvent[],
  filters: {
    brandId?: string;
    campaignId?: string;
    planId?: string;
    type?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }
): MarketingCalendarEvent[] {
  const { brandId, campaignId, planId, type, status, dateFrom, dateTo } = filters;

  return events.filter((event) => {
    if (brandId && event.brandId !== brandId) return false;
    if (campaignId && event.campaignId !== campaignId) return false;
    if (planId && event.planId !== planId) return false;
    if (type && event.type !== type) return false;
    if (status && event.status !== status) return false;
    if (dateFrom && event.startDate < dateFrom) return false;
    if (dateTo && event.endDate > dateTo) return false;
    return true;
  });
}

export function getUpcomingCalendarEvents(
  events: MarketingCalendarEvent[],
  limit = 10
): MarketingCalendarEvent[] {
  const now = new Date();
  return events
    .filter((e) => new Date(e.startDate) >= now && e.status !== "Cancelled")
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
    .slice(0, limit);
}

export function getOverdueCalendarEvents(
  events: MarketingCalendarEvent[]
): MarketingCalendarEvent[] {
  const now = new Date();
  return events
    .filter((e) => new Date(e.endDate) < now && e.status !== "Completed" && e.status !== "Cancelled")
    .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime());
}

export function collectPlanTags(plans: MarketingPlan[]): string[] {
  const tags = new Set(plans.flatMap((p) => p.tags));
  return Array.from(tags).sort();
}

export function collectCampaignTags(campaigns: MarketingCampaign[]): string[] {
  const tags = new Set(campaigns.flatMap((c) => c.tags));
  return Array.from(tags).sort();
}

export function collectChannels(plans: MarketingPlan[]): string[] {
  const channels = new Set(plans.flatMap((p) => p.channels));
  return Array.from(channels).sort();
}

export function calculatePlanProgress(plan: MarketingPlan): number {
  if (plan.budget === 0) return 0;
  return Math.min(100, (plan.spentBudget / plan.budget) * 100);
}

export function calculateCampaignRoas(campaign: MarketingCampaign): number | null {
  if (campaign.actualSpend === 0) return null;
  return campaign.revenue / campaign.actualSpend;
}

export function calculateCampaignCtr(campaign: MarketingCampaign): number | null {
  if (campaign.impressions === 0) return null;
  return (campaign.clicks / campaign.impressions) * 100;
}

export function calculateCampaignCvr(campaign: MarketingCampaign): number | null {
  if (campaign.clicks === 0) return null;
  return (campaign.conversions / campaign.clicks) * 100;
}

export function getPlanStatusOrder(status: MarketingPlanStatus): number {
  const order: Record<MarketingPlanStatus, number> = {
    Draft: 0,
    Planned: 1,
    Active: 2,
    Completed: 3,
    Paused: 4,
    Archived: 5,
  };
  return order[status] ?? 99;
}

export function getCampaignStatusOrder(status: CampaignStatus): number {
  const order: Record<CampaignStatus, number> = {
    Draft: 0,
    Planned: 1,
    Active: 2,
    Learning: 2,
    Paused: 3,
    Completed: 4,
    Archived: 5,
  };
  return order[status] ?? 99;
}