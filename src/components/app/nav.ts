import { UserPlus, UserCircle, UserCog, FolderKanban, Activity, Upload,
  LayoutDashboard, Building2, Users, KanbanSquare, LineChart, Megaphone, ClipboardCheck, FileText,
  MessagesSquare, CheckCircle2, CalendarDays, Bell, IndianRupee, Receipt, Sparkles, Workflow,
  Plug, ShieldCheck, Settings, CreditCard, FolderOpen, Bot, MessageSquareText, Gauge, Contact, Palette, BookOpen, ListTodo, Send, Target, Siren, ScrollText, SlidersHorizontal,
  Briefcase, FileBarChart2, Lightbulb, ClipboardList, Tag, type LucideIcon,
} from "lucide-react";

export interface NavItem { title: string; to: string; icon: LucideIcon; soon?: boolean; isNew?: boolean; /** Only the authorised Agency Owner sees this entry. */ ownerOnly?: boolean; /** Draws the colourful accent bar in the Agency OS sidebar for this entry only. */ highlight?: boolean }
/** Agency OS navigation only — never rendered inside Brand OS (see src/lib/brand/nav.ts). */
export const agencyNav: { label: string; items: NavItem[] }[] = [
  { label: "Dashboard", items: [
    { title: "Agency Dashboard", to: "/", icon: LayoutDashboard },
    { title: "My Workspace", to: "/workspace", icon: UserCircle, isNew: true },
    { title: "Team Dashboard", to: "/team-dashboard", icon: Gauge, isNew: true },
  ] },
  { label: "Team Workspace", items: [
    { title: "My Marketing Workspace", to: "/my-marketing", icon: Briefcase, isNew: true },
    { title: "Marketing Reporting Centre", to: "/my-marketing/reports", icon: FileBarChart2, isNew: true },
    { title: "Insights & Recommendations", to: "/my-marketing/insights", icon: Lightbulb, isNew: true },
    { title: "Report Reviews", to: "/my-marketing/reviews", icon: ClipboardCheck, isNew: true },
  ] },
  { label: "Clients & Brands", items: [
    { title: "All Clients", to: "/clients", icon: Building2 },
    { title: "Brand Directory", to: "/brands", icon: Tag, isNew: true },
  ] },
  { label: "Client Communication", items: [
    { title: "Communication Hub", to: "/communication", icon: MessagesSquare },
    { title: "Client Approvals", to: "/approvals", icon: CheckCircle2 },
    { title: "Message Drafts", to: "/assistant/communication", icon: Send },
  ] },
  { label: "CRM & Leads", items: [
    { title: "Leads", to: "/leads", icon: UserPlus },
    { title: "Contacts", to: "/contacts", icon: Contact },
    { title: "Activities", to: "/activities", icon: Activity },
    { title: "Import Data", to: "/imports", icon: Upload },
  ] },
  { label: "Campaign Management", items: [{ title: "Campaigns", to: "/campaigns", icon: Megaphone }] },
  { label: "Marketing Analytics", items: [
    { title: "Performance Dashboard", to: "/performance", icon: LineChart },
    { title: "Marketing Intelligence", to: "/assistant/marketing", icon: Gauge },
    { title: "Marketing Audit", to: "/audit", icon: ClipboardCheck },
  ] },
  { label: "Creative Studio", items: [{ title: "Creative Intelligence", to: "/assistant/creative", icon: Palette }] },
  { label: "Tasks & Projects", items: [
    { title: "Team Tasks", to: "/team-tasks", icon: KanbanSquare, isNew: true },
    { title: "Team Projects", to: "/team-projects", icon: FolderKanban, isNew: true },
    { title: "Projects & Tasks", to: "/projects", icon: KanbanSquare },
    { title: "AI Tasks & Workflows", to: "/assistant/tasks", icon: ListTodo },
  ] },
  { label: "Calendar & Planning", items: [
    { title: "Team Calendar", to: "/team-calendar", icon: CalendarDays, isNew: true },
    { title: "Meetings & Calendar", to: "/meetings", icon: CalendarDays },
    { title: "Reminders & Alerts", to: "/alerts", icon: Bell },
    { title: "Goals & Milestones", to: "/assistant/goals", icon: Target },
  ] },
  { label: "Documents & Reports", items: [{ title: "Client Reports", to: "/reports", icon: FileText }] },
  { label: "Agency Knowledge Base", items: [{ title: "Knowledge Library", to: "/assistant/knowledge", icon: BookOpen }] },
  { label: "Automation & Workflows", items: [
    { title: "Automation", to: "/automation", icon: Workflow },
    { title: "Monitoring Rules", to: "/assistant/alerts", icon: Siren },
  ] },
  { label: "Finance & Billing", items: [
    { title: "Revenue & Profitability", to: "/revenue", icon: IndianRupee },
    { title: "Invoices & Payments", to: "/invoices", icon: Receipt },
  ] },
  { label: "Team Management", items: [
    { title: "Team Workspace", to: "/team-workspace", icon: Users, isNew: true },
    { title: "Members & Roles", to: "/team-members", icon: UserCog, isNew: true },
    { title: "Team", to: "/team", icon: Users },
    { title: "Roles & Permissions", to: "/permissions", icon: ShieldCheck },
  ] },
  { label: "AI Assistant", items: [
    { title: "AI Marketing Assistant", to: "/ai", icon: MessageSquareText },
    { title: "AI Home", to: "/assistant", icon: Bot },
    { title: "Client Intelligence", to: "/assistant/clients", icon: Contact },
    { title: "Assistant History", to: "/assistant/history", icon: ScrollText },
    { title: "Assistant Settings", to: "/assistant/settings", icon: SlidersHorizontal },
  ] },
  { label: "Settings", items: [
    { title: "Agency Profile", to: "/profile", icon: Settings },
    { title: "OR-E Waitlist Request", to: "/access-requests", icon: ClipboardList, isNew: true, ownerOnly: true, highlight: true },
    { title: "All Logs", to: "/logs", icon: ScrollText, isNew: true },
    { title: "Integrations", to: "/integrations", icon: Plug },
    { title: "Subscription & Billing", to: "/billing", icon: CreditCard },
  ] },
];

/** Legacy Brand Portal preview inside Agency OS (client view). Brand OS itself uses src/lib/brand/nav.ts. */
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
