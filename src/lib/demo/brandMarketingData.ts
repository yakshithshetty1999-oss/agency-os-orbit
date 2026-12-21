// Brand Marketing - Data models and demo data
// All records are fictional DEMO DATA for the Agency OS product demo.

export type MarketingPlanStatus = "Draft" | "Planned" | "Active" | "Completed" | "Paused" | "Archived";

export type CampaignStatus = "Draft" | "Planned" | "Active" | "Paused" | "Learning" | "Completed" | "Archived";

export type ChannelType =
  | "SEO"
  | "Social Media"
  | "Paid Ads"
  | "Email"
  | "Website"
  | "Content"
  | "Influencer"
  | "Other";

export type ChannelStatus = "Active" | "Inactive" | "Planned" | "Archived";

export type ContentPillar =
  | "Educational"
  | "Promotional"
  | "Brand Awareness"
  | "Community"
  | "Product"
  | "Thought Leadership"
  | "Customer Stories"
  | "Other";

export type ContentFormat =
  | "Blog Post"
  | "Video"
  | "Infographic"
  | "Case Study"
  | "Whitepaper"
  | "Social Post"
  | "Email"
  | "Webinar"
  | "Podcast"
  | "Other";

export type CalendarEventType =
  | "Meeting"
  | "Campaign Launch"
  | "Content Publish"
  | "Milestone"
  | "Review"
  | "Other";

export interface MarketingPlan {
  id: string;
  brandId: string;
  name: string;
  description: string;
  objectives: string[];
  targetAudience: string;
  channels: string[];
  startDate: string;
  endDate: string;
  budget: number;
  allocatedBudget: number;
  spentBudget: number;
  status: MarketingPlanStatus;
  tags: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  archivedBy: string | null;
}

export interface MarketingCampaign {
  id: string;
  brandId: string;
  planId: string | null;
  campaignId?: string | null; // Reference to D.Campaign (agency campaign)
  name: string;
  description: string;
  objective: string;
  channel: string;
  campaignType: string;
  startDate: string;
  endDate: string;
  plannedBudget: number;
  actualSpend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  status: CampaignStatus;
  tags: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  archivedBy: string | null;
}

export interface MarketingChannel {
  id: string;
  brandId: string;
  type: ChannelType;
  platform: string;
  accountName: string;
  url: string;
  status: ChannelStatus;
  objectives: string[];
  notes: string;
  connectedAt: string | null;
  lastSyncAt: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  archivedBy: string | null;
}

export interface ContentStrategy {
  id: string;
  brandId: string;
  pillars: ContentPillar[];
  categories: string[];
  targetAudience: string;
  formats: ContentFormat[];
  objectives: string[];
  themes: string[];
  toneOfVoice: string;
  brandMessaging: string;
  competitorNotes: string;
  guidelines: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MarketingCalendarEvent {
  id: string;
  brandId: string;
  campaignId: string | null;
  planId: string | null;
  taskId: string | null; // Reference to existing team_tasks
  meetingId: string | null; // Reference to existing team_meetings
  type: CalendarEventType;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  allDay: boolean;
  channel: string | null;
  status: "Scheduled" | "In Progress" | "Completed" | "Cancelled";
  assignee: string | null;
  color: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MarketingStrategy {
  id: string;
  brandId: string;
  positioning: string;
  targetAudience: string;
  customerPersonas: string;
  valueProposition: string;
  objectives: string[];
  messaging: string;
  toneOfVoice: string;
  competitorPositioning: string;
  documents: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface BrandGuideline {
  id: string;
  brandId: string;
  title: string;
  category: "Visual" | "Messaging" | "Content" | "Channel" | "Other";
  content: string;
  isRequired: boolean;
  order: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export const MARKETING_PLAN_STATUSES: MarketingPlanStatus[] = ["Draft", "Planned", "Active", "Completed", "Paused", "Archived"];
export const CAMPAIGN_STATUSES: CampaignStatus[] = ["Draft", "Planned", "Active", "Paused", "Learning", "Completed", "Archived"];
export const CHANNEL_TYPES: ChannelType[] = ["SEO", "Social Media", "Paid Ads", "Email", "Website", "Content", "Influencer", "Other"];
export const CHANNEL_STATUSES: ChannelStatus[] = ["Active", "Inactive", "Planned", "Archived"];
export const CONTENT_PILLARS: ContentPillar[] = ["Educational", "Promotional", "Brand Awareness", "Community", "Product", "Thought Leadership", "Customer Stories", "Other"];
export const CONTENT_FORMATS: ContentFormat[] = ["Blog Post", "Video", "Infographic", "Case Study", "Whitepaper", "Social Post", "Email", "Webinar", "Podcast", "Other"];
export const CALENDAR_EVENT_TYPES: CalendarEventType[] = ["Campaign Launch", "Content Publish", "Milestone", "Review", "Meeting", "Other"];

export function getPlanStatusColor(status: MarketingPlanStatus): string {
  switch (status) {
    case "Draft": return "bg-gray-500";
    case "Planned": return "bg-blue-500";
    case "Active": return "bg-green-500";
    case "Completed": return "bg-purple-500";
    case "Paused": return "bg-yellow-500";
    case "Archived": return "bg-gray-400";
    default: return "bg-gray-500";
  }
}

export function getPlanStatusBadge(status: MarketingPlanStatus): string {
  switch (status) {
    case "Draft": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    case "Planned": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    case "Active": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Completed": return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400";
    case "Paused": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
    case "Archived": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

export function getCampaignStatusColor(status: CampaignStatus): string {
  switch (status) {
    case "Draft": return "bg-gray-500";
    case "Planned": return "bg-blue-500";
    case "Active": return "bg-green-500";
    case "Paused": return "bg-yellow-500";
    case "Learning": return "bg-orange-500";
    case "Completed": return "bg-purple-500";
    case "Archived": return "bg-gray-400";
    default: return "bg-gray-500";
  }
}

export function getCampaignStatusBadge(status: CampaignStatus): string {
  switch (status) {
    case "Draft": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    case "Planned": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    case "Active": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Paused": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
    case "Learning": return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
    case "Completed": return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400";
    case "Archived": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

export function getChannelStatusBadge(status: ChannelStatus): string {
  switch (status) {
    case "Active": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Inactive": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    case "Planned": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    case "Archived": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

export function getCalendarEventColor(type: CalendarEventType): string {
  switch (type) {
    case "Campaign Launch": return "bg-emerald-500";
    case "Content Publish": return "bg-blue-500";
    case "Milestone": return "bg-purple-500";
    case "Review": return "bg-amber-500";
    case "Meeting": return "bg-indigo-500";
    case "Other": return "bg-gray-500";
    default: return "bg-gray-500";
  }
}

// Demo data
export const demoMarketingPlans: MarketingPlan[] = [
  {
    id: "mp1",
    brandId: "b1",
    name: "Q1 2026 Sustainable Growth Plan",
    description: "Comprehensive marketing plan focusing on sustainable growth through organic channels and community building.",
    objectives: [
      "Increase brand awareness by 25%",
      "Grow organic traffic by 40%",
      "Build community of 10k engaged followers",
      "Launch 3 new product lines"
    ],
    targetAudience: "Eco-conscious millennials and Gen Z, aged 22-35, urban professionals interested in sustainable fashion",
    channels: ["SEO", "Social Media", "Content", "Email"],
    startDate: "2026-01-01",
    endDate: "2026-03-31",
    budget: 150000,
    allocatedBudget: 120000,
    spentBudget: 45000,
    status: "Active",
    tags: ["Q1", "Sustainable Growth", "Organic"],
    createdBy: "demo-user-1",
    createdAt: "2025-12-15T10:00:00Z",
    updatedAt: "2026-01-20T14:30:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mp2",
    brandId: "b1",
    name: "Holiday Season Campaign 2025",
    description: "Holiday-focused marketing campaign targeting gift shoppers and sustainable gift seekers.",
    objectives: [
      "Achieve 3x ROAS on holiday campaigns",
      "Sell 5000 units of holiday collection",
      "Acquire 2000 new customers"
    ],
    targetAudience: "Gift shoppers aged 25-45, sustainability-minded consumers",
    channels: ["Paid Ads", "Social Media", "Email", "Influencer"],
    startDate: "2025-11-01",
    endDate: "2025-12-31",
    budget: 200000,
    allocatedBudget: 200000,
    spentBudget: 195000,
    status: "Completed",
    tags: ["Holiday", "Seasonal", "High Priority"],
    createdBy: "demo-user-1",
    createdAt: "2025-10-01T09:00:00Z",
    updatedAt: "2026-01-05T11:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mp3",
    brandId: "b2",
    name: "Product Launch - AI Assistant v2.0",
    description: "Go-to-market plan for the major v2.0 release of Lumina Tech's AI productivity assistant.",
    objectives: [
      "Generate 10,000 signups in first month",
      "Achieve 4.5+ star rating on Product Hunt",
      "Secure 50 enterprise pilot customers"
    ],
    targetAudience: "Creative professionals, agency owners, marketing teams, productivity enthusiasts",
    channels: ["Content", "Social Media", "Paid Ads", "Email", "Influencer"],
    startDate: "2026-02-01",
    endDate: "2026-04-30",
    budget: 300000,
    allocatedBudget: 180000,
    spentBudget: 25000,
    status: "Planned",
    tags: ["Product Launch", "v2.0", "High Priority"],
    createdBy: "demo-user-1",
    createdAt: "2026-01-10T10:00:00Z",
    updatedAt: "2026-01-25T15:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mp4",
    brandId: "b3",
    name: "Wellness Brand Awareness Campaign",
    description: "Building brand awareness for Aura Wellness as a holistic wellness platform.",
    objectives: [
      "Reach 1M impressions across channels",
      "Build email list of 5,000 subscribers",
      "Establish thought leadership in wellness space"
    ],
    targetAudience: "Health-conscious individuals aged 25-45, urban professionals seeking work-life balance",
    channels: ["SEO", "Content", "Social Media", "Influencer"],
    startDate: "2026-03-01",
    endDate: "2026-08-31",
    budget: 100000,
    allocatedBudget: 50000,
    spentBudget: 0,
    status: "Draft",
    tags: ["Brand Awareness", "Wellness", "Thought Leadership"],
    createdBy: "demo-user-2",
    createdAt: "2026-02-01T14:00:00Z",
    updatedAt: "2026-02-15T16:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
];

export const demoMarketingCampaigns: MarketingCampaign[] = [
  {
    id: "mc1",
    brandId: "b1",
    planId: "mp1",
    campaignId: "c1",
    name: "Sustainable Stories Content Series",
    description: "Monthly blog and video series featuring customer stories about sustainable living.",
    objective: "Build brand authority and organic traffic through educational content",
    channel: "Content",
    campaignType: "Content Marketing",
    startDate: "2026-01-15",
    endDate: "2026-03-31",
    plannedBudget: 30000,
    actualSpend: 12000,
    impressions: 85000,
    clicks: 3200,
    conversions: 150,
    revenue: 45000,
    status: "Active",
    tags: ["Content Series", "Sustainability", "Organic"],
    createdBy: "demo-user-1",
    createdAt: "2026-01-10T10:00:00Z",
    updatedAt: "2026-01-28T14:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mc2",
    brandId: "b1",
    planId: "mp1",
    campaignId: "c2",
    name: "Eco-Community Instagram Campaign",
    description: "Instagram campaign featuring user-generated content from the sustainable fashion community.",
    objective: "Grow Instagram following to 10k and increase engagement rate to 5%",
    channel: "Social Media",
    campaignType: "Social Media Marketing",
    startDate: "2026-02-01",
    endDate: "2026-03-31",
    plannedBudget: 25000,
    actualSpend: 8000,
    impressions: 120000,
    clicks: 4500,
    conversions: 200,
    revenue: 35000,
    status: "Active",
    tags: ["Instagram", "UGC", "Community"],
    createdBy: "demo-user-1",
    createdAt: "2026-01-20T10:00:00Z",
    updatedAt: "2026-02-10T14:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mc3",
    brandId: "b1",
    planId: "mp2",
    campaignId: "c3",
    name: "Holiday Gift Guide Meta Ads",
    description: "Meta Ads campaign promoting the holiday gift guide and sustainable gift collections.",
    objective: "Drive holiday sales with 3x ROAS target",
    channel: "Paid Ads",
    campaignType: "Paid Social",
    startDate: "2025-11-15",
    endDate: "2025-12-24",
    plannedBudget: 100000,
    actualSpend: 98000,
    impressions: 2500000,
    clicks: 45000,
    conversions: 3200,
    revenue: 320000,
    status: "Completed",
    tags: ["Holiday", "Meta Ads", "Gift Guide"],
    createdBy: "demo-user-1",
    createdAt: "2025-10-20T10:00:00Z",
    updatedAt: "2025-12-26T14:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mc4",
    impressions: 0,
    clicks: 0,
    brandId: "b2",
    planId: "mp3",
    campaignId: "c4",
    name: "AI Assistant v2.0 Launch Campaign",
    description: "Multi-channel launch campaign for the AI Assistant v2.0 release.",
    objective: "Generate 10,000 signups in first month",
    channel: "Content",
    campaignType: "Product Launch",
    startDate: "2026-02-01",
    endDate: "2026-03-31",
    plannedBudget: 150000,
    actualSpend: 15000,
    conversions: 150,
    revenue: 0,
    status: "Planned",
    tags: ["Product Launch", "v2.0", "High Priority"],
    createdBy: "demo-user-1",
    createdAt: "2026-01-15T10:00:00Z",
    updatedAt: "2026-01-25T15:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mc5",
    brandId: "b3",
    planId: "mp4",
    name: "Wellness Wednesday Blog Series",
    description: "Weekly blog series on wellness topics to build SEO authority and email subscribers.",
    objective: "Build organic traffic and email list through educational content",
    channel: "Content",
    campaignType: "Content Marketing",
    startDate: "2026-03-15",
    endDate: "2026-08-31",
    plannedBudget: 20000,
    actualSpend: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    revenue: 0,
    status: "Draft",
    tags: ["SEO", "Blog", "Wellness"],
    createdBy: "demo-user-2",
    createdAt: "2026-02-20T10:00:00Z",
    updatedAt: "2026-02-25T14:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
];

export const demoMarketingChannels: MarketingChannel[] = [
  {
    id: "mch1",
    brandId: "b1",
    type: "SEO",
    platform: "Google Search",
    accountName: "Evolving Apes Organic Search",
    url: "https://evolvingapes.com",
    status: "Active",
    objectives: ["Rank top 3 for sustainable fashion keywords", "Increase organic traffic 40% YoY"],
    notes: "Focus on long-tail sustainable fashion keywords. Technical SEO audit completed Q4 2025.",
    connectedAt: "2025-01-15T10:00:00Z",
    lastSyncAt: "2026-01-20T14:00:00Z",
    createdBy: "demo-user-1",
    createdAt: "2025-01-15T10:00:00Z",
    updatedAt: "2026-01-20T14:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mch2",
    brandId: "b1",
    type: "Social Media",
    platform: "Instagram",
    accountName: "@evolvingapes",
    url: "https://instagram.com/evolvingapes",
    status: "Active",
    objectives: ["Grow to 10k followers", "Achieve 5% engagement rate"],
    notes: "Primary brand channel. Focus on UGC and community building. Posting 3x/week.",
    connectedAt: "2025-01-15T10:00:00Z",
    lastSyncAt: "2026-01-28T14:00:00Z",
    createdBy: "demo-user-1",
    createdAt: "2025-01-15T10:00:00Z",
    updatedAt: "2026-01-28T14:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mch3",
    brandId: "b1",
    type: "Paid Ads",
    platform: "Meta Ads",
    accountName: "Evolving Apes Meta Ads",
    url: "https://business.facebook.com/evolvingapes",
    status: "Active",
    objectives: ["Maintain 3x ROAS", "Scale holiday campaigns"],
    notes: "Managed by Northwind Growth. Primary channel for paid acquisition.",
    connectedAt: "2025-06-01T10:00:00Z",
    lastSyncAt: "2026-01-28T14:00:00Z",
    createdBy: "demo-user-1",
    createdAt: "2025-06-01T10:00:00Z",
    updatedAt: "2026-01-28T14:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mch4",
    brandId: "b1",
    type: "Email",
    platform: "Klaviyo",
    accountName: "Evolving Apes Email",
    url: "https://klaviyo.com/evolvingapes",
    status: "Active",
    objectives: ["Grow list to 25k subscribers", "Maintain 25% open rate", "Achieve 5% click rate"],
    notes: "Weekly newsletter + automated flows. Integrated with Shopify.",
    connectedAt: "2025-01-15T10:00:00Z",
    lastSyncAt: "2026-01-28T14:00:00Z",
    createdBy: "demo-user-1",
    createdAt: "2025-01-15T10:00:00Z",
    updatedAt: "2026-01-28T14:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mch5",
    brandId: "b2",
    type: "Website",
    platform: "Webflow",
    accountName: "Lumina Tech Website",
    url: "https://lumina-tech.io",
    status: "Active",
    objectives: ["Convert 5% of visitors to trial", "Reduce bounce rate below 40%"],
    notes: "Main conversion point. A/B testing hero section and pricing page.",
    connectedAt: "2025-03-01T10:00:00Z",
    lastSyncAt: "2026-01-20T14:00:00Z",
    createdBy: "demo-user-1",
    createdAt: "2025-03-01T10:00:00Z",
    updatedAt: "2026-01-20T14:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "mch6",
    brandId: "b2",
    type: "Content",
    platform: "Notion + Blog",
    accountName: "Lumina Tech Content Hub",
    url: "https://lumina-tech.io/blog",
    status: "Active",
    objectives: ["Publish 8 articles/month", "Rank for 50+ productivity keywords"],
    notes: "Technical SEO optimized. Content pillars: AI productivity, creative workflows, team collaboration.",
    connectedAt: "2025-03-01T10:00:00Z",
    lastSyncAt: "2026-01-20T14:00:00Z",
    createdBy: "demo-user-1",
    createdAt: "2025-03-01T10:00:00Z",
    updatedAt: "2026-01-20T14:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
];

export const demoContentStrategies: ContentStrategy[] = [
  {
    id: "cs1",
    brandId: "b1",
    pillars: ["Educational", "Brand Awareness", "Community", "Customer Stories"],
    categories: ["Sustainable Fashion", "Eco-friendly Materials", "Ethical Manufacturing", "Circular Economy", "Customer Spotlights"],
    targetAudience: "Eco-conscious millennials and Gen Z, aged 22-35, urban professionals interested in sustainable fashion",
    formats: ["Blog Post", "Video", "Infographic", "Social Post", "Email", "Case Study"],
    objectives: [
      "Educate audience on sustainable fashion impact",
      "Showcase brand values and mission",
      "Build community of engaged followers",
      "Drive organic traffic and conversions"
    ],
    themes: ["Sustainability Journey", "Material Deep Dives", "Customer Stories", "Behind the Scenes", "Industry Insights"],
    toneOfVoice: "Authentic, inspiring, educational, approachable. We speak as a trusted friend guiding the sustainability journey.",
    brandMessaging: "Wear the Change - Every purchase supports a more sustainable future. We believe fashion shouldn't cost the earth.",
    competitorNotes: "Competitors focus heavily on product features. Our differentiation is transparency and community. Patagonia leads on activism; we focus on accessible sustainability.",
    guidelines: "Always cite sources for sustainability claims. Use real customer photos (with permission). Avoid greenwashing language. Include carbon footprint data where available.",
    createdBy: "demo-user-1",
    createdAt: "2026-01-05T10:00:00Z",
    updatedAt: "2026-01-15T14:00:00Z",
  },
  {
    id: "cs2",
    brandId: "b2",
    pillars: ["Educational", "Thought Leadership", "Product", "Customer Stories"],
    categories: ["AI Productivity", "Creative Workflows", "Team Collaboration", "Workflow Automation", "Feature Tutorials"],
    targetAudience: "Creative professionals, agency owners, marketing teams, productivity enthusiasts",
    formats: ["Blog Post", "Video", "Case Study", "Whitepaper", "Webinar", "Email"],
    objectives: [
      "Establish thought leadership in AI productivity",
      "Demonstrate product value through use cases",
      "Educate on AI-assisted creative workflows",
      "Convert readers to trial users"
    ],
    themes: ["Future of Creative Work", "AI in Design", "Team Efficiency", "Workflow Automation", "Product Updates"],
    toneOfVoice: "Expert, visionary, practical. We're the knowledgeable colleague who helps you work smarter with AI.",
    brandMessaging: "Illuminate Your Workflow - AI-powered productivity that amplifies creative potential, not replaces it.",
    competitorNotes: "Notion AI focuses on writing assistance. We differentiate with creative workflow intelligence. Linear focuses on issue tracking; we focus on the entire creative process.",
    guidelines: "All AI claims backed by user data. Feature screenshots must be current. Include real customer quotes. Technical accuracy reviewed by engineering.",
    createdBy: "demo-user-1",
    createdAt: "2026-01-10T10:00:00Z",
    updatedAt: "2026-01-20T14:00:00Z",
  },
];

export const demoMarketingStrategies: MarketingStrategy[] = [
  {
    id: "ms1",
    brandId: "b1",
    positioning: "Evolving Apes is the accessible sustainable fashion brand that makes eco-friendly style attainable for conscious urban professionals.",
    targetAudience: "Eco-conscious millennials and Gen Z, aged 22-35, urban professionals with disposable income who value sustainability but don't want to compromise on style.",
    customerPersonas: "1. 'Conscious Commuter' - Sarah, 28, marketing manager, commutes by bike, shops values-aligned brands. 2. 'Eco Entrepreneur' - Alex, 32, startup founder, builds sustainable businesses, needs professional eco-wear. 3. 'Mindful Minimalist' - Priya, 26, designer, capsule wardrobe advocate, quality over quantity.",
    valueProposition: "Sustainable fashion that doesn't compromise on style, quality, or accessibility. Transparent supply chain, certified materials, carbon-neutral shipping.",
    objectives: [
      "Become top-of-mind for sustainable fashion in India",
      "Achieve 40% repeat purchase rate",
      "Build 10k engaged community members",
      "Launch 2 new sustainable material innovations per year"
    ],
    messaging: "Wear the Change - Every purchase supports a more sustainable future. Fashion shouldn't cost the earth.",
    toneOfVoice: "Authentic, inspiring, educational, approachable. We speak as a trusted friend guiding the sustainability journey.",
    competitorPositioning: "Patagonia = activism leader, premium price. Reformation = trendy, US-centric. We = accessible sustainability for Indian urban professionals, transparent pricing, local relevance.",
    documents: ["Brand Strategy Deck 2026", "Competitive Analysis Q1 2026", "Customer Research Summary"],
    createdBy: "demo-user-1",
    createdAt: "2026-01-05T10:00:00Z",
    updatedAt: "2026-01-15T14:00:00Z",
  },
];

export const demoBrandGuidelines: BrandGuideline[] = [
  {
    id: "bg1",
    brandId: "b1",
    title: "Logo Usage",
    category: "Visual",
    content: "Primary logo requires 24px clear space. Never stretch, rotate, or recolor. Use monochrome version on colored backgrounds. Minimum width: 120px digital, 25mm print.",
    isRequired: true,
    order: 1,
    createdBy: "demo-user-1",
    createdAt: "2026-01-05T10:00:00Z",
    updatedAt: "2026-01-15T14:00:00Z",
  },
  {
    id: "bg2",
    brandId: "b1",
    title: "Color Palette",
    category: "Visual",
    content: "Primary: Forest Green (#2D5A3D), Warm Sand (#E8DCC8), Deep Forest (#1A3C2E). Secondary: Leaf Green (#4A7C59), Light Sand (#F5F0E8). Use 60/30/10 rule for primary/secondary/accent.",
    isRequired: true,
    order: 2,
    createdBy: "demo-user-1",
    createdAt: "2026-01-05T10:00:00Z",
    updatedAt: "2026-01-15T14:00:00Z",
  },
  {
    id: "bg3",
    brandId: "b1",
    title: "Typography",
    category: "Visual",
    content: "Headlines: Inter Bold. Body: Inter Regular. Captions: Inter Medium. Maximum 2 font weights per design. Line height 1.5 for body, 1.2 for headlines.",
    isRequired: true,
    order: 3,
    createdBy: "demo-user-1",
    createdAt: "2026-01-05T10:00:00Z",
    updatedAt: "2026-01-15T14:00:00Z",
  },
  {
    id: "bg4",
    brandId: "b1",
    title: "Sustainability Claims",
    category: "Messaging",
    content: "All claims must be verifiable with third-party certifications. Use 'certified organic cotton (GOTS)', 'recycled polyester (GRS)', 'carbon-neutral shipping (verified)'. Never use vague terms like 'eco-friendly' without qualification.",
    isRequired: true,
    order: 4,
    createdBy: "demo-user-1",
    createdAt: "2026-01-05T10:00:00Z",
    updatedAt: "2026-01-15T14:00:00Z",
  },
  {
    id: "bg5",
    brandId: "b1",
    title: "Social Media Voice",
    category: "Content",
    content: "Conversational but authoritative. Use 'we' for brand actions, 'you' for customer benefits. Emojis: 🌿 ♻️ 🌱 🌍 ✨. Hashtags: #WearTheChange #SustainableStyle #EvolvingApes. Tag partners and certifications.",
    isRequired: true,
    order: 5,
    createdBy: "demo-user-1",
    createdAt: "2026-01-05T10:00:00Z",
    updatedAt: "2026-01-15T14:00:00Z",
  },
];

export const demoMarketingCalendarEvents: MarketingCalendarEvent[] = [
  {
    id: "mce1",
    brandId: "b1",
    campaignId: "mc1",
    planId: "mp1",
    taskId: null,
    meetingId: null,
    type: "Content Publish",
    title: "Sustainable Stories - Episode 1: Organic Cotton Journey",
    description: "Publish first episode of Sustainable Stories blog/video series",
    startDate: "2026-01-20",
    endDate: "2026-01-20",
    allDay: true,
    channel: "Content",
    status: "Completed",
    assignee: "demo-user-1",
    color: "bg-blue-500",
    createdBy: "demo-user-1",
    createdAt: "2026-01-10T10:00:00Z",
    updatedAt: "2026-01-20T14:00:00Z",
  },
  {
    id: "mce2",
    brandId: "b1",
    campaignId: "mc2",
    planId: "mp1",
    taskId: null,
    meetingId: null,
    type: "Campaign Launch",
    title: "Eco-Community Instagram Campaign Launch",
    description: "Launch UGC campaign with #WearTheChange hashtag",
    startDate: "2026-02-01",
    endDate: "2026-02-01",
    allDay: true,
    channel: "Social Media",
    status: "Completed",
    assignee: "demo-user-1",
    color: "bg-emerald-500",
    createdBy: "demo-user-1",
    createdAt: "2026-01-20T10:00:00Z",
    updatedAt: "2026-02-01T14:00:00Z",
  },
  {
    id: "mce3",
    brandId: "b1",
    campaignId: "mc1",
    planId: "mp1",
    taskId: null,
    meetingId: null,
    type: "Content Publish",
    title: "Sustainable Stories - Episode 2: Recycled Materials Deep Dive",
    description: "Publish second episode focusing on recycled polyester",
    startDate: "2026-02-15",
    endDate: "2026-02-15",
    allDay: true,
    channel: "Content",
    status: "In Progress",
    assignee: "demo-user-1",
    color: "bg-blue-500",
    createdBy: "demo-user-1",
    createdAt: "2026-01-10T10:00:00Z",
    updatedAt: "2026-02-10T14:00:00Z",
  },
  {
    id: "mce4",
    brandId: "b1",
    campaignId: "mc2",
    planId: "mp1",
    taskId: null,
    meetingId: null,
    type: "Milestone",
    title: "Instagram Community Reaches 5k Followers",
    description: "Milestone: 5,000 engaged followers on Instagram",
    startDate: "2026-02-20",
    endDate: "2026-02-20",
    allDay: true,
    channel: "Social Media",
    status: "Scheduled",
    assignee: "demo-user-1",
    color: "bg-purple-500",
    createdBy: "demo-user-1",
    createdAt: "2026-01-20T10:00:00Z",
    updatedAt: "2026-01-20T14:00:00Z",
  },
  {
    id: "mce5",
    campaignId: null,
    brandId: "b1",
    planId: "mp1",
    taskId: null,
    meetingId: null,
    type: "Review",
    title: "Q1 Marketing Plan Mid-Quarter Review",
    description: "Review Q1 plan performance, adjust budget allocation",
    startDate: "2026-02-15",
    endDate: "2026-02-15",
    allDay: true,
    channel: null,
    status: "Completed",
    assignee: "demo-user-1",
    color: "bg-amber-500",
    createdBy: "demo-user-1",
    createdAt: "2026-01-01T10:00:00Z",
    updatedAt: "2026-02-15T14:00:00Z",
  },
  {
    id: "mce6",
    brandId: "b2",
    campaignId: "mc4",
    planId: "mp3",
    taskId: null,
    meetingId: null,
    type: "Campaign Launch",
    title: "AI Assistant v2.0 Product Launch",
    description: "Official launch of Lumina Tech AI Assistant v2.0",
    startDate: "2026-02-01",
    endDate: "2026-02-01",
    allDay: true,
    channel: "Content",
    status: "Scheduled",
    assignee: "demo-user-1",
    color: "bg-emerald-500",
    createdBy: "demo-user-1",
    createdAt: "2026-01-15T10:00:00Z",
    updatedAt: "2026-01-25T15:00:00Z",
  },
  {
    id: "mce7",
    brandId: "b3",
    campaignId: "mc5",
    planId: "mp4",
    taskId: null,
    meetingId: null,
    type: "Content Publish",
    title: "Wellness Wednesday - Week 1: Morning Routines",
    description: "First Wellness Wednesday blog post on morning wellness routines",
    startDate: "2026-03-18",
    endDate: "2026-03-18",
    allDay: true,
    channel: "Content",
    status: "Scheduled",
    assignee: "demo-user-2",
    color: "bg-blue-500",
    createdBy: "demo-user-2",
    createdAt: "2026-02-20T10:00:00Z",
    updatedAt: "2026-02-25T14:00:00Z",
  },
];