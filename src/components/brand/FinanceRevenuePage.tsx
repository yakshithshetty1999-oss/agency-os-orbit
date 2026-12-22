import { Modal } from "@/components/brand/ui";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CalendarDays,
  CheckCircle2,
  DollarSign,
  Edit,
  ExternalLink,
  FileText,
  Filter,
  Globe,
  Loader,
  Mail,
  MapPin,
  MoreHorizontal,
  Paperclip,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Send,
  Shield,
  Star,
  Target,
  Trash2,
  TrendingUp,
  User,
  Users,
  X,
  XCircle,
  AlertTriangle,
  ClipboardList,
  ClipboardCheck,
  Clock,
  Archive,
  AlertCircle,
  Eye,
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
  type Revenue,
  type RevenueCategory,
  type RevenuePaymentStatus,
  REVENUE_CATEGORIES,
  REVENUE_PAYMENT_STATUSES,
  getRevenueStatusBadge,
  getRevenueStatusColor,
} from "@/lib/demo/financeData";
import { seo } from "@/lib/seo";

export interface RevenueSearchParams {
  query?: string;
  status?: string;
  category?: string;
  brandId?: string;
  clientId?: string;
}

export function BrandFinanceRevenue() {
  const { brandId, isArchived } = useBrandMarketing();
  const contextBrandId = brandId;
  const navigate = useNavigate({ from: "/brand/finance/revenue" });
  const search = useSearch({ from: "/brand/finance/revenue" });
  const { update, revenue: allRevenue, brands, clients, invoices } = useDemo();
  const b = useBrand();

  const query = search.query || "";
  const status = search.status || "all";
  const category = search.category || "all";
  const filterBrandId = search.brandId || "all";
  const filterClientId = search.clientId || "all";

  const filteredRevenue = useMemo(() => {
    return allRevenue.filter((rev) => {
      const matchesQuery = query.trim().length === 0 ||
        (rev.title ?? rev.description).toLowerCase().includes(query.toLowerCase()) ||
        rev.description.toLowerCase().includes(query.toLowerCase()) ||
        rev.source.toLowerCase().includes(query.toLowerCase()) ||
        rev.referenceNumber.toLowerCase().includes(query.toLowerCase());
      const matchesStatus = status === "all" || rev.paymentStatus === status;
      const matchesCategory = category === "all" || rev.category === category;
      const matchesBrand = filterBrandId === "all" || rev.brandId === filterBrandId;
      const matchesClient = filterClientId === "all" || rev.clientId === filterClientId;
      return matchesQuery && matchesStatus && matchesCategory && matchesBrand && matchesClient;
    });
  }, [allRevenue, query, status, category, filterBrandId, filterClientId]);

  const sortedRevenue = useMemo(() =>
    [...filteredRevenue].sort((a, b) => new Date(b.revenueDate).getTime() - new Date(a.revenueDate).getTime()),
    [filteredRevenue]
  );

  const receivedAmount = allRevenue
    .filter((r) => r.paymentStatus === "Received")
    .reduce((sum, r) => sum + r.amount, 0);
  const invoicedAmount = allRevenue
    .filter((r) => ["Invoiced", "Partial"].includes(r.paymentStatus))
    .reduce((sum, r) => sum + r.amount, 0);
  const recognizedAmount = allRevenue
    .filter((r) => r.paymentStatus === "Recognized")
    .reduce((sum, r) => sum + r.amount, 0);
  const partialAmount = allRevenue
    .filter((r) => r.paymentStatus === "Partial")
    .reduce((sum, r) => sum + r.amount, 0);

  const updateSearch = (patch: Partial<RevenueSearchParams>) => {
    void navigate({
      to: `/brand/finance/revenue`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => {
          if (!next[key as keyof RevenueSearchParams]) {
            delete next[key as keyof RevenueSearchParams];
          }
        });
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void navigate({
      to: `/brand/finance/revenue`,
      search: {},
      replace: true,
    });
  };

  const hasActiveFilters = query.trim().length > 0 || status !== "all" || category !== "all" || filterBrandId !== "all" || filterClientId !== "all";

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingRevenue, setEditingRevenue] = useState<Revenue | null>(null);
  const [deleteRevenueId, setDeleteRevenueId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "Retainer" as RevenueCategory,
    source: "",
    invoiceId: "",
    brandId: "",
    clientId: "",
    amount: 0,
    currency: "INR",
    revenueDate: new Date().toISOString().split("T")[0]!,
    paymentStatus: "Recognized" as RevenuePaymentStatus,
    paymentReceivedDate: "",
    referenceNumber: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingRevenue) {
      update("revenue", (current: Revenue[]) =>
        current.map((r) =>
          r.id === editingRevenue.id
            ? { ...r, ...formData, updatedAt: new Date().toISOString() }
            : r,
        ),
      );
      toast.success("Revenue record updated");
    } else {
      const newRevenue: Revenue = {
        id: `rev${Date.now()}`,
        organizationId: "d3e00000-0000-4000-8000-000000000001",
        ...formData,
        createdBy: "demo-user-1",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archivedAt: null,
        archivedBy: null,
      };
      update("revenue", (current: Revenue[]) => [...current, newRevenue]);
      toast.success("Revenue record created");
    }
    setEditDialogOpen(false);
    setEditingRevenue(null);
    resetForm();
  };

  const handleDelete = () => {
    if (!deleteRevenueId) return;

    update("revenue", (current: Revenue[]) =>
      current.filter((r) => r.id !== deleteRevenueId),
    );
    toast.success("Revenue record deleted");
    setDeleteRevenueId(null);
  };

  const handleOpenEdit = (revenue: Revenue) => {
    setEditingRevenue(revenue);
    setFormData({
      title: revenue.title ?? revenue.description,
      description: revenue.description,
      category: revenue.category,
      source: revenue.source,
      invoiceId: revenue.invoiceId || "",
      brandId: revenue.brandId,
      clientId: revenue.clientId,
      amount: revenue.amount,
      currency: revenue.currency,
      revenueDate: revenue.revenueDate,
      paymentStatus: revenue.paymentStatus,
      paymentReceivedDate: revenue.paymentReceivedDate || "",
      referenceNumber: revenue.referenceNumber,
    });
    setEditDialogOpen(true);
  };

  const handleNewRevenue = () => {
    setEditingRevenue(null);
    resetForm();
    setEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      category: "Retainer",
      source: "",
      invoiceId: "",
      brandId: contextBrandId || "",
      clientId: "",
      amount: 0,
      currency: "INR",
      revenueDate: new Date().toISOString().split("T")[0]!,
      paymentStatus: "Recognized",
      paymentReceivedDate: "",
      referenceNumber: "",
    });
  };

  const handleOpenReview = (revenue: Revenue, action: "approve" | "request_changes" | "reject") => {
    // Not applicable for revenue
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Revenue"
        description="Track and manage brand revenue with categories, sources, and invoice links."
        actions={
          !isArchived && (
            <Button size="sm" onClick={handleNewRevenue}>
              <Plus className="size-3.5 mr-1" />
              New Revenue
            </Button>
          )
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Received</p>
              <p className="text-2xl font-bold">{inr(receivedAmount)}</p>
            </div>
            <div className="rounded-full bg-green-100 p-2 text-green-600 dark:bg-green-900/30 dark:text-green-400">
              <CheckCircle2 className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Invoiced</p>
              <p className="text-2xl font-bold">{inr(invoicedAmount)}</p>
            </div>
            <div className="rounded-full bg-yellow-100 p-2 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400">
              <FileText className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Recognized</p>
              <p className="text-2xl font-bold">{inr(recognizedAmount)}</p>
            </div>
            <div className="rounded-full bg-blue-100 p-2 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              <FileText className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Partial</p>
              <p className="text-2xl font-bold">{inr(partialAmount)}</p>
            </div>
            <div className="rounded-full bg-orange-100 p-2 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400">
              <DollarSign className="size-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="ds-section-title font-semibold">Revenue ({sortedRevenue.length})</h2>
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
            placeholder="Search revenue..."
            className="w-64"
          />
          <Select value={status} onValueChange={(v) => updateSearch({ status: v })}>
            <SelectTrigger className="w-36"><SelectValue placeholder="All statuses" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {REVENUE_PAYMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={category} onValueChange={(v) => updateSearch({ category: v })}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {REVENUE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterBrandId} onValueChange={(v) => updateSearch({ brandId: v })}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Brand" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Brands</SelectItem>
              {brands.filter((b) => b.status === "Active").map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterClientId} onValueChange={(v) => updateSearch({ clientId: v })}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Client" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Clients</SelectItem>
              {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {sortedRevenue.length === 0 ? (
        <EmptyState
          title="No revenue records found"
          description={hasActiveFilters ? "Try adjusting your filters." : "Create your first revenue record to get started."}
          action={!isArchived && {
            label: "New Revenue",
            onClick: handleNewRevenue,
            icon: Plus,
          }}
        />
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="hidden lg:table-cell">Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right hidden sm:table-cell">Amount</TableHead>
                <TableHead className="hidden lg:table-cell">Date</TableHead>
                <TableHead className="w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedRevenue.map((rev) => {
                const brand = brands.find((b) => b.id === rev.brandId);
                const client = clients.find((c) => c.id === rev.clientId);
                const invoice = invoices.find((i) => i.id === rev.invoiceId);

                return (
                  <TableRow key={rev.id}>
                    <TableCell className="w-10">
                      <div className={cn("rounded-full w-8 h-8 flex items-center justify-center", getRevenueStatusColor(rev.paymentStatus).replace("bg-", "bg-").replace("text-", ""))}>
                        <DollarSign className="size-4" />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{rev.title}</p>
                        <p className="text-sm text-muted-foreground line-clamp-1">{rev.source}</p>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline">{rev.category}</Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <p className="text-sm truncate max-w-[200px]">{rev.source}</p>
                    </TableCell>
                    <TableCell>
                      <Badge className={getRevenueStatusBadge(rev.paymentStatus)}>
                        {rev.paymentStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right hidden sm:table-cell">{inr(rev.amount)}</TableCell>
                    <TableCell className="hidden lg:table-cell">{fmtDate(rev.revenueDate)}</TableCell>
                    <TableCell className="w-24 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {!isArchived && (
                          <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(rev)} aria-label="Edit revenue">
                            <Edit className="size-3.5" />
                          </Button>
                        )}
                        {!isArchived && (
                          <Button variant="ghost" size="icon" onClick={() => setDeleteRevenueId(rev.id)} aria-label="Delete revenue">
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
            <DialogTitle>{editingRevenue ? "Edit Revenue" : "New Revenue Record"}</DialogTitle>
            <DialogDescription>
              {editingRevenue ? "Update revenue record details and payment status." : "Record new revenue linked to brand, client, and invoice."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Title" required>
                <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="Enter revenue title" disabled={isArchived} />
              </FormField>
              <FormField label="Category" required>
                <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v as RevenueCategory })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived}>
                  {REVENUE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </Select>
              </FormField>
              <FormField label="Brand" required>
                <Select value={formData.brandId} onValueChange={(v) => setFormData({ ...formData, brandId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select brand" /></SelectTrigger>
                  <SelectContent>{brands.filter((b) => b.status === "Active").map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Client" required>
                <Select value={formData.clientId} onValueChange={(v) => setFormData({ ...formData, clientId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                  <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Amount (₹)" required>
                <Input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })} placeholder="0" disabled={isArchived} />
              </FormField>
              <FormField label="Currency">
                <Input value={formData.currency} onChange={(e) => setFormData({ ...formData, currency: e.target.value })} placeholder="INR" disabled={isArchived} />
              </FormField>
              <FormField label="Revenue Date" required>
                <Input type="date" value={formData.revenueDate} onChange={(e) => setFormData({ ...formData, revenueDate: e.target.value })} required disabled={isArchived} />
              </FormField>
              <FormField label="Payment Status" required>
                <Select value={formData.paymentStatus} onValueChange={(v) => setFormData({ ...formData, paymentStatus: v as RevenuePaymentStatus })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived}>
                  {REVENUE_PAYMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </Select>
              </FormField>
              <FormField label="Invoice (optional)">
                <Select value={formData.invoiceId} onValueChange={(v) => setFormData({ ...formData, invoiceId: v })}>
                  <SelectTrigger><SelectValue placeholder="Link to invoice" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No Invoice</SelectItem>
                    {invoices.map((i) => <SelectItem key={i.id} value={i.id}>{i.number} · {inr(i.amount)} · {i.status}</SelectItem>)}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Payment Received Date">
                <Input type="date" value={formData.paymentReceivedDate} onChange={(e) => setFormData({ ...formData, paymentReceivedDate: e.target.value })} placeholder="Optional" disabled={isArchived} />
              </FormField>
            </div>
            <FormField label="Source" required>
              <Input value={formData.source} onChange={(e) => setFormData({ ...formData, source: e.target.value })} placeholder="e.g., Monthly Retainer - Northwind Growth Co." disabled={isArchived} />
            </FormField>
            <FormField label="Reference Number">
              <Input value={formData.referenceNumber} onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })} placeholder="e.g., REV-2026-001" disabled={isArchived} />
            </FormField>
            <FormField label="Description">
              <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Revenue details and notes..." rows={3} disabled={isArchived} />
            </FormField>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => { setEditDialogOpen(false); setEditingRevenue(null); resetForm(); }} disabled={isArchived}>
                Cancel
              </Button>
              <Button type="submit" disabled={isArchived || !formData.title.trim()}>
                {editingRevenue ? "Save Changes" : "Create Revenue Record"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Modal open={!!deleteRevenueId} onOpenChange={(open) => !open && setDeleteRevenueId(null)} title="Delete Revenue Record?" description="This action cannot be undone.">
        <div className="flex justify-end gap-2 p-4">
          <Button variant="outline" onClick={() => setDeleteRevenueId(null)}>Cancel</Button>
          <Button variant="destructive" onClick={handleDelete}>Delete Permanently</Button>
        </div>
      </Modal>
    </div>
  );
}