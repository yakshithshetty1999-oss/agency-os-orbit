import { UserPlus, Activity, Upload, History,
  LayoutDashboard, Building2, Users, KanbanSquare, LineChart, Megaphone, ClipboardCheck, FileText,
  MessagesSquare, CheckCircle2, CalendarDays, Bell, IndianRupee, Receipt, Sparkles, Workflow,
  Plug, ShieldCheck, Settings, CreditCard, FolderOpen, Bot, MessageSquareText, Gauge, Contact, Palette, BookOpen, ListTodo, Send, Target, Siren, ScrollText, SlidersHorizontal, type LucideIcon,
} from "lucide-react";

export interface NavItem { title: string; to: string; icon: LucideIcon }
export const agencyNav: { label: string; items: NavItem[] }[] = [
  { label: "Workspace", items: [
    { title: "Overview", to: "/", icon: LayoutDashboard },
    { title: "Team Management", to: "/team", icon: Users },
    { title: "Projects & Tasks", to: "/projects", icon: KanbanSquare },
  ] },
  { label: "CRM & Data", items: [
    { title: "Clients & Brands", to: "/clients", icon: Building2 },
    { title: "Contacts", to: "/contacts", icon: Contact },
    { title: "Leads", to: "/leads", icon: UserPlus },
    { title: "Activities", to: "/activities", icon: Activity },
    { title: "Import Data", to: "/imports", icon: Upload },
    { title: "Import History", to: "/imports/history", icon: History },
  ] },
  { label: "Marketing", items: [
    { title: "Performance Dashboard", to: "/performance", icon: LineChart },
    { title: "Campaigns", to: "/campaigns", icon: Megaphone },
    { title: "Marketing Audit", to: "/audit", icon: ClipboardCheck },
    { title: "Reports", to: "/reports", icon: FileText },
  ] },
  { label: "Collaboration", items: [
    { title: "Communication Hub", to: "/communication", icon: MessagesSquare },
    { title: "Approvals", to: "/approvals", icon: CheckCircle2 },
    { title: "Meetings & Calendar", to: "/meetings", icon: CalendarDays },
    { title: "Reminders & Alerts", to: "/alerts", icon: Bell },
  ] },
  { label: "Business", items: [
    { title: "Revenue & Profitability", to: "/revenue", icon: IndianRupee },
    { title: "Invoices & Payments", to: "/invoices", icon: Receipt },
  ] },
  { label: "Intelligence", items: [
    { title: "Automation", to: "/automation", icon: Workflow },
  ] },
  { label: "AI Assistant", items: [
    { title: "AI Home", to: "/assistant", icon: Bot },
    { title: "AI Marketing Assistant", to: "/ai", icon: MessageSquareText },
    { title: "Marketing Intelligence", to: "/assistant/marketing", icon: Gauge },
    { title: "Client Intelligence", to: "/assistant/clients", icon: Contact },
    { title: "Creative Intelligence", to: "/assistant/creative", icon: Palette },
    { title: "Agency Knowledge Base", to: "/assistant/knowledge", icon: BookOpen },
    { title: "Tasks & Workflows", to: "/assistant/tasks", icon: ListTodo },
    { title: "Client Communication", to: "/assistant/communication", icon: Send },
    { title: "Goals & Milestones", to: "/assistant/goals", icon: Target },
    { title: "Alerts & Monitoring", to: "/assistant/alerts", icon: Siren },
    { title: "Assistant History", to: "/assistant/history", icon: ScrollText },
    { title: "Assistant Settings", to: "/assistant/settings", icon: SlidersHorizontal },
  ] },
  { label: "Settings", items: [
    { title: "Integrations", to: "/integrations", icon: Plug },
    { title: "Permissions & Roles", to: "/permissions", icon: ShieldCheck },
    { title: "Agency Profile", to: "/profile", icon: Settings },
    { title: "Subscription & Billing", to: "/billing", icon: CreditCard },
  ] },
];

export const brandNav: { label: string; items: NavItem[] }[] = [
  { label: "Brand workspace", items: [
    { title: "Brand Overview", to: "/brand", icon: LayoutDashboard },
    { title: "Performance Reports", to: "/brand/reports", icon: FileText },
    { title: "Campaign Performance", to: "/brand/campaigns", icon: LineChart },
    { title: "Marketing Audit", to: "/brand/audit", icon: ClipboardCheck },
  ] },
  { label: "Collaborate", items: [
    { title: "Creative Approvals", to: "/brand/creative-approvals", icon: CheckCircle2 },
    { title: "Campaign Approvals", to: "/brand/campaign-approvals", icon: Megaphone },
    { title: "Communication", to: "/brand/communication", icon: MessagesSquare },
    { title: "Meetings", to: "/brand/meetings", icon: CalendarDays },
    { title: "Documents", to: "/brand/documents", icon: FolderOpen },
    { title: "Invoices", to: "/brand/invoices", icon: Receipt },
  ] },
  { label: "Assist", items: [
    { title: "AI Brand Assistant", to: "/brand/assistant", icon: Sparkles },
    { title: "Settings", to: "/brand/settings", icon: Settings },
  ] },
];
