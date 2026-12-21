import { Modal } from "@/components/brand/ui";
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
  AlertTriangle,
  Clock,
  CheckCircle2,
  FileText,
  Send,
  RotateCcw,
  XCircle,
  AlertCircle,
  Loader,
  Eye,
  ClipboardList,
  ClipboardCheck,
  Archive,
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, StatusBadge, EmptyState, Bar, Kpi } from "@/components/app/ui-bits";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDemo } from "@/lib/demo/store";
import { useBrandMarketing } from "@/components/brand/useBrandMarketing";
import { useBrand } from "@/components/brand/useBrand";
import { can } from "@/lib/brand/model";
import { inr, num, pct, fmtDate, fmtRoas } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  type Expense,
  type ExpenseCategory,
  type ExpensePaymentStatus,
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_STATUSES,
  getExpenseStatusBadge,
  getExpenseStatusColor,
} from "@/lib/demo/financeData";
import { seo } from "@/lib/seo";

export interface ExpensesSearchParams {
  query?: string;
  status?: string;
  category?: string;
  brandId?: string;
  agencyId?: string;
  dueFrom?: string;
  dueTo?: string;
}

export function BrandFinanceExpenses() {
  const { isArchived } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/finance/expenses" });
  const search = useSearch({ from: "/brand/finance/expenses" });
  const { update, expenses, agencies, brands, campaigns, agencyAssignments } = useDemo();
  const b = useBrand();

  const query = search.query || "";
  const status = search.status || "all";
  const category = search.category || "all";
  const filterBrandId = search.brandId || "all";
  const filterAgencyId = search.agencyId || "all";

  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const matchesQuery = query.trim().length === 0 ||
        expense.title ?? expense.description.toLowerCase().includes(query.toLowerCase()) ||
        expense.description.toLowerCase().includes(query.toLowerCase()) ||
        expense.vendor.toLowerCase().includes(query.toLowerCase()) ||
        expense.referenceNumber.toLowerCase().includes(query.toLowerCase());
      const matchesStatus = status === "all" || expense.paymentStatus === status;
      const matchesCategory = category === "all" || expense.category === category;
      const matchesBrand = filterBrandId === "all" || expense.brandId === filterBrandId;
      const matchesAgency = filterAgencyId === "all" || expense.agencyId === filterAgencyId;
      return matchesQuery && matchesStatus && matchesCategory && matchesBrand && matchesAgency;
    });
  }, [expenses, query, status, category, filterBrandId, filterAgencyId]);

  const sortedExpenses = useMemo(() =>
    [...filteredExpenses].sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime()),
    [filteredExpenses]
  );

  const totalAmount = expenses
    .filter((e) => e.paymentStatus === "Paid")
    .reduce((sum, e) => sum + e.amount, 0);
  const pendingAmount = expenses
    .filter((e) => ["Pending", "Approved"].includes(e.paymentStatus))
    .reduce((sum, e) => sum + e.amount, 0);
  const overdueAmount = expenses
    .filter((e) => e.paymentStatus === "Overdue")
    .reduce((sum, e) => sum + e.amount, 0);
  const pendingCount = expenses.filter((e) => e.paymentStatus === "Pending").length;
  const overdueCount = expenses.filter((e) => e.paymentStatus === "Overdue").length;

  const { isArchived: brandIsArchived } = useBrandMarketing();
  const isArchivedFinal = brandIsArchived;

  const updateSearch = (patch: Partial<ExpensesSearchParams>) => {
    void navigate({
      to: `/brand/finance/expenses`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => {
          if (!next[key as keyof ExpensesSearchParams]) {
            delete next[key as keyof ExpensesSearchParams];
          }
        });
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void navigate({
      to: `/brand/finance/expenses`,
      search: {},
      replace: true,
    });
  };

  const hasActiveFilters = query.trim().length > 0 || status !== "all" || category !== "all" || filterBrandId !== "all" || filterAgencyId !== "all";

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deleteExpenseId, setDeleteExpenseId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "Marketing & Advertising" as ExpenseCategory,
    vendor: "",
    agencyId: "",
    assignmentId: "",
    serviceId: "",
    campaignId: "",
    brandId: "",
    clientId: "",
    amount: 0,
    currency: "INR",
    expenseDate: new Date().toISOString().split("T")[0]!,
    dueDate: "",
    paymentStatus: "Pending" as ExpensePaymentStatus,
    paymentDate: "",
    paymentMethod: "",
    referenceNumber: "",
    receiptRef: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingExpense) {
      update("expenses", (current: Expense[]) =>
        current.map((e) =>
          e.id === editingExpense.id
            ? { ...e, ...formData, updatedAt: new Date().toISOString() }
            : e,
        ),
      );
      toast.success("Expense updated");
    } else {
      const newExpense: Expense = {
        id: `exp${Date.now()}`,
        organizationId: "d3e00000-0000-4000-8000-000000000001",
        ...formData,
        createdBy: "demo-user-1",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archivedAt: null,
        archivedBy: null,
      };
      update("expenses", (current: Expense[]) => [...current, newExpense]);
      toast.success("Expense created");
    }
    setEditDialogOpen(false);
    setEditingExpense(null);
    resetForm();
  };

  const handleDelete = () => {
    if (!deleteExpenseId) return;

    update("expenses", (current: Expense[]) =>
      current.filter((e) => e.id !== deleteExpenseId),
    );
    toast.success("Expense deleted");
    setDeleteExpenseId(null);
  };

  const handleOpenEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setFormData({
      title: expense.title ?? expense.description,
      description: expense.description,
      category: expense.category,
      vendor: expense.vendor,
      agencyId: expense.agencyId || "",
      assignmentId: expense.assignmentId || "",
      serviceId: expense.serviceId || "",
      campaignId: expense.campaignId || "",
      brandId: expense.brandId,
      clientId: expense.clientId || "",
      amount: expense.amount,
      currency: expense.currency,
      expenseDate: expense.expenseDate,
      dueDate: expense.dueDate || "",
      paymentStatus: expense.paymentStatus,
      paymentDate: expense.paymentDate || "",
      paymentMethod: expense.paymentMethod || "",
      referenceNumber: expense.referenceNumber,
      receiptRef: expense.receiptRef || "",
    });
    setEditDialogOpen(true);
  };

  const handleNewExpense = () => {
    setEditingExpense(null);
    resetForm();
    setEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      category: "Marketing & Advertising",
      vendor: "",
      agencyId: "",
      assignmentId: "",
      serviceId: "",
      campaignId: "",
      brandId: "",
      clientId: "",
      amount: 0,
      currency: "INR",
      expenseDate: new Date().toISOString().split("T")[0]!,
      dueDate: "",
      paymentStatus: "Pending",
      paymentDate: "",
      paymentMethod: "",
      referenceNumber: "",
      receiptRef: "",
    });
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Expenses"
        description="Track and manage brand expenses with categories, vendors, and agency links."
        actions={
          !isArchivedFinal && (
            <Button size="sm" onClick={handleNewExpense}>
              <Plus className="size-3.5 mr-1" />
              New Expense
            </Button>
          )
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Paid</p>
              <p className="text-2xl font-bold">{inr(totalAmount)}</p>
            </div>
            <div className="rounded-full bg-green-100 p-2 text-green-600 dark:bg-green-900/30 dark:text-green-400">
              <DollarSign className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Pending</p>
              <p className="text-2xl font-bold">{inr(pendingAmount)}</p>
            </div>
            <div className="rounded-full bg-yellow-100 p-2 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400">
              <Clock className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Overdue</p>
              <p className="text-2xl font-bold">{inr(overdueAmount)}</p>
            </div>
            <div className="rounded-full bg-red-100 p-2 text-red-600 dark:bg-red-900/30 dark:text-red-400">
              <AlertTriangle className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Pending Count</p>
              <p className="text-2xl font-bold">{String(pendingCount)}</p>
            </div>
            <div className="rounded-full bg-yellow-100 p-2 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400">
              <AlertTriangle className="size-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="ds-section-title font-semibold">Expenses ({sortedExpenses.length})</h2>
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
            placeholder="Search expenses..."
            className="w-64"
          />
          <Select value={status} onValueChange={(v) => updateSearch({ status: v })}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {EXPENSE_PAYMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={category} onValueChange={(v) => updateSearch({ category: v })}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {EXPENSE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterBrandId} onValueChange={(v) => updateSearch({ brandId: v })}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Brand" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Brands</SelectItem>
              {brands.filter((b) => b.status === "Active").map((b) => <SelectItem key={b.workspace.id} value={b.workspace.id}>{b.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterAgencyId} onValueChange={(v) => updateSearch({ agencyId: v })}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Agency" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Agencies</SelectItem>
              {agencies.filter((a) => a.status === "Active").map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {sortedExpenses.length === 0 ? (
        <EmptyState
          title="No expenses found"
          description={hasActiveFilters ? "Try adjusting your filters." : "Create your first expense to get started."}
          action={!isArchivedFinal && {
            label: "New Expense",
            onClick: handleNewExpense,
            icon: Plus,
          }}
        />
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>Expense</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="hidden lg:table-cell">Vendor</TableHead>
                <TableHead className="hidden lg:table-cell">Agency</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right hidden sm:table-cell">Amount</TableHead>
                <TableHead className="hidden lg:table-cell">Due</TableHead>
                <TableHead className="w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedExpenses.map((expense) => {
                const agency = agencies.find((a) => a.id === expense.agencyId);
                const brand = brands.find((b) => b.workspace.id === expense.brandId);
                const isOverdue = expense.paymentStatus === "Overdue";

                return (
                  <TableRow key={expense.id} className={isOverdue && expense.paymentStatus !== "Paid" ? "bg-destructive/5" : ""}>
                    <TableCell className="w-10">
                      <div className={cn("rounded-full w-8 h-8 flex items-center justify-center", getExpenseStatusColor(expense.paymentStatus).replace("bg-", "bg-").replace("text-", ""))}>
                        <DollarSign className="size-4" />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{expense.title ?? expense.description}</p>
                        <p className="text-sm text-muted-foreground line-clamp-1">{expense.description}</p>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline">{expense.category}</Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <p className="text-sm truncate max-w-[200px]">{expense.vendor}</p>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {agencies.find((a) => a.id === expense.agencyId)?.name || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge className={getExpenseStatusBadge(expense.paymentStatus)}>
                        {expense.paymentStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right hidden sm:table-cell">{inr(expense.amount)}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <span className={expense.dueDate && new Date(expense.dueDate) < new Date() && expense.paymentStatus !== "Paid" ? "text-destructive" : ""}>
                        {expense.dueDate ? fmtDate(expense.dueDate) : "—"}
                      </span>
                    </TableCell>
                    <TableCell className="w-24 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {!isArchivedFinal && (
                          <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(expense)} aria-label="Edit expense">
                            <Edit className="size-3.5" />
                          </Button>
                        )}
                        {!isArchivedFinal && (
                          <Button variant="ghost" size="icon" onClick={() => setDeleteExpenseId(expense.id)} aria-label="Delete expense">
                            <Trash2 className="size-3.5 text-red-500" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingExpense ? "Edit Expense" : "New Expense"}</DialogTitle>
            <DialogDescription>
              {editingExpense ? "Update expense details and payment status." : "Record a new expense linked to brand, agency, and campaign."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Title" required>
                <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="Enter expense title" disabled={isArchivedFinal} />
              </FormField>
              <FormField label="Category" required>
                <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v as ExpenseCategory })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchivedFinal}>
                  {EXPENSE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </Select>
              </FormField>
              <FormField label="Vendor" required>
                <Input value={formData.vendor} onChange={(e) => setFormData({ ...formData, vendor: e.target.value })} placeholder="Vendor name" disabled={isArchivedFinal} />
              </FormField>
              <FormField label="Brand" required>
                <Select value={formData.brandId} onValueChange={(v) => setFormData({ ...formData, brandId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select brand" /></SelectTrigger>
                  <SelectContent>{brands.filter((b) => b.status === "Active").map((b) => <SelectItem key={b.workspace.id} value={b.workspace.id}>{b.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Agency (optional)">
                <Select value={formData.agencyId} onValueChange={(v) => setFormData({ ...formData, agencyId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select agency" /></SelectTrigger>
                  <SelectContent>{agencies.filter((a) => a.status === "Active").map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Assignment (optional)">
                <Select value={formData.assignmentId} onValueChange={(v) => setFormData({ ...formData, assignmentId: v })}>
                  <SelectTrigger><SelectValue placeholder="Link to assignment" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No Assignment</SelectItem>
                    {agencyAssignments.filter((a) => a.status === "Active").map((a) => {
                      const agency = agencies.find((ag) => ag.id === a.agencyId);
                      const brand = brands.find((b) => b.workspace.id === a.brandId);
                      return <SelectItem key={a.id} value={a.id}>{agency?.name} → {brand?.name} ({a.assignmentName})</SelectItem>;
                    })}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Campaign (optional)">
                <Select value={formData.campaignId} onValueChange={(v) => setFormData({ ...formData, campaignId: v })}>
                  <SelectTrigger><SelectValue placeholder="Link to campaign" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No Campaign</SelectItem>
                    {campaigns.filter((c) => c.brandId === (formData.brandId || b?.id)).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Amount (₹)" required>
                <Input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })} placeholder="0" disabled={isArchivedFinal} />
              </FormField>
              <FormField label="Currency">
                <Input value={formData.currency} onChange={(e) => setFormData({ ...formData, currency: e.target.value })} placeholder="INR" disabled={isArchivedFinal} />
              </FormField>
              <FormField label="Expense Date" required>
                <Input type="date" value={formData.expenseDate} onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })} required disabled={isArchivedFinal} />
              </FormField>
              <FormField label="Due Date">
                <Input type="date" value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} placeholder="Optional" disabled={isArchivedFinal} />
              </FormField>
              <FormField label="Payment Status" required>
                <Select value={formData.paymentStatus} onValueChange={(v) => setFormData({ ...formData, paymentStatus: v as ExpensePaymentStatus })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchivedFinal}>
                  {EXPENSE_PAYMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </Select>
              </FormField>
              <FormField label="Payment Date">
                <Input type="date" value={formData.paymentDate} onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })} placeholder="Optional" disabled={isArchivedFinal} />
              </FormField>
              <FormField label="Payment Method">
                <Input value={formData.paymentMethod} onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })} placeholder="e.g., Bank Transfer, Credit Card" disabled={isArchivedFinal} />
              </FormField>
              <FormField label="Reference Number">
                <Input value={formData.referenceNumber} onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })} placeholder="Invoice/ref number" disabled={isArchivedFinal} />
              </FormField>
              <FormField label="Receipt Reference">
                <Input value={formData.receiptRef} onChange={(e) => setFormData({ ...formData, receiptRef: e.target.value })} placeholder="Document reference" disabled={isArchivedFinal} />
              </FormField>
            </div>
            <FormField label="Description">
              <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Expense description and notes..." rows={3} disabled={isArchivedFinal} />
            </FormField>
            <FormField label="Receipt Reference">
              <Input value={formData.receiptRef} onChange={(e) => setFormData({ ...formData, receiptRef: e.target.value })} placeholder="Document reference" disabled={isArchivedFinal} />
            </FormField>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => { setEditDialogOpen(false); setEditingExpense(null); resetForm(); }} disabled={isArchivedFinal}>
                Cancel
              </Button>
              <Button type="submit" disabled={isArchivedFinal || !formData.title.trim()}>
                {editingExpense ? "Save Changes" : "Create Expense"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Modal open={!!deleteExpenseId} onOpenChange={(open) => !open && setDeleteExpenseId(null)} title="Delete Expense?" description="This action cannot be undone.">
        <div className="flex justify-end gap-2 p-4">
          <Button variant="outline" onClick={() => setDeleteExpenseId(null)}>Cancel</Button>
          <Button variant="destructive" onClick={handleDelete}>Delete Permanently</Button>
        </div>
      </Modal>
    </div>
  );
}