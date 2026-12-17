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
  Package,
  Palette,
  Contact,
  CalendarRange,
  RefreshCw,
  FileCheck,
  PenTool,
  ShieldUser,
  ClipboardCheck,
  DollarSign,
  PieChart,
  BarChart2,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "./model";
export interface BrandNavItem {
  title: string;
  to: string;
  icon: LucideIcon;
  permission: Permission;
  /** Not built yet: shown as "Soon", not clickable. */
  soon?: boolean;
}
const I = (title: string, to: string, icon: LucideIcon, permission: Permission): BrandNavItem => ({ title, to, icon, permission });
const SOON = (title: string, icon: LucideIcon, permission: Permission): BrandNavItem => ({ title, to: `#soon-${title}`, icon, permission, soon: true });
/** Brand OS navigation only — never rendered inside Agency OS. No agency-private modules. */
export const brandNavigation: { label: string; items: BrandNavItem[] }[] = [
  { label: "Business Dashboard", items: [
    I("Business Overview", "/brand/dashboard", LayoutDashboard, "overview"),
    I("Notifications", "/brand/notifications", Bell, "overview"),
    I("Business Alerts", "/brand/ai/alerts", TriangleAlert, "ai"),
  ] },
  { label: "Business Analytics", items: [
    I("Marketing Contribution", "/brand/marketing/overview", LineChart, "marketing"),
    I("Revenue", "/brand/business/revenue", IndianRupee, "finance"),
  ] },
  { label: "Products & Inventory", items: [SOON("Products & Inventory", Package, "overview")] },
  { label: "Marketing & Campaigns", items: [
    I("Campaigns", "/brand/marketing/campaigns", Megaphone, "marketing"),
    I("Marketing Reports", "/brand/marketing/reports", FileText, "marketing"),
  ] },
  { label: "Advertising Performance", items: [
    I("Performance Dashboard", "/brand/marketing/performance", Gauge, "marketing"),
    I("Marketing Forecasts", "/brand/ai/forecasts", TrendingUp, "ai"),
  ] },
  { label: "Creative & Content Studio", items: [SOON("Creative & Content Studio", Palette, "marketing")] },
  { label: "Customers & CRM", items: [SOON("Customers & CRM", Contact, "overview")] },
  { label: "Agency Management", items: [
    I("Agency Directory", "/brand/agencies", Building2, "collaboration"),
    I("Brand Assignments", "/brand/agencies/assignments", Users, "collaboration"),
    I("Services & Contracts", "/brand/agencies/services-contracts", FileCheck, "collaboration"),
    I("Agency Performance", "/brand/agencies/performance", TrendingUp, "collaboration"),
    I("Agency Access", "/brand/agencies/access", ShieldUser, "admin"),
    I("Agency Deliverables", "/brand/agencies/deliverables", ClipboardCheck, "collaboration"),
    I("Meetings", "/brand/meetings", CalendarDays, "collaboration"),
    I("Decision Log", "/brand/decisions", ListChecks, "collaboration"),
  ] },
  { label: "Approvals & Requests", items: [I("Approvals", "/brand/approvals", CheckCircle2, "collaboration")] },
  { label: "Communication", items: [
    I("Messages", "/brand/communication/messages", MessagesSquare, "collaboration"),
    I("Email", "/brand/communication/email", Mail, "collaboration"),
    I("WhatsApp", "/brand/communication/whatsapp", MessagesSquare, "collaboration"),
    I("Activity Timeline", "/brand/communication/activity", History, "collaboration"),
  ] },
  { label: "Goals & Growth Plans", items: [
    I("Goals & Milestones", "/brand/ai-assistant/goals", Target, "ai"),
    I("Growth Recommendations", "/brand/ai/recommendations", Lightbulb, "ai"),
  ] },
  { label: "Marketing Calendar", items: [SOON("Marketing Calendar", CalendarRange, "marketing")] },
  { label: "Brand Documents", items: [
    I("Documents", "/brand/communication/documents", FolderOpen, "collaboration"),
    I("Brand Knowledge", "/brand/ai-assistant/knowledge", BookOpen, "ai"),
  ] },
  { label: "AI Intelligence", items: [
    I("AI Brand Assistant", "/brand/ai-assistant/chat", MessageSquareText, "ai"),
    I("AI Assistant Intelligence", "/brand/ai-assistant/intelligence", Sparkles, "ai"),
  ] },
  { label: "Brand Finance", items: [
    I("Financial Overview", "/brand/finance/overview", LineChart, "finance"),
    I("Budgets", "/brand/finance/budgets", Wallet, "finance"),
    I("Expenses", "/brand/finance/expenses", Wallet, "finance"),
    I("Revenue", "/brand/finance/revenue", IndianRupee, "finance"),
    I("Invoices & Payments", "/brand/finance/invoices-payments", Receipt, "finance"),
    I("Profitability", "/brand/finance/profitability", TrendingUp, "finance"),
  ] },
  { label: "Marketing Budget", items: [
    I("Marketing Budget", "/brand/marketing/budget", Wallet, "finance"),
    I("Expenses", "/brand/business/expenses", Wallet, "finance"),
    I("Invoices", "/brand/business/invoices", Receipt, "finance"),
    I("Payments", "/brand/business/payments", CreditCard, "finance"),
  ] },
  { label: "Brand Settings", items: [
    I("Brand Profile", "/brand/settings/profile", Settings, "overview"),
    I("Team & Permissions", "/brand/settings/team", Users, "admin"),
    I("All Logs", "/brand/settings/logs", History, "admin"),
    I("Integrations", "/brand/settings/integrations", Plug, "admin"),
    I("Subscription", "/brand/settings/subscription", ShieldCheck, "admin"),
  ] },
];
/** Things the Brand OS search bar can run, not just pages it can open. */
export interface BrandSearchAction {
  title: string;
  /** Extra words that should find this action when typed into search. */
  keywords: string;
  to: string;
  search?: Record<string, string>;
  permission: Permission;
  icon: LucideIcon;
}
export const brandSearchActions: BrandSearchAction[] = [
  {
    title: "Pull live report",
    keywords: "pull live report live reporting refresh report sync marketing data",
    to: "/brand/ai-assistant/intelligence",
    search: { report: "live" },
    permission: "ai",
    icon: RefreshCw,
  },
];
/** Permission required for a Brand OS URL (direct access), including routes not in the menu. */
export function brandRoutePermission(path: string): Permission | null {
  const items = brandNavigation.flatMap((g) => g.items).filter((i) => !i.soon);
  const hit = items.filter((i) => path === i.to || path.startsWith(i.to + "/")).sort((a, b) => b.to.length - a.to.length)[0];
  if (hit) return hit.permission;
  if (path.startsWith("/brand/ai")) return "ai";
  if (path.startsWith("/brand/business")) return "finance";
  if (path.startsWith("/brand/marketing")) return "marketing";
  if (path.startsWith("/brand/communication")) return "collaboration";
  if (path.startsWith("/brand/agencies")) return "collaboration";
  if (path.startsWith("/brand/finance")) return "finance";
  if (/^\/brand\/settings\/(team|logs|integrations|subscription)/.test(path)) return "admin";
  return null;
}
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
