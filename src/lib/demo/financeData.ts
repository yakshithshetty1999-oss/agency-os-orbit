// Brand Finance - Data models and demo data
// All records are fictional DEMO DATA for the Agency OS product demo.

export type BudgetLevel = "Organization" | "Brand" | "MarketingPlan" | "Campaign" | "AgencyAssignment" | "AgencyService";
export type BudgetStatus = "Draft" | "Active" | "Closed" | "Archived";
export type ExpenseCategory =
  | "Marketing & Advertising"
  | "Agency Fees"
  | "Creative Production"
  | "Content Production"
  | "Software & Tools"
  | "Operations"
  | "Personnel"
  | "Production & Logistics"
  | "Consulting"
  | "Other";
export type ExpensePaymentStatus = "Pending" | "Approved" | "Paid" | "Overdue" | "Cancelled";
export type RevenuePaymentStatus = "Recognized" | "Invoiced" | "Received" | "Partial" | "Pending" | "Overdue";
export type RevenueCategory =
  | "Retainer"
  | "Project Fee"
  | "Performance Bonus"
  | "Media Commission"
  | "Production Markup"
  | "Other";

export const BUDGET_LEVELS: BudgetLevel[] = [
  "Organization", "Brand", "MarketingPlan", "Campaign", "AgencyAssignment", "AgencyService"
];
export const BUDGET_STATUSES: BudgetStatus[] = ["Draft", "Active", "Closed", "Archived"];
export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Marketing & Advertising", "Agency Fees", "Creative Production", "Content Production",
  "Software & Tools", "Operations", "Personnel", "Production & Logistics", "Consulting", "Other"
];
export const EXPENSE_PAYMENT_STATUSES: ExpensePaymentStatus[] = ["Pending", "Approved", "Paid", "Overdue", "Cancelled"];
export const REVENUE_CATEGORIES: RevenueCategory[] = ["Retainer", "Project Fee", "Performance Bonus", "Media Commission", "Production Markup", "Other"];
export const REVENUE_PAYMENT_STATUSES: RevenuePaymentStatus[] = ["Recognized", "Invoiced", "Received", "Partial", "Pending", "Overdue"];

export interface Budget {
  id: string;
  organizationId: string;
  brandId?: string;
  level: BudgetLevel;
  referenceId?: string; // planId, campaignId, assignmentId, serviceId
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
  committedAmount: number; // approved/contracted but not paid
  actualAmount: number;    // actual expenses recorded
  remainingAmount: number; // allocated - actual - committed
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
  invoiceId?: string; // link to existing Invoice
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

export const BUDGET_PERIODS = ["Monthly", "Quarterly", "Annual", "Custom"] as const;

// Demo data
const ORG_ID = "d3e00000-0000-4000-8000-000000000001";

export const demoBudgets: Budget[] = [
  // Organization-level budget
  {
    id: "budget-org-1",
    organizationId: ORG_ID,
    brandId: undefined,
    level: "Organization",
    name: "FY 2026-27 Organization Budget",
    category: "Operations",
    period: "Annual",
    startDate: "2026-04-01",
    endDate: "2027-03-31",
    allocatedAmount: 50000000,
    currency: "INR",
    description: "Annual operating budget for Northwind Growth Co.",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-04-01T10:00:00Z",
    updatedAt: "2026-04-01T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  // Brand-level budgets
  {
    id: "budget-b1-1",
    organizationId: ORG_ID,
    brandId: "b1",
    level: "Brand",
    name: "Evolving Apes FY 2026-27 Brand Budget",
    category: "Marketing",
    period: "Annual",
    startDate: "2026-04-01",
    endDate: "2027-03-31",
    allocatedAmount: 6000000,
    currency: "INR",
    description: "Full year marketing budget for Evolving Apes",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-04-01T10:00:00Z",
    updatedAt: "2026-04-01T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "budget-b2-1",
    organizationId: ORG_ID,
    brandId: "b2",
    level: "Brand",
    name: "Lumina Tech FY 2026-27 Brand Budget",
    category: "Marketing",
    period: "Annual",
    startDate: "2026-04-01",
    endDate: "2027-03-31",
    allocatedAmount: 4500000,
    currency: "INR",
    description: "Full year marketing budget for Lumina Tech",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-04-01T10:00:00Z",
    updatedAt: "2026-04-01T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  // Marketing Plan budgets
  {
    id: "budget-mp1-1",
    organizationId: ORG_ID,
    brandId: "b1",
    level: "MarketingPlan",
    referenceId: "mp1",
    name: "Q1 2026 Sustainable Fashion Campaign",
    category: "Campaign",
    period: "Quarterly",
    startDate: "2026-01-01",
    endDate: "2026-03-31",
    allocatedAmount: 1500000,
    currency: "INR",
    description: "Q1 budget for Sustainable Stories campaign",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2025-12-15T10:00:00Z",
    updatedAt: "2025-12-15T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "budget-mp2-1",
    organizationId: ORG_ID,
    brandId: "b1",
    level: "MarketingPlan",
    referenceId: "mp2",
    name: "Holiday 2025 Campaign",
    category: "Campaign",
    period: "Quarterly",
    startDate: "2025-10-01",
    endDate: "2025-12-31",
    allocatedAmount: 2000000,
    currency: "INR",
    description: "Holiday season campaign budget",
    status: "Closed",
    createdBy: "demo-user-1",
    createdAt: "2025-09-15T10:00:00Z",
    updatedAt: "2025-12-31T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  // Campaign budgets
  {
    id: "budget-mc1-1",
    organizationId: ORG_ID,
    brandId: "b1",
    level: "Campaign",
    referenceId: "mc1",
    name: "Sustainable Stories Content Series Budget",
    category: "Content",
    period: "Quarterly",
    startDate: "2026-01-15",
    endDate: "2026-03-31",
    allocatedAmount: 500000,
    currency: "INR",
    description: "Budget for Sustainable Stories content series",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-01-10T10:00:00Z",
    updatedAt: "2026-01-10T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  // Agency Assignment budgets
  {
    id: "budget-asg1-1",
    organizationId: ORG_ID,
    brandId: "b1",
    level: "AgencyAssignment",
    referenceId: "asg1",
    name: "Northwind Growth Co. - Paid Media Lead",
    category: "Agency Fees",
    period: "Monthly",
    startDate: "2026-02-01",
    endDate: "2027-01-31",
    allocatedAmount: 100000,
    currency: "INR",
    description: "Monthly retainer for Northwind paid media management",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-02-01T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "budget-asg2-1",
    organizationId: ORG_ID,
    brandId: "b1",
    level: "AgencyAssignment",
    referenceId: "asg2",
    name: "Form & Field Studio - Creative Production",
    category: "Creative Production",
    period: "Monthly",
    startDate: "2026-08-01",
    endDate: "2027-07-31",
    allocatedAmount: 20000,
    currency: "INR",
    description: "Monthly creative production retainer",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-08-01T10:00:00Z",
    updatedAt: "2026-08-01T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
];

// Demo expenses - linked to brands, agencies, assignments, campaigns
export const demoExpenses: Expense[] = [
  // Evolving Apes (b1) expenses
  {
    id: "exp1",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Agency Fees",
    vendor: "Northwind Growth Co.",
    agencyId: "ag1",
    assignmentId: "asg1",
    campaignId: "mc1",
    amount: 100000,
    currency: "INR",
    expenseDate: "2026-02-01",
    dueDate: "2026-02-05",
    paymentStatus: "Paid",
    paymentDate: "2026-02-03",
    paymentMethod: "Bank Transfer",
    referenceNumber: "NW-INV-2026-001",
    description: "Monthly retainer - February 2026 (Paid Media Lead)",
    receiptRef: "NW-INV-2026-001.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-02-03T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "exp2",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Agency Fees",
    vendor: "Northwind Growth Co.",
    agencyId: "ag1",
    assignmentId: "asg1",
    campaignId: "mc2",
    amount: 100000,
    currency: "INR",
    expenseDate: "2026-03-01",
    dueDate: "2026-03-05",
    paymentStatus: "Paid",
    paymentDate: "2026-03-03",
    paymentMethod: "Bank Transfer",
    referenceNumber: "NW-INV-2026-002",
    description: "Monthly retainer - March 2026 (Paid Media Lead)",
    receiptRef: "NW-INV-2026-002.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-03-01T10:00:00Z",
    updatedAt: "2026-03-03T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "exp3",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Agency Fees",
    vendor: "Form & Field Studio",
    agencyId: "ag2",
    assignmentId: "asg2",
    campaignId: "mc1",
    amount: 20000,
    currency: "INR",
    expenseDate: "2026-02-01",
    dueDate: "2026-02-05",
    paymentStatus: "Paid",
    paymentDate: "2026-02-03",
    paymentMethod: "Bank Transfer",
    referenceNumber: "FF-INV-2026-001",
    description: "Creative retainer - February 2026 (Creative Production Partner)",
    receiptRef: "FF-INV-2026-001.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-02-03T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "exp4",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Creative Production",
    vendor: "Form & Field Studio",
    agencyId: "ag2",
    assignmentId: "asg2",
    serviceId: "svc3",
    campaignId: "mc1",
    amount: 15000,
    currency: "INR",
    expenseDate: "2026-01-20",
    dueDate: "2026-01-25",
    paymentStatus: "Paid",
    paymentDate: "2026-01-22",
    paymentMethod: "Bank Transfer",
    referenceNumber: "FF-INV-2026-002",
    description: "UGC video production - 3 concepts",
    receiptRef: "FF-INV-2026-002.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-01-20T10:00:00Z",
    updatedAt: "2026-01-22T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "exp5",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Marketing & Advertising",
    vendor: "Meta Ads",
    campaignId: "mc1",
    amount: 250000,
    currency: "INR",
    expenseDate: "2026-01-15",
    dueDate: "2026-01-20",
    paymentStatus: "Paid",
    paymentDate: "2026-01-18",
    paymentMethod: "Credit Card",
    referenceNumber: "META-2026-001",
    description: "Meta Ads spend - Sustainable Stories campaign",
    receiptRef: "META-2026-001.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-01-15T10:00:00Z",
    updatedAt: "2026-01-18T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "exp6",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Marketing & Advertising",
    vendor: "Google Ads",
    campaignId: "mc3",
    amount: 150000,
    currency: "INR",
    expenseDate: "2026-01-15",
    dueDate: "2026-01-20",
    paymentStatus: "Paid",
    paymentDate: "2026-01-18",
    paymentMethod: "Credit Card",
    referenceNumber: "GOOGLE-2026-001",
    description: "Google Ads spend - Holiday Gift Guide campaign",
    receiptRef: "GOOGLE-2026-001.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-01-15T10:00:00Z",
    updatedAt: "2026-01-18T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  // Lumina Tech (b2) expenses
  {
    id: "exp7",
    organizationId: ORG_ID,
    brandId: "b2",
    clientId: "c2",
    category: "Agency Fees",
    vendor: "Northwind Growth Co.",
    agencyId: "ag1",
    assignmentId: "asg4",
    campaignId: "mc4",
    amount: 80000,
    currency: "INR",
    expenseDate: "2026-02-01",
    dueDate: "2026-02-05",
    paymentStatus: "Paid",
    paymentDate: "2026-02-03",
    paymentMethod: "Bank Transfer",
    referenceNumber: "NW-INV-2026-003",
    description: "Monthly retainer - February 2026 (Launch Paid Media)",
    receiptRef: "NW-INV-2026-003.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-02-03T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "exp8",
    organizationId: ORG_ID,
    brandId: "b2",
    clientId: "c2",
    category: "Marketing & Advertising",
    vendor: "Meta Ads",
    campaignId: "mc4",
    amount: 200000,
    currency: "INR",
    expenseDate: "2026-02-01",
    dueDate: "2026-02-10",
    paymentStatus: "Paid",
    paymentDate: "2026-02-05",
    paymentMethod: "Credit Card",
    referenceNumber: "META-2026-002",
    description: "Meta Ads spend - Aura Wellness launch",
    receiptRef: "META-2026-002.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-02-05T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  // Heritage Foods (b4) expenses
  {
    id: "exp9",
    organizationId: ORG_ID,
    brandId: "b4",
    clientId: "c4",
    category: "Agency Fees",
    vendor: "Northwind Growth Co.",
    agencyId: "ag1",
    assignmentId: "asg5",
    amount: 80000,
    currency: "INR",
    expenseDate: "2026-02-01",
    dueDate: "2026-02-05",
    paymentStatus: "Paid",
    paymentDate: "2026-02-03",
    paymentMethod: "Bank Transfer",
    referenceNumber: "NW-INV-2026-004",
    description: "Monthly retainer - February 2026 (Performance Marketing)",
    receiptRef: "NW-INV-2026-004.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-02-03T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  // Pending/Overdue expenses
  {
    id: "exp10",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Agency Fees",
    vendor: "Northwind Growth Co.",
    agencyId: "ag1",
    assignmentId: "asg1",
    amount: 100000,
    currency: "INR",
    expenseDate: "2026-11-01",
    dueDate: "2026-11-05",
    paymentStatus: "Overdue",
    paymentDate: undefined,
    paymentMethod: "Bank Transfer",
    referenceNumber: "NW-INV-2026-011",
    description: "Monthly retainer - November 2026 (Paid Media Lead)",
    receiptRef: "NW-INV-2026-011.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "exp11",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Creative Production",
    vendor: "Form & Field Studio",
    agencyId: "ag2",
    assignmentId: "asg2",
    serviceId: "svc3",
    amount: 15000,
    currency: "INR",
    expenseDate: "2026-11-15",
    dueDate: "2026-11-20",
    paymentStatus: "Pending",
    paymentDate: undefined,
    paymentMethod: "Bank Transfer",
    referenceNumber: "FF-INV-2026-012",
    description: "UGC video production - batch 4",
    receiptRef: "FF-INV-2026-012.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-11-15T10:00:00Z",
    updatedAt: "2026-11-15T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "exp12",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Software & Tools",
    vendor: "Adobe Creative Cloud",
    amount: 50000,
    currency: "INR",
    expenseDate: "2026-11-01",
    dueDate: "2026-11-10",
    paymentStatus: "Approved",
    paymentDate: undefined,
    paymentMethod: "Credit Card",
    referenceNumber: "ADOBE-2026-11",
    description: "Annual Creative Cloud subscription",
    receiptRef: "ADOBE-2026-11.pdf",
    createdBy: "demo-user-1",
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
];

// Demo revenue - linked to invoices where applicable
export const demoRevenue: Revenue[] = [
  // Evolving Apes (b1) revenue
  {
    id: "rev1",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Retainer",
    source: "Northwind Growth Co. - Monthly Retainer",
    invoiceId: "i2",
    amount: 141600,
    currency: "INR",
    revenueDate: "2026-11-01",
    paymentStatus: "Received",
    paymentReceivedDate: "2026-11-14",
    referenceNumber: "REV-2026-001",
    description: "November 2026 retainer - Evolving Apes",
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-14T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "rev2",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Project Fee",
    source: "Form & Field Studio - Creative Production",
    invoiceId: "bi2",
    amount: 23600,
    currency: "INR",
    revenueDate: "2026-11-10",
    paymentStatus: "Pending",
    paymentReceivedDate: undefined,
    referenceNumber: "REV-2026-002",
    description: "Creative retainer invoice - Form & Field Studio",
    createdAt: "2026-11-10T10:00:00Z",
    updatedAt: "2026-11-10T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "rev3",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Performance Bonus",
    source: "Northwind Growth Co. - Q3 Performance Bonus",
    invoiceId: "i2",
    amount: 50000,
    currency: "INR",
    revenueDate: "2026-10-15",
    paymentStatus: "Received",
    paymentReceivedDate: "2026-10-20",
    referenceNumber: "REV-2026-003",
    description: "Q3 2026 performance bonus - ROAS exceeded target",
    createdAt: "2026-10-15T10:00:00Z",
    updatedAt: "2026-10-20T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  // Lumina Tech (b2) revenue
  {
    id: "rev4",
    organizationId: ORG_ID,
    brandId: "b2",
    clientId: "c2",
    category: "Retainer",
    source: "Northwind Growth Co. - Monthly Retainer",
    invoiceId: "i3",
    amount: 100300,
    currency: "INR",
    revenueDate: "2026-11-01",
    paymentStatus: "Pending",
    paymentReceivedDate: undefined,
    referenceNumber: "REV-2026-004",
    description: "November 2026 retainer - Lumina Tech",
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  // Heritage Foods (b4) revenue
  {
    id: "rev5",
    organizationId: ORG_ID,
    brandId: "b4",
    clientId: "c4",
    category: "Retainer",
    source: "Northwind Growth Co. - Monthly Retainer",
    invoiceId: "i4",
    amount: 76700,
    currency: "INR",
    revenueDate: "2026-11-01",
    paymentStatus: "Overdue",
    paymentReceivedDate: undefined,
    referenceNumber: "REV-2026-005",
    description: "November 2026 retainer - Heritage Foods",
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  // Project-based revenue
  {
    id: "rev6",
    organizationId: ORG_ID,
    brandId: "b1",
    clientId: "c1",
    category: "Project Fee",
    source: "Form & Field Studio - UGC Video Production",
    invoiceId: "bi2",
    amount: 23600,
    currency: "INR",
    revenueDate: "2026-11-20",
    paymentStatus: "Partial",
    paymentReceivedDate: "2026-11-25",
    referenceNumber: "REV-2026-006",
    description: "UGC video production batch 3 - partial payment received",
    createdAt: "2026-11-20T10:00:00Z",
    updatedAt: "2026-11-25T10:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
];

// Helper functions for budget allocation calculations
export function calculateBudgetAllocation(budget: Budget, expenses: Expense[]): BudgetAllocation {
  const budgetExpenses = expenses.filter((e) => {
    // Match expenses to budget based on level and reference
    if (budget.level === "Brand" && e.brandId === budget.brandId) return true;
    if (budget.level === "MarketingPlan" && budget.referenceId) {
      // Would need campaign/plan mapping
      return false;
    }
    if (budget.level === "Campaign" && budget.referenceId && e.campaignId === budget.referenceId) return true;
    if (budget.level === "AgencyAssignment" && budget.referenceId && e.assignmentId === budget.referenceId) return true;
    if (budget.level === "AgencyService" && budget.referenceId && e.serviceId === budget.referenceId) return true;
    if (budget.level === "Organization") return true; // Org level catches all
    return false;
  });

  const actualAmount = budgetExpenses.reduce((sum, e) => sum + e.amount, 0);
  const committedAmount = 0; // Would need contract/commitment data
  const remainingAmount = budget.allocatedAmount - actualAmount - committedAmount;
  const utilizationPercentage = budget.allocatedAmount > 0 ? (actualAmount / budget.allocatedAmount) * 100 : 0;

  return {
    budgetId: budget.id,
    allocatedAmount: budget.allocatedAmount,
    committedAmount: 0,
    actualAmount,
    remainingAmount,
    utilizationPercentage,
  };
}

export function getBudgetStatusColor(status: BudgetStatus): string {
  switch (status) {
    case "Draft": return "bg-gray-500";
    case "Active": return "bg-green-500";
    case "Closed": return "bg-purple-500";
    case "Archived": return "bg-gray-400";
    default: return "bg-gray-500";
  }
}

export function getBudgetStatusBadge(status: BudgetStatus): string {
  switch (status) {
    case "Draft": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    case "Active": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Closed": return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400";
    case "Archived": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

export function getExpenseStatusColor(status: ExpensePaymentStatus): string {
  switch (status) {
    case "Pending": return "bg-blue-500";
    case "Approved": return "bg-green-500";
    case "Paid": return "bg-green-500";
    case "Overdue": return "bg-red-500";
    case "Cancelled": return "bg-gray-400";
    default: return "bg-gray-500";
  }
}

export function getExpenseStatusBadge(status: ExpensePaymentStatus): string {
  switch (status) {
    case "Pending": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    case "Approved": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Paid": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Overdue": return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
    case "Cancelled": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

export function getRevenueStatusColor(status: RevenuePaymentStatus): string {
  switch (status) {
    case "Recognized": return "bg-blue-500";
    case "Invoiced": return "bg-yellow-500";
    case "Received": return "bg-green-500";
    case "Partial": return "bg-orange-500";
    default: return "bg-gray-500";
  }
}

export function getRevenueStatusBadge(status: RevenuePaymentStatus): string {
  switch (status) {
    case "Recognized": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    case "Invoiced": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
    case "Received": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Partial": return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
  }
}