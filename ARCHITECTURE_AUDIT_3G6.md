# Architecture Audit — Stage 3G.6 Brand Finance & Profitability

## Existing Financial Infrastructure

### 1. Invoice System (Already Exists)
- **Agency OS**: `/invoices` route with full CRUD
- **Brand OS**: `/brand/business/invoices` using `RecordPage` with "invoices" collection
- **Invoice Model** (`data.ts`): `id, number, clientId, amount, issued, due, status, description`
- Status: Draft, Sent, Paid, Overdue, Cancelled

### 2. Brand Business Finance Routes (Already Exist)
| Route | Component | Description |
|-------|-----------|-------------|
| `/brand/business/revenue` | `RevenuePage` | Campaign-attributed revenue |
| `/brand/business/expenses` | `RecordPage` ("expenses") | Brand marketing expenditure |
| `/brand/business/invoices` | `RecordPage` ("invoices") | Agency invoices |
| `/brand/business/payments` | `RecordPage` ("payments") | Marketing payments |
| `/brand/marketing/budget` | `BudgetPage` | Channel allocations, spend vs allocated |

### 3. Existing Financial Models
- **Invoice** (`data.ts`): `id, number, clientId, amount, issued, due, status, description`
- **RecordItem** (`brand/model.ts`): Used for expenses, invoices, payments, deliverables, etc.
- **MarketingPlan** (`brandMarketingData.ts`): `budget, allocatedBudget, spentBudget`
- **MarketingCampaign** (`brandMarketingData.ts`): `plannedBudget, actualSpend`
- **AgencyContract** (`agencyManagementData.ts`): `type, startDate, endDate, renewalDate, status, documentRef`
- **AgencyAssignment** (`agencyManagementData.ts`): links brand-agency with services, scope

### 4. Brand Finance Analytics (Already Exists)
- **`brandFinance()`** in `analytics.ts`: Calculates marketing contribution
  - `spend, revenue` from campaigns
  - `retainers` from connected agencies
  - `other` expenses (excluding Advertising, Retainer)
  - `contribution = marketingContribution(revenue, spend, retainers, other)`
  - `outstanding` invoices

### 4. Existing Finance Pages
- **BudgetPage** (`/brand/marketing/budget`): Channel allocations, budget vs actual, utilization
- **RevenuePage** (`/brand/business/revenue`): Campaign-attributed revenue, channel revenue
- **RecordPage** for expenses, invoices, payments (generic CRUD)

---

## Reuse vs New Implementation

| Feature | Reuse | Extend | Create New |
|---------|-------|--------|------------|
| Invoice CRUD | ✅ | | |
| Payment records | ✅ | | |
| Expense records (RecordItem) | ✅ | | |
| Payment records | ✅ | | |
| MarketingPlan budget fields | ✅ | | |
| MarketingCampaign budget fields | ✅ | | |
| AgencyContract | ✅ | | |
| AgencyAssignment | ✅ | | |
| `brandFinance()` analytics | ✅ | | |
| BudgetPage | | ✅ Enhance | |
| RevenuePage | | ✅ Enhance | |
| **Budget entity** (multi-level) | | | ✅ |
| **Expense entity** (with agency/campaign links) | | | ✅ |
| **Revenue entity** (with invoice linking) | | | ✅ |
| **Budget allocation tracking** (allocated/committed/actual) | | | ✅ |
| **Financial Overview Dashboard** | | | ✅ |
| **Profitability Reports** | | | ✅ |
| **Finance Navigation** | | | ✅ |
| **Finance data in Zustand store** | | | ✅ |
| **Demo finance data** | | | ✅ |
| **Finance tests** | | | ✅ |

---

## New Entities to Create

### 1. Budget Entity
```typescript
interface Budget {
  id: string;
  organizationId: string;
  brandId?: string;
  level: "Organization" | "Brand" | "MarketingPlan" | "Campaign" | "AgencyAssignment" | "AgencyService";
  referenceId?: string; // planId, campaignId, assignmentId, serviceId
  name: string;
  category: string;
  period: "Monthly" | "Quarterly" | "Annual" | "Custom";
  startDate: string;
  endDate: string;
  allocatedAmount: number;
  currency: string;
  description: string;
  status: "Draft" | "Active" | "Closed" | "Archived";
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
```

### 2. Budget Allocation Tracking
```typescript
interface BudgetAllocation {
  budgetId: string;
  allocatedAmount: number;
  committedAmount: number; // approved/contracted but not paid
  actualAmount: number;    // actual expenses recorded
  remainingAmount: number; // allocated - actual - committed
  utilizationPercentage: number;
}
```

### 3. Expense Entity (Enhanced)
```typescript
interface Expense {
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
  paymentStatus: "Pending" | "Approved" | "Paid" | "Overdue" | "Cancelled";
  paymentDate?: string;
  paymentMethod?: string;
  referenceNumber: string;
  description: string;
  receiptRef?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
```

### 4. Revenue Entity
```typescript
interface Revenue {
  id: string;
  organizationId: string;
  brandId: string;
  clientId: string;
  category: string;
  source: string;
  invoiceId?: string; // link to existing Invoice
  amount: number;
  currency: string;
  revenueDate: string;
  paymentStatus: "Recognized" | "Invoiced" | "Received" | "Partial";
  paymentReceivedDate?: string;
  referenceNumber: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}
```

### 5. Expense Categories
```typescript
type ExpenseCategory =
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
```

---

## New Routes to Create

| Route | Component | Description |
|-------|-----------|-------------|
| `/brand/finance/overview` | `FinanceOverviewPage` | Financial Overview Dashboard |
| `/brand/finance/budgets` | `FinanceBudgetsPage` | Budget Management |
| `/brand/finance/expenses` | `FinanceExpensesPage` | Expense Management |
| `/brand/finance/revenue` | `FinanceRevenuePage` | Revenue Management |
| `/brand/finance/invoices-payments` | `FinanceInvoicesPaymentsPage` | Invoices & Payments |
| `/brand/finance/profitability` | `FinanceProfitabilityPage` | Profitability Reports |

---

## Navigation Structure

Add new "Brand Finance" section to `brandNavigation`:
```typescript
{ label: "Brand Finance", items: [
  I("Financial Overview", "/brand/finance/overview", LineChart, "finance"),
  I("Budgets", "/brand/finance/budgets", Wallet, "finance"),
  I("Expenses", "/brand/finance/expenses", Wallet, "finance"),
  I("Revenue", "/brand/finance/revenue", IndianRupee, "finance"),
  I("Invoices & Payments", "/brand/finance/invoices-payments", Receipt, "finance"),
  I("Profitability", "/brand/finance/profitability", TrendingUp, "finance"),
] }
```

Update `brandRoutePermission` to include `/brand/finance` → "finance"

---

## Zustand Store Extensions

Add to `initialDemoState()`:
```typescript
budgets: [] as F.Budget[],
expenses: [] as F.Expense[],
revenue: [] as F.Revenue[],
```

Add to `loadAgencySeed()`:
```typescript
const { demoBudgets, demoExpenses, demoRevenue } = await import("./financeData");
...
budgets: demoBudgets,
expenses: demoExpenses,
revenue: demoRevenue,
```

---

## Integration Points

| Module | Integration |
|--------|-------------|
| Brand Foundation | All finance records reference `brandId`; archived brands handled |
| Brand Marketing | Link marketing budgets to plans/campaigns; campaign spend vs budget |
| Agency Management | Agency expenses link to assignments/services/contracts; retainers from contracts |
| CRM Invoices | Reuse existing Invoice model; associate with brand; link revenue to invoices |
| Analytics | Reuse chart components, KPI cards, formatting utilities |

---

## Permissions

| Role | Finance Access |
|------|---------------|
| Owner | Full |
| Admin | Full |
| Finance Manager | Manage records & reports |
| Brand Manager | Read for authorized brands; edit if permitted |
| Marketing Manager | View marketing budgets/expenses |
| Internal Team | Restricted per existing perms |
| External Agency | No org-wide finance access |
| Client Viewer | No internal profitability data |

---

## Demo Data Requirements

- Multiple brands with different financial situations
- Budgets at org, brand, plan, campaign levels
- Expenses linked to agencies, campaigns, assignments
- Revenue linked to invoices, brands, clients
- Some paid/partially paid invoices
- Some outstanding/overdue invoices
- Positive and negative profitability brands
- Agency expenses linked to assignments
- Marketing expenses linked to campaigns
- Budgets with allocated/committed/actual tracking

---

## Testing Strategy

### New Test Files
- `BrandFinanceDashboard.test.tsx`
- `BrandBudgets.test.tsx`
- `BrandExpenses.test.tsx`
- `BrandRevenue.test.tsx`
- `BrandInvoices.test.tsx`
- `BrandProfitability.test.tsx`

### Test Coverage
- Financial calculations (net profit, margin, budget utilization, overrun)
- Data integrity (valid brand refs, org isolation, cross-brand isolation)
- CRUD operations for budgets, expenses, revenue
- Invoice/payment integration
- Dashboard filtering
- Profitability calculations
- Regression: existing CRM invoice, client, campaign, agency tests