export const BRAND_ROLES = ["Brand Owner", "Brand Manager"] as const;
export type BrandRole = (typeof BRAND_ROLES)[number];
export type Permission =
  "overview" | "marketing" | "collaboration" | "approve" | "finance" | "admin" | "ai";
export const permissions: Record<BrandRole, readonly Permission[]> = {
  "Brand Owner": ["overview", "marketing", "collaboration", "approve", "finance", "admin", "ai"],
  // Billing/finance and team, integration, ownership and security settings stay with the Brand Owner.
  "Brand Manager": ["overview", "marketing", "collaboration", "approve", "ai"],
};
/** Maps retired role names kept in saved data onto the two active roles. */
export function normalizeBrandRole(role: unknown): BrandRole {
  return role === "Brand Owner" ? "Brand Owner" : "Brand Manager";
}
export const can = (role: BrandRole, permission: Permission) =>
  (permissions[role] ?? permissions[normalizeBrandRole(role)]).includes(permission);
export interface BrandProfile {
  name: string;
  website: string;
  industry: string;
  email: string;
  contact: string;
  phone: string;
  size: string;
  country: string;
  currency: string;
  timezone: string;
  logo: string;
  budget: number;
  allocations: { channel: string; amount: number }[];
  preferences: Record<string, boolean>;
}
export interface BrandCampaign {
  id: string;
  name: string;
  platform: string;
  objective: string;
  agencyId: string;
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  visits: number;
  atc: number;
  checkout: number;
  purchases: number;
  revenue: number;
  reach: number;
  newCustomers: number;
  status: string;
}
export interface Agency {
  id: string;
  name: string;
  contact: string;
  email: string;
  services: string[];
  status: string;
  start: string;
  end: string;
  retainer: number;
  manager: string;
  lastActivity: string;
  grants: string[];
  team: string[];
}
export interface RecordItem {
  id: string;
  title: string;
  agencyId: string;
  status: string;
  date: string;
  description: string;
  category: string;
  priority: string;
  assignee: string;
  amount: number;
  due: string;
  attachment: string;
  comments: { text: string; by: string; at: string }[];
  saved: boolean;
}
export interface Message {
  id: string;
  agencyId: string;
  author: string;
  text: string;
  at: string;
  attachments: string[];
  read: boolean;
}
export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: BrandRole;
  status: string;
}
export interface Decision {
  id: string;
  approvalId: string;
  date: string;
  agencyId: string;
  observation: string;
  recommendation: string;
  decision: string;
  actor: string;
  executionDate: string;
  taskId: string;
  campaignId: string;
  outcome: string;
  evidence: string;
}
export interface AuditEvent {
  id: string;
  at: string;
  actor: string;
  title: string;
  kind: string;
  target: string;
  agencyId: string;
}
export interface Notification {
  id: string;
  title: string;
  category: string;
  severity: string;
  description: string;
  date: string;
  read: boolean;
  resolved: boolean;
  destination: string;
}
export interface Insight {
  id: string;
  title: string;
  evidence: string;
  action: string;
  priority: string;
  agencyId: string;
  channel: string;
  measurement: string;
  status: string;
}
export interface Chat {
  id: string;
  title: string;
  messages: { id: string; role: "user" | "assistant"; text: string; saved: boolean }[];
}
export interface Workspace {
  id: string;
  profile: BrandProfile;
  campaigns: BrandCampaign[];
  agencies: Agency[];
  reports: RecordItem[];
  deliverables: RecordItem[];
  approvals: RecordItem[];
  meetings: RecordItem[];
  documents: RecordItem[];
  invoices: RecordItem[];
  expenses: RecordItem[];
  payments: RecordItem[];
  messages: Message[];
  team: TeamMember[];
  decisions: Decision[];
  activity: AuditEvent[];
  notifications: Notification[];
  insights: Insight[];
  chats: Chat[];
  plan: string;
  billingCycle: string;
  cancelled: boolean;
  onboarded: boolean;
}
export type Collection =
  | "reports"
  | "deliverables"
  | "approvals"
  | "meetings"
  | "documents"
  | "invoices"
  | "expenses"
  | "payments";
export interface BrandApi {
  getWorkspace(workspaceId: string): Promise<Workspace>;
  decide(
    workspaceId: string,
    approvalId: string,
    decision: "Approved" | "Rejected" | "Changes requested",
    comment: string,
  ): Promise<void>;
  connectAgency(
    workspaceId: string,
    agency: Pick<Agency, "name" | "email" | "services">,
  ): Promise<void>;
}
// Production adapters must authorise workspace membership AND agency grants on every request.
// A demo role selector is presentation only, never an authentication/authorisation boundary.
export function agencyCanAccess(
  workspace: Workspace,
  agencyId: string,
  resourceAgencyId: string,
  grant: string,
) {
  const agency = workspace.agencies.find((a) => a.id === agencyId);
  return (
    agency?.status === "Connected" && agencyId === resourceAgencyId && agency.grants.includes(grant)
  );
}

// Demo projection prevents finance content from leaking through assistant/report/detail paths.
export function scopeWorkspace(w: Workspace, role: BrandRole): Workspace {
  if (can(role, "finance")) return w;
  return {
    ...w,
    invoices: [],
    payments: [],
    expenses: [],
    agencies: w.agencies.map((a) => ({ ...a, retainer: 0 })),
    reports: w.reports.filter((r) => !["Revenue", "Marketing Budget"].includes(r.category)),
    approvals: w.approvals.filter((a) => a.category !== "Budget"),
    notifications: w.notifications.filter((n) => n.category !== "Payments"),
    chats: w.chats.map((c) => ({
      ...c,
      messages: c.messages.filter((m) => !m.text.includes("marketing contribution")),
    })),
  };
}
