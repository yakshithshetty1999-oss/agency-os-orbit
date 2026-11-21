import {
  LayoutDashboard,
  LineChart,
  Bell,
  Megaphone,
  FileText,
  Wallet,
  Building2,
  ClipboardList,
  CheckCircle2,
  CalendarDays,
  MessagesSquare,
  Mail,
  FolderOpen,
  History,
  IndianRupee,
  Receipt,
  CreditCard,
  Sparkles,
  Lightbulb,
  TriangleAlert,
  TrendingUp,
  Settings,
  Users,
  Plug,
  ShieldCheck,
  ListChecks,
  Bot,
  MessageSquareText,
  Gauge,
  BookOpen,
  ListTodo,
  Target,
  Siren,
  ScrollText,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "./model";
export interface BrandNavItem {
  title: string;
  to: string;
  icon: LucideIcon;
  permission: Permission;
}
export const brandNavigation: { label: string; items: BrandNavItem[] }[] = [
  {
    label: "Overview",
    items: [
      {
        title: "Business Overview",
        to: "/brand/dashboard",
        icon: LayoutDashboard,
        permission: "overview",
      },
      {
        title: "Marketing Performance",
        to: "/brand/marketing-overview",
        icon: LineChart,
        permission: "marketing",
      },
      { title: "Notifications", to: "/brand/notifications", icon: Bell, permission: "overview" },
    ],
  },
  {
    label: "Marketing",
    items: [
      {
        title: "Performance Dashboard",
        to: "/brand/marketing/performance",
        icon: LineChart,
        permission: "marketing",
      },
      {
        title: "Campaigns",
        to: "/brand/marketing/campaigns",
        icon: Megaphone,
        permission: "marketing",
      },
      {
        title: "Marketing Reports",
        to: "/brand/marketing/reports",
        icon: FileText,
        permission: "marketing",
      },
      {
        title: "Marketing Budget",
        to: "/brand/marketing/budget",
        icon: Wallet,
        permission: "finance",
      },
    ],
  },
  {
    label: "Agency Management",
    items: [
      {
        title: "Connected Agencies",
        to: "/brand/agencies",
        icon: Building2,
        permission: "collaboration",
      },
      {
        title: "Deliverables",
        to: "/brand/deliverables",
        icon: ClipboardList,
        permission: "collaboration",
      },
      {
        title: "Approvals",
        to: "/brand/approvals",
        icon: CheckCircle2,
        permission: "collaboration",
      },
      {
        title: "Decision Log",
        to: "/brand/decisions",
        icon: ListChecks,
        permission: "collaboration",
      },
      { title: "Meetings", to: "/brand/meetings", icon: CalendarDays, permission: "collaboration" },
    ],
  },
  {
    label: "Communication",
    items: [
      {
        title: "Messages",
        to: "/brand/communication/messages",
        icon: MessagesSquare,
        permission: "collaboration",
      },
      { title: "Email", to: "/brand/communication/email", icon: Mail, permission: "collaboration" },
      {
        title: "WhatsApp",
        to: "/brand/communication/whatsapp",
        icon: MessagesSquare,
        permission: "collaboration",
      },
      {
        title: "Documents",
        to: "/brand/communication/documents",
        icon: FolderOpen,
        permission: "collaboration",
      },
      {
        title: "Activity Timeline",
        to: "/brand/communication/activity",
        icon: History,
        permission: "collaboration",
      },
    ],
  },
  {
    label: "Business",
    items: [
      { title: "Revenue", to: "/brand/business/revenue", icon: IndianRupee, permission: "finance" },
      { title: "Expenses", to: "/brand/business/expenses", icon: Wallet, permission: "finance" },
      { title: "Invoices", to: "/brand/business/invoices", icon: Receipt, permission: "finance" },
      {
        title: "Payments",
        to: "/brand/business/payments",
        icon: CreditCard,
        permission: "finance",
      },
    ],
  },
  {
    label: "AI Intelligence",
    items: [
      { title: "AI Brand Assistant", to: "/brand/ai/assistant", icon: Sparkles, permission: "ai" },
      {
        title: "Recommendations",
        to: "/brand/ai/recommendations",
        icon: Lightbulb,
        permission: "ai",
      },
      { title: "Alerts", to: "/brand/ai/alerts", icon: TriangleAlert, permission: "ai" },
      {
        title: "Marketing Forecasts",
        to: "/brand/ai/forecasts",
        icon: TrendingUp,
        permission: "ai",
      },
    ],
  },
  {
    label: "AI Assistant",
    items: [
      { title: "Assistant Home", to: "/brand/ai-assistant", icon: Bot, permission: "ai" },
      { title: "AI Chat", to: "/brand/ai-assistant/chat", icon: MessageSquareText, permission: "ai" },
      { title: "Performance Intelligence", to: "/brand/ai-assistant/intelligence", icon: Gauge, permission: "ai" },
      { title: "Knowledge Base", to: "/brand/ai-assistant/knowledge", icon: BookOpen, permission: "ai" },
      { title: "Tasks & Workflows", to: "/brand/ai-assistant/tasks", icon: ListTodo, permission: "ai" },
      { title: "Goals & Milestones", to: "/brand/ai-assistant/goals", icon: Target, permission: "ai" },
      { title: "Alerts & Monitoring", to: "/brand/ai-assistant/alerts", icon: Siren, permission: "ai" },
      { title: "Assistant History", to: "/brand/ai-assistant/history", icon: ScrollText, permission: "ai" },
      { title: "Assistant Settings", to: "/brand/ai-assistant/settings", icon: SlidersHorizontal, permission: "ai" },
    ],
  },
  {
    label: "Settings",
    items: [
      {
        title: "Brand Profile",
        to: "/brand/settings/profile",
        icon: Settings,
        permission: "overview",
      },
      { title: "Team & Permissions", to: "/brand/settings/team", icon: Users, permission: "admin" },
      {
        title: "Integrations",
        to: "/brand/settings/integrations",
        icon: Plug,
        permission: "admin",
      },
      {
        title: "Subscription",
        to: "/brand/settings/subscription",
        icon: ShieldCheck,
        permission: "admin",
      },
    ],
  },
];
export const brandSeo = (title: string, description: string) => ({
  meta: [
    { title: `${title} · Brand OS` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · Brand OS` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
