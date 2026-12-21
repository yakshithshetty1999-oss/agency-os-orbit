import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CalendarDays,
  DollarSign,
  Edit,
  Filter,
  Plus,
  Search,
  Target,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { FormField } from "@/components/brand/ui";
import { PageHeader, StatusBadge, EmptyState, Bar } from "@/components/app/ui-bits";
import { useDemo } from "@/lib/demo/store";
import { useBrandMarketing } from "@/components/brand/useBrandMarketing";
import { useBrand } from "@/components/brand/useBrand";
import { can } from "@/lib/brand/model";
import { inr, num, pct, fmtDate, fmtRoas } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  type Budget,
  type BudgetStatus,
  type BudgetLevel,
  BUDGET_STATUSES,
  BUDGET_LEVELS,
  BUDGET_PERIODS,
  getBudgetStatusColor,
} from "@/lib/demo/financeData";
import { seo } from "@/lib/seo";

export interface BudgetsSearchParams {
  query?: string;
  status?: string;
  level?: string;
  period?: string;
}

const CAMPAIGN_STATUSES: BudgetStatus[] = ["Draft", "Active", "Closed", "Archived"];

function getBudgetStatusBadge(status: BudgetStatus): string {
  return getBudgetStatusBadge(status);
}

function getBudgetStatusIcon(status: BudgetStatus) {
  switch (status) {
    case "Draft": return <Calendar className="size-3.5" />;
    case "Active": return <TrendingUp className="size-3.5" />;
    case "Closed": return <CalendarDays className="size-3.5" />;
    case "Archived": return <Calendar className="size-3.5" />;
    default: return <Calendar className="size-3.5" />;
  }
}

export function BrandFinanceBudgets() {
  const { isArchived } = useBrandMarketing();
  const b = useBrand();
  const navigate = useNavigate({ from: "/brand/finance/budgets" });
  const search = useSearch({ from: "/brand/finance/budgets" });
  const { update, budgets, brands, campaigns, marketingPlans, agencyAssignments, agencies } = useDemo();
  const brandId = useBrandMarketing().brandId;

  const query = search.query || "";
  const status = search.status || "all";
  const level = search.level || "all";
  const period = search.period || "all";

  const filteredBudgets = useMemo(() => {
    return budgets.filter((budget) => {
      const matchesQuery = query.trim().length === 0 ||
        budget.name.toLowerCase().includes(query.toLowerCase()) ||
        budget.description.toLowerCase().includes(query.toLowerCase()) ||
        budget.category.toLowerCase().includes(query.toLowerCase());
      const matchesStatus = status === "all" || budget.status === status;
      const matchesLevel = level === "all" || budget.level === level;
      const matchesPeriod = period === "all" || budget.period === period;
      const matchesBrand = !brandId || budget.brandId === brandId;
      return matchesQuery && matchesStatus && matchesLevel && matchesPeriod && matchesBrand;
    });
  }, [budgets, query, status, level, period, brandId]);

  const sortedBudgets = useMemo(() =>
    [...filteredBudgets].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [filteredBudgets]
  );

  const totalAllocated = budgets
    .filter((b) => b.status === "Active")
    .reduce((sum, b) => sum + b.allocatedAmount, 0);
  const totalSpent = budgets
    .filter((b) => b.status === "Active")
    .reduce((sum, b) => {
      // Would need expense integration for actual spend
      return sum;
    }, 0);
  const activeCount = budgets.filter((b) => b.status === "Active").length;
  const draftCount = budgets.filter((b) => b.status === "Draft").length;

  const updateSearch = (patch: Partial<BudgetsSearchParams>) => {
    void navigate({
      to: `/brand/finance/budgets`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => {
          if (!next[key as keyof BudgetsSearchParams]) {
            delete next[key as keyof BudgetsSearchParams];
          }
        });
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void navigate({
      to: `/brand/finance/budgets`,
      search: {},
      replace: true,
    });
  };

  const hasActiveFilters = query.trim().length > 0 || status !== "all" || level !== "all" || period !== "all";

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [deleteBudgetId, setDeleteBudgetId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "",
    level: "Brand" as BudgetLevel,
    referenceId: "",
    period: "Annual" as "Monthly" | "Quarterly" | "Annual" | "Custom",
    startDate: new Date().toISOString().split("T")[0]!,
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
    allocatedAmount: 0,
    currency: "INR",
    status: "Draft" as BudgetStatus,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingBudget) {
      update("budgets", (current: Budget[]) =>
        current.map((b) =>
          b.id === editingBudget.id
            ? { ...b, ...formData, updatedAt: new Date().toISOString() }
            : b,
        ),
      );
      toast.success("Budget updated");
    } else {
      const newBudget: Budget = {
        id: `budget${Date.now()}`,
        organizationId: "d3e00000-0000-4000-8000-000000000001",
        ...(formData.level !== "Organization" && brandId ? { brandId } : {}),
        ...formData,
        createdBy: "demo-user-1",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archivedAt: null,
        archivedBy: null,
      };
      update("budgets", (current: Budget[]) => [...current, newBudget]);
      toast.success("Budget created");
    }
    setEditDialogOpen(false);
    setEditingBudget(null);
    resetForm();
  };

  const handleDelete = () => {
    if (!deleteBudgetId) return;

    update("budgets", (current: Budget[]) =>
      current.filter((b) => b.id !== deleteBudgetId),
    );
    toast.success("Budget deleted");
    setDeleteBudgetId(null);
  };

  const handleOpenEdit = (budget: Budget) => {
    setEditingBudget(budget);
    setFormData({
      name: budget.name,
      description: budget.description,
      category: budget.category,
      level: budget.level,
      referenceId: budget.referenceId || "",
      period: budget.period,
      startDate: budget.startDate,
      endDate: budget.endDate,
      allocatedAmount: budget.allocatedAmount,
      currency: budget.currency,
      status: budget.status,
    });
    setEditDialogOpen(true);
  };

  const handleNewBudget = () => {
    setEditingBudget(null);
    resetForm();
    setEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      category: "",
      level: "Brand",
      referenceId: "",
      period: "Annual",
      startDate: new Date().toISOString().split("T")[0]!,
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
      allocatedAmount: 0,
      currency: "INR",
      status: "Draft",
    });
  };

  const brand = brands.find((b) => b.id === brandId);
  const brandName = brand?.name || "All Brands";

  const levelOptions = BUDGET_LEVELS.map((l) => ({ value: l, label: l }));
  const periodOptions = BUDGET_PERIODS.map((p) => ({ value: p, label: p }));
  const statusOptions = BUDGET_STATUSES.map((s) => ({ value: s, label: s }));

  const getReferenceOptions = (level: BudgetLevel) => {
    switch (level) {
      case "MarketingPlan":
        return [{ value: "", label: "No Plan" }, ...marketingPlans.filter((p) => p.brandId === brandId).map((p) => ({ value: p.id, label: p.name }))];
      case "Campaign":
        return [{ value: "", label: "No Campaign" }, ...campaigns.filter((c) => c.brandId === brandId).map((c) => ({ value: c.id, label: c.name }))];
      case "AgencyAssignment":
        return [{ value: "", label: "No Assignment" }, ...agencyAssignments.filter((a) => a.brandId === brandId).map((a) => {
          const agency = agencies.find((ag) => ag.id === a.agencyId);
          return { value: a.id, label: `${agency?.name} → ${a.assignmentName}` };
        })];
      case "AgencyService":
        return [{ value: "", label: "No Service" }]; // Would need agency services
      default:
        return [{ value: "", label: "N/A" }];
    }
  };

  const referenceOptions = useMemo(() => getReferenceOptions(formData.level), [formData.level, brandId, marketingPlans, campaigns, agencyAssignments, agencies]);

  return (
    <div className="min-w-0">
      <PageHeader
        title="Budgets"
        description="Create and manage budgets at organization, brand, plan, campaign, and agency levels."
        actions={
          !isArchived && (
            <Button size="sm" onClick={handleNewBudget}>
              <Plus className="size-3.5 mr-1" />
              New Budget
            </Button>
          )
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Budgets</p>
              <p className="text-2xl font-bold">{String(budgets.length)}</p>
            </div>
            <div className="rounded-full bg-blue-100 p-2 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              <Wallet className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Active Budgets</p>
              <p className="text-2xl font-bold">{String(activeCount)}</p>
            </div>
            <div className="rounded-full bg-green-100 p-2 text-green-600 dark:bg-green-900/30 dark:text-green-400">
              <TrendingUp className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Draft Budgets</p>
              <p className="text-2xl font-bold">{String(draftCount)}</p>
            </div>
            <div className="rounded-full bg-yellow-100 p-2 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400">
              <Calendar className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Allocated (Active)</p>
              <p className="text-2xl font-bold">{inr(totalAllocated)}</p>
            </div>
            <div className="rounded-full bg-purple-100 p-2 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
              <DollarSign className="size-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="ds-section-title font-semibold">Budgets ({sortedBudgets.length})</h2>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearSearch}>
              <Filter className="size-3.5 mr-1" />
              Clear filters
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={query}
            onChange={(e) => updateSearch({ query: e.target.value })}
            placeholder="Search budgets..."
            className="w-64"
          />
          <Select value={status} onValueChange={(v) => updateSearch({ status: v })}>
            <SelectTrigger className="w-36"><SelectValue placeholder="All Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {BUDGET_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={level} onValueChange={(v) => updateSearch({ level: v })}>
            <SelectTrigger className="w-44"><SelectValue placeholder="All Levels" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              {BUDGET_LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={period} onValueChange={(v) => updateSearch({ period: v })}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All Periods" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Periods</SelectItem>
              {BUDGET_PERIODS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {sortedBudgets.length === 0 ? (
        <EmptyState
          title="No budgets found"
          description={hasActiveFilters ? "Try adjusting your filters." : "Create your first budget to get started."}
          action={!isArchived && {
            label: "New Budget",
            onClick: handleNewBudget,
            icon: Plus,
          }}
        />
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>Budget</TableHead>
                <TableHead className="hidden md:table-cell">Level</TableHead>
                <TableHead className="hidden lg:table-cell">Reference</TableHead>
                <TableHead className="hidden md:table-cell">Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right hidden sm:table-cell">Allocated</TableHead>
                <TableHead className="text-right hidden lg:table-cell">Spent</TableHead>
                <TableHead className="w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedBudgets.map((budget) => (
                <TableRow key={budget.id}>
                  <TableCell className="w-10">
                    <div className={cn("rounded-full w-8 h-8 flex items-center justify-center", getBudgetStatusColor(budget.status).replace("bg-", "bg-").replace("text-", ""))}>
                      {getBudgetStatusIcon(budget.status)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{budget.name}</p>
                      <p className="text-sm text-muted-foreground line-clamp-1">{budget.description}</p>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Badge variant="outline">{budget.level}</Badge>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {budget.referenceId ? (
                      <span className="text-sm text-muted-foreground">{budget.referenceId}</span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Badge variant="secondary">{budget.period}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={getBudgetStatusBadge(budget.status)}>
                      {budget.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right hidden sm:table-cell">{inr(budget.allocatedAmount)}</TableCell>
                  <TableCell className="text-right hidden lg:table-cell">
                    <span className="text-muted-foreground">—</span>
                  </TableCell>
                  <TableCell className="w-24 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {!isArchived && (
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(budget)} aria-label="Edit budget">
                          <Edit className="size-3.5" />
                        </Button>
                      )}
                      {!isArchived && (
                        <Button variant="ghost" size="icon" onClick={() => setDeleteBudgetId(budget.id)} aria-label="Delete budget">
                          <Trash2 className="size-3.5 text-red-500" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBudget ? "Edit Budget" : "New Budget"}</DialogTitle>
            <DialogDescription>
              {editingBudget ? "Update budget details and settings." : "Create a new budget at organization, brand, plan, campaign, or agency level."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Budget Name" required>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Enter budget name" disabled={isArchived} />
              </FormField>
              <FormField label="Level" required>
                <Select value={formData.level} onValueChange={(v) => setFormData({ ...formData, level: v as BudgetLevel })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived}>
                  {BUDGET_LEVELS.map((l) => (
                    <SelectItem key={l} value={l}>{l}</SelectItem>
                  ))}
                </Select>
              </FormField>
              <FormField label="Category" required>
                <Input value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} placeholder="e.g., Marketing, Operations" disabled={isArchived} />
              </FormField>
              <FormField label="Period" required>
                <Select value={formData.period} onValueChange={(v) => setFormData({ ...formData, period: v as "Monthly" | "Quarterly" | "Annual" | "Custom" })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived}>
                  {BUDGET_PERIODS.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </Select>
              </FormField>
              <FormField label="Status" required>
                <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v as BudgetStatus })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived}>
                  {BUDGET_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </Select>
              </FormField>
              <FormField label="Start Date" required>
                <Input type="date" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} disabled={isArchived} />
              </FormField>
              <FormField label="End Date" required>
                <Input type="date" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} disabled={isArchived} />
              </FormField>
              <FormField label="Allocated Amount (₹)" required>
                <Input type="number" value={formData.allocatedAmount} onChange={(e) => setFormData({ ...formData, allocatedAmount: Number(e.target.value) })} placeholder="0" disabled={isArchived} />
              </FormField>
              <FormField label="Currency">
                <Input value={formData.currency} onChange={(e) => setFormData({ ...formData, currency: e.target.value })} placeholder="INR" disabled={isArchived} />
              </FormField>
            </div>
            <FormField label="Reference (Plan/Campaign/Assignment)" required={false}>
              <Select value={formData.referenceId} onValueChange={(v) => setFormData({ ...formData, referenceId: v })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived || formData.level === "Organization" || formData.level === "Brand"}>
                <SelectItem value="">No Reference</SelectItem>
                {referenceOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </Select>
            </FormField>
            <FormField label="Description" required={false}>
              <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Budget description and notes..." rows={3} disabled={isArchived} />
            </FormField>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)} disabled={isArchived}>
                Cancel
              </Button>
              <Button type="submit" disabled={isArchived || !formData.name.trim()}>
                {editingBudget ? "Save Changes" : "Create Budget"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteBudgetId} onOpenChange={(open) => !open && setDeleteBudgetId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Budget</DialogTitle>
            <DialogDescription>Are you sure you want to delete this budget? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 p-4">
            <Button variant="outline" onClick={() => setDeleteBudgetId(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}