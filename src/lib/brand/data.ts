import type { Workspace } from "./model";
export const PERIOD = { start: "2026-10-23", end: "2026-11-21", label: "23 Oct – 21 Nov 2026" };
export const plans = [
  {
    id: "free",
    name: "Free",
    price: 0,
    features: [
      "Brand workspace",
      "Basic agency connection",
      "Limited dashboard",
      "Standard reporting",
      "Basic approvals",
    ],
  },
  {
    id: "pro",
    name: "Brand Pro",
    price: 999,
    features: [
      "Advanced analytics",
      "Extended reporting",
      "More integrations",
      "Basic AI assistant",
    ],
  },
  {
    id: "growth",
    name: "Brand Growth",
    price: 2499,
    features: [
      "Advanced AI intelligence",
      "Recommendations",
      "Custom alerts",
      "Forecasts",
      "Advanced reporting",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: null,
    features: [
      "Multiple teams",
      "Advanced permissions",
      "Custom integrations",
      "API access",
      "Enterprise support",
    ],
  },
];
export const integrations = [
  {
    id: "meta",
    name: "Meta Ads",
    mark: "∞",
    category: "Advertising",
    description: "Campaigns, ad accounts and paid social attribution.",
    selection: "Ad account",
  },
  {
    id: "google",
    name: "Google Ads",
    mark: "G",
    category: "Advertising",
    description: "Search, Shopping and Performance Max campaigns.",
    selection: "Customer account",
  },
  {
    id: "ga4",
    name: "Google Analytics 4",
    mark: "GA",
    category: "Analytics",
    description: "Website sessions, events and conversion journeys.",
    selection: "Analytics property",
  },
  {
    id: "shopify",
    name: "Shopify",
    mark: "S",
    category: "Commerce",
    description: "Orders, revenue, products and customer value.",
    selection: "Store domain",
  },
  {
    id: "whatsapp",
    name: "WhatsApp Business",
    mark: "W",
    category: "Communication",
    description: "Authorised business messaging and reminders.",
    selection: "Business phone",
  },
  {
    id: "gmail",
    name: "Gmail",
    mark: "@",
    category: "Communication",
    description: "Authorised agency emails and follow-ups.",
    selection: "Google account",
  },
  {
    id: "calendar",
    name: "Google Calendar",
    mark: "31",
    category: "Productivity",
    description: "Meeting scheduling and calendar reminders.",
    selection: "Calendar",
  },
  {
    id: "payments",
    name: "Payments",
    mark: "₹",
    category: "Finance",
    description: "Authorised billing and transaction reconciliation.",
    selection: "Payment provider",
  },
];
/** A blank workspace shell used until the signed-in sample data arrives, and for new workspaces. */
export function emptyWorkspace(id = "evolving-apes", name = "Evolving Apes"): Workspace {
  return {
    id,
    profile: {
      name, website: "", industry: "", email: "", contact: "", phone: "", size: "", country: "India",
      currency: "INR", timezone: "Asia/Kolkata", logo: "", budget: 0, allocations: [],
      preferences: { "Marketing alerts": true, "Agency updates": true, Approvals: true, "Meeting reminders": true, "Payment reminders": true, "Weekly digest": true },
    },
    campaigns: [], agencies: [], reports: [], deliverables: [], approvals: [], meetings: [], documents: [],
    invoices: [], expenses: [], payments: [], messages: [], team: [], decisions: [], activity: [],
    notifications: [], insights: [], chats: [], plan: "pro", billingCycle: "Monthly", cancelled: false, onboarded: true,
  };
}
