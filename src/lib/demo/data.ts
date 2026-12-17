// All records are fictional DEMO DATA for the Agency OS product demo.
export type ClientStatus = "Active" | "Onboarding" | "Paused" | "Churn risk";
export interface Client {
  id: string; name: string; industry: string; status: ClientStatus; manager: string;
  services: string[]; retainer: number; adBudget: number; spend: number; revenue: number;
  purchases: number; impressions: number; clicks: number; contractStart: string; contractEnd: string;
  website: string; city: string; color: string;
  contacts: { name: string; role: string; email: string; phone: string }[];
  costs: { employee: number; software: number; other: number };
  notes: string[];
}
export interface Employee { id: string; name: string; role: Role; email: string; clients: string[]; capacity: number; score: number; monthlyCost: number }
export type Role = "Agency Owner" | "Admin" | "Marketing Manager" | "Performance Marketer" | "Creative Strategist" | "Account Manager" | "Finance Manager";
/** Admin is retired from active role options; existing records keep their value. */
export const ROLES: Role[] = ["Agency Owner", "Marketing Manager", "Performance Marketer", "Creative Strategist", "Account Manager", "Finance Manager"];
export type TaskStatus = "Not Started" | "In Progress" | "Review" | "Completed";
export const TASK_STATUSES: TaskStatus[] = ["Not Started", "In Progress", "Review", "Completed"];
export type Priority = "Low" | "Medium" | "High" | "Urgent";
export type DeliverableStatus = "Draft" | "Submitted" | "Under Review" | "Approved" | "Changes Requested" | "Rejected";
export const DELIVERABLE_STATUSES: DeliverableStatus[] = ["Draft", "Submitted", "Under Review", "Approved", "Changes Requested", "Rejected"];
export interface Task {
  id: string;
  title: string;
  clientId: string;
  assignee: string;
  status: TaskStatus;
  priority: Priority;
  due: string;
  recurring?: "Weekly" | "Monthly";
  project: string;
  // Agency deliverable extensions
  isAgencyDeliverable?: boolean;
  agencyId?: string;
  brandId?: string;
  assignmentId?: string;
  deliverableStatus?: DeliverableStatus;
  submittedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewComments?: string;
  createdAt?: string;
  updatedAt?: string;
}
export interface Campaign {
  id: string;
  clientId: string;
  brandId?: string;
  name: string;
  objective: string;
  status: "Active" | "Paused" | "Learning" | "Completed" | "Draft" | "Planned" | "Archived";
  platform: "Meta" | "Google" | "Other";
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  atc: number;
  checkout: number;
  purchases: number;
  revenue: number;
  // Marketing-specific extensions
  planId?: string | null;
  channel?: string;
  campaignType?: string;
  startDate?: string;
  endDate?: string;
  plannedBudget?: number;
  tags?: string[];
  description?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  archivedAt?: string | null;
  archivedBy?: string | null;
}
export interface AdSet { id: string; campaignId: string; name: string; audience: string; spend: number; impressions: number; clicks: number; purchases: number; revenue: number }
export interface Ad { id: string; adSetId: string; name: string; format: "Video" | "Static" | "Carousel" | "UGC"; hook: string; spend: number; impressions: number; clicks: number; purchases: number; revenue: number; hue: number }
export type ApprovalStatus = "Pending" | "Approved" | "Rejected" | "Changes requested";
export interface Approval { id: string; clientId: string; type: "Campaign" | "Creative" | "Budget" | "Strategy" | "Report"; title: string; requestedBy: string; submitted: string; deadline: string; description: string; attachment: string; status: ApprovalStatus; comments: { by: string; text: string; at: string }[] }
export type InvoiceStatus = "Draft" | "Sent" | "Paid" | "Overdue" | "Cancelled";
export interface Invoice { id: string; number: string; clientId: string; amount: number; issued: string; due: string; status: InvoiceStatus; description: string }
export interface Alert { id: string; category: "Performance" | "Client" | "Payment" | "Campaign" | "Approval" | "Task" | "Contract"; title: string; detail: string; at: string; read: boolean; severity: "critical" | "warning" | "info"; resolved?: boolean }
export interface Meeting { id: string; title: string; clientId?: string; type: "Client" | "Internal"; date: string; time: string; participants: string[]; notes: string; followUps: string[] }
export interface Report { id: string; clientId: string; type: "Weekly performance" | "Monthly performance" | "Campaign" | "Client growth" | "Marketing audit"; period: string; created: string; status: "Draft" | "Ready" | "Shared"; comments: { by: string; text: string }[] }
export interface Message { id: string; clientId: string; channel: "Email" | "WhatsApp" | "Meeting note" | "Portal"; from: string; text: string; at: string; status: "Awaiting reply" | "Replied" | "Follow-up" | "Closed" }
export interface Automation { id: string; name: string; trigger: string; condition: string; action: string; active: boolean; runs: number; lastRun: string }
export interface Integration { id: string; name: string; category: string; description: string; status: "Connected (demo)" | "Not connected" | "Needs attention"; mark: string }
export interface Doc { id: string; clientId: string; name: string; kind: string; size: string; date: string; shared: boolean }

export const TODAY = "2026-11-21";


// 30-day daily series for the performance dashboard, scaled to campaign totals
export const daily = Array.from({ length: 30 }, (_, i) => {
  const d = new Date("2026-10-23"); d.setDate(d.getDate() + i);
  const wave = 1 + 0.18 * Math.sin(i / 3.2) + (i > 22 ? 0.15 : 0);
  const roasW = 2.75 - 0.012 * i + 0.15 * Math.cos(i / 2.5);
  const spend = Math.round((1580000 / 30) * wave);
  return { date: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), spend, revenue: Math.round(spend * roasW), roas: +roasW.toFixed(2), cpa: Math.round(470 + i * 3 + 30 * Math.sin(i / 2)), ctr: +(1.25 - i * 0.004 + 0.06 * Math.sin(i / 3)).toFixed(2), purchases: Math.round((spend / (470 + i * 3)) ) };
});

export const plans = [
  { id: "starter", name: "Starter", price: 1499, clients: 5, team: 3, ai: 200, features: ["Client CRM", "Projects & tasks", "Basic reports", "Meta Ads (1 account)"] },
  { id: "growth", name: "Growth", price: 3999, clients: 20, team: 10, ai: 1500, features: ["Everything in Starter", "Brand OS", "Approvals", "Automation (10 workflows)", "Profitability"] },
  { id: "ai-pro", name: "AI Pro", price: 9999, clients: 75, team: 30, ai: 10000, features: ["Everything in Growth", "AI Marketing Assistant (5 modes)", "Unlimited automations", "White-label portal", "Priority support"] },
];

export const AUDIT_CATEGORIES = ["Meta Ads", "Website", "Landing Page", "Instagram", "Creative", "Conversion Funnel", "Retention"] as const;
export interface Finding { id: string; category: (typeof AUDIT_CATEGORIES)[number]; clientId: string; problem: string; evidence: string; basis: "Evidence" | "Hypothesis"; severity: "Critical" | "High" | "Medium" | "Low"; action: string; priority: "P1" | "P2" | "P3"; impact: string; assignee: string; status: "Open" | "In progress" | "Resolved" }

// Finance types (also exported from financeData.ts for backward compatibility)
export type BudgetLevel = "Organization" | "Brand" | "MarketingPlan" | "Campaign" | "AgencyAssignment" | "AgencyService";

export interface Budget {
  id: string;
  organizationId: string;
  brandId?: string;
  level: BudgetLevel;
  referenceId?: string;
  name: string;
  category: string;
  period: "Monthly" | "Quarterly" | "Annual" | "Custom";
  startDate: string;
  endDate: string;
  allocatedAmount: number;
  currency: string;
  description: string;
  status: BudgetStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  archivedBy: string | null;
}

export interface BudgetAllocation {
  budgetId: string;
  allocatedAmount: number;
  committedAmount: number;
  actualAmount: number;
  remainingAmount: number;
  utilizationPercentage: number;
}

export interface Expense {
  id: string;
  organizationId: string;
  brandId: string;
  clientId?: string;
  category: ExpenseCategory;
  vendor: string;
  agencyId?: string;
  assignmentId?: string;
  serviceId?: string;
  campaignId?: string;
  amount: number;
  currency: string;
  expenseDate: string;
  dueDate?: string;
  paymentStatus: ExpensePaymentStatus;
  paymentDate?: string;
  paymentMethod?: string;
  referenceNumber: string;
  description: string;
  receiptRef?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  archivedBy: string | null;
}

export interface Revenue {
  id: string;
  organizationId: string;
  brandId: string;
  clientId: string;
  category: RevenueCategory;
  source: string;
  invoiceId?: string;
  amount: number;
  currency: string;
  revenueDate: string;
  paymentStatus: RevenuePaymentStatus;
  paymentReceivedDate?: string;
  referenceNumber: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  archivedBy: string | null;
}
