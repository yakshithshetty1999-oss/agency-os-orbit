import { Modal } from "@/components/brand/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
import { PageHeader, StatusBadge, EmptyState, Bar } from "@/components/app/ui-bits";
import { useDemo } from "@/lib/demo/store";
import { useBrandMarketing } from "@/components/brand/useBrandMarketing";
import { useBrand } from "@/components/brand/useBrand";
import { can } from "@/lib/brand/model";
import { inr, num, pct, fmtDate, fmtRoas } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  type Invoice,
  type InvoiceStatus,
} from "@/lib/demo/data";
import { seo } from "@/lib/seo";

export interface InvoicesPaymentsSearchParams {
  query?: string;
  status?: string;
  brandId?: string;
  clientId?: string;
  type?: "invoices" | "payments";
}

export function BrandFinanceInvoicesPayments() {
  const { isArchived } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/finance/invoices-payments" });
  const search = useSearch({ from: "/brand/finance/invoices-payments" });
  const { update, invoices, brands, clients } = useDemo();
  const b = useBrand();
  // No payment provider or payment ledger is connected; keep history honestly empty.
  const payments: { id: string; reference: string; description: string; clientId: string; date: string; amount: number; method: string; status: string }[] = [];

  const query = search.query || "";
  const status = search.status || "all";
  const filterBrandId = search.brandId || "all";
  const filterClientId = search.clientId || "all";
  const type = (search.type as "invoices" | "payments") || "invoices";

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const matchesQuery = query.trim().length === 0 ||
        inv.number.toLowerCase().includes(query.toLowerCase()) ||
        inv.description.toLowerCase().includes(query.toLowerCase());
      const matchesStatus = status === "all" || inv.status === status;
      const matchesBrand = filterBrandId === "all" || inv.clientId === filterBrandId;
      const matchesClient = filterClientId === "all" || inv.clientId === filterClientId;
      return matchesQuery && matchesStatus && matchesBrand && matchesClient;
    });
  }, [invoices, query, status, filterBrandId, filterClientId]);

  const filteredPayments = useMemo(() => {
    return payments.filter((pay) => {
      const matchesQuery = query.trim().length === 0 ||
        pay.reference.toLowerCase().includes(query.toLowerCase()) ||
        pay.description.toLowerCase().includes(query.toLowerCase());
      const matchesBrand = filterBrandId === "all" || pay.clientId === filterBrandId;
      const matchesClient = filterClientId === "all" || pay.clientId === filterClientId;
      return matchesQuery && matchesBrand && matchesClient;
    });
  }, [payments, query, filterBrandId, filterClientId]);

  const sortedInvoices = useMemo(() =>
    [...filteredInvoices].sort((a, b) => new Date(b.issued).getTime() - new Date(a.issued).getTime()),
    [filteredInvoices]
  );

  const sortedPayments = useMemo(() =>
    [...filteredPayments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [filteredPayments]
  );

  const paidAmount = invoices
    .filter((i) => i.status === "Paid")
    .reduce((sum, i) => sum + i.amount, 0);
  const outstandingAmount = invoices
    .filter((i) => i.status === "Sent" || i.status === "Overdue")
    .reduce((sum, i) => sum + i.amount, 0);
  const overdueAmount = invoices
    .filter((i) => i.status === "Overdue")
    .reduce((sum, i) => sum + i.amount, 0);
  const draftCount = invoices.filter((i) => i.status === "Draft").length;

  const updateSearch = (patch: Partial<InvoicesPaymentsSearchParams>) => {
    void navigate({
      to: `/brand/finance/invoices-payments`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => {
          if (!next[key as keyof InvoicesPaymentsSearchParams]) {
            delete next[key as keyof InvoicesPaymentsSearchParams];
          }
        });
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void navigate({
      to: `/brand/finance/invoices-payments`,
      search: {},
      replace: true,
    });
  };

  const hasActiveFilters = query.trim().length > 0 || status !== "all" || filterBrandId !== "all" || filterClientId !== "all";

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Invoice | null>(null);
  const [deleteRecordId, setDeleteRecordId] = useState<string | null>(null);
  const [isEditingInvoice, setIsEditingInvoice] = useState(true);

  const [formData, setFormData] = useState({
    number: "",
    clientId: "",
    amount: 0,
    issued: new Date().toISOString().split("T")[0]!,
    due: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
    status: "Draft" as InvoiceStatus,
    description: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingRecord) {
      update("invoices", (current: Invoice[]) =>
        current.map((i) =>
          i.id === editingRecord.id
            ? { ...i, ...formData, updatedAt: new Date().toISOString() }
            : i,
        ),
      );
      toast.success("Invoice updated");
    } else {
      const newInvoice: Invoice = {
        id: `inv${Date.now()}`,
        ...formData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      update("invoices", (current: Invoice[]) => [...current, newInvoice]);
      toast.success("Invoice created");
    }
    setEditDialogOpen(false);
    setEditingRecord(null);
    resetForm();
  };

  const handleDelete = () => {
    if (!deleteRecordId) return;

    update("invoices", (current: Invoice[]) =>
      current.filter((i) => i.id !== deleteRecordId),
    );
    toast.success("Invoice deleted");
    setDeleteRecordId(null);
  };

  const handleOpenEdit = (invoice: Invoice) => {
    setEditingRecord(invoice);
    setIsEditingInvoice(true);
    setFormData({
      number: invoice.number,
      clientId: invoice.clientId,
      amount: invoice.amount,
      issued: invoice.issued,
      due: invoice.due,
      status: invoice.status,
      description: invoice.description,
    });
    setEditDialogOpen(true);
  };

  const handleNewInvoice = () => {
    setEditingRecord(null);
    setIsEditingInvoice(true);
    resetForm();
    setEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      number: `INV-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(3, "0")}`,
      clientId: "",
      amount: 0,
      issued: new Date().toISOString().split("T")[0]!,
      due: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
      status: "Draft",
      description: "",
    });
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Invoices & Payments"
        description="Manage invoices and payments linked to brands and clients."
        actions={
          !isArchived && (
            <div className="flex gap-2">
              <Button size="sm" onClick={handleNewInvoice}>
                <Plus className="size-3.5 mr-1" />
                New Invoice
              </Button>
            </div>
          )
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Paid Invoices</p>
              <p className="text-2xl font-bold">{inr(paidAmount)}</p>
            </div>
            <div className="rounded-full bg-green-100 p-2 text-green-600 dark:bg-green-900/30 dark:text-green-400">
              <CheckCircle2 className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Outstanding</p>
              <p className="text-2xl font-bold">{inr(outstandingAmount)}</p>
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
              <p className="text-sm font-medium text-muted-foreground">Drafts</p>
              <p className="text-2xl font-bold">{String(draftCount)}</p>
            </div>
            <div className="rounded-full bg-gray-100 p-2 text-gray-600 dark:bg-gray-900/30 dark:text-gray-400">
              <FileText className="size-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 border-b pb-1">
          {["invoices", "payments"].map((v) => (
            <Button
              key={v}
              variant={type === v ? "default" : "outline"}
              size="sm"
              onClick={() => updateSearch({ type: v as "invoices" | "payments" })}
            >
              {v.charAt(0).toUpperCase() + v.slice(1)}
              <span className="ml-1 rounded bg-muted px-1.5 py-0.5 text-[10px]">
                {type === "invoices" ? filteredInvoices.length : filteredPayments.length}
              </span>
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={query}
            onChange={(e) => updateSearch({ query: e.target.value })}
            placeholder="Search invoices, clients..."
            className="w-72"
          />
          <Select value={status} onValueChange={(v) => updateSearch({ status: v })}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {["Draft", "Sent", "Paid", "Overdue", "Cancelled"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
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

      {type === "invoices" ? (
        <div className="rounded-xl border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedInvoices.map((inv) => {
                const client = clients.find((c) => c.id === inv.clientId);
                return (
                  <TableRow key={inv.id}>
                    <TableCell className="w-10">
                      <div className="rounded-full w-8 h-8 flex items-center justify-center bg-secondary">
                        <FileText className="size-4 text-primary" />
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="font-mono text-xs font-medium">{inv.number}</p>
                      <p className="text-xs text-muted-foreground">{inv.description}</p>
                    </TableCell>
                    <TableCell>{client?.name || "Unknown"}</TableCell>
                    <TableCell className="text-right font-medium">{inr(inv.amount)}</TableCell>
                    <TableCell><StatusBadge status={inv.status} /></TableCell>
                    <TableCell>{fmtDate(inv.issued)}</TableCell>
                    <TableCell className={inv.status === "Overdue" ? "text-destructive font-medium" : ""}>{fmtDate(inv.due)}</TableCell>
                    <TableCell className="w-24 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {!isArchived && (
                          <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(inv)} aria-label="Edit invoice">
                            <Edit className="size-3.5" />
                          </Button>
                        )}
                        {!isArchived && (
                          <Button variant="ghost" size="icon" onClick={() => setDeleteRecordId(inv.id)} aria-label="Delete invoice">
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
      ) : (
        <div className="rounded-xl border bg-card">
          <p className="p-8 text-center text-muted-foreground">Payments management coming soon. Currently showing invoice payments in the Invoices tab.</p>
        </div>
      )}

      {filteredInvoices.length === 0 && type === "invoices" && (
        <EmptyState
          title="No invoices found"
          description={hasActiveFilters ? "Try adjusting your filters." : "Create your first invoice to get started."}
          action={!isArchived && {
            label: "New Invoice",
            onClick: handleNewInvoice,
            icon: Plus,
          }}
        />
      )}

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingRecord ? "Edit Invoice" : "New Invoice"}</DialogTitle>
            <DialogDescription>{editingRecord ? "Update invoice details and status." : "Create a new invoice for a client."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Invoice Number" required>
                <Input value={formData.number} onChange={(e) => setFormData({ ...formData, number: e.target.value })} placeholder="INV-2026-001" disabled={isArchived} />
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
              <FormField label="Status" required>
                <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v as InvoiceStatus })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived}>
                  {["Draft", "Sent", "Paid", "Overdue", "Cancelled"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </Select>
              </FormField>
              <FormField label="Issue Date" required>
                <Input type="date" value={formData.issued} onChange={(e) => setFormData({ ...formData, issued: e.target.value })} required disabled={isArchived} />
              </FormField>
              <FormField label="Due Date" required>
                <Input type="date" value={formData.due} onChange={(e) => setFormData({ ...formData, due: e.target.value })} required disabled={isArchived} />
              </FormField>
            </div>
            <FormField label="Description" required={false}>
              <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Invoice description and line items..." rows={3} disabled={isArchived} />
            </FormField>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => { setEditDialogOpen(false); setEditingRecord(null); resetForm(); }} disabled={isArchived}>
                Cancel
              </Button>
              <Button type="submit" disabled={isArchived || !formData.clientId || !formData.amount}>
                {editingRecord ? "Save Changes" : "Create Invoice"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Modal open={!!deleteRecordId} onOpenChange={(open) => !open && setDeleteRecordId(null)} title="Delete Invoice?" description="This action cannot be undone.">
        <div className="flex justify-end gap-2 p-4">
          <Button variant="outline" onClick={() => setDeleteRecordId(null)}>Cancel</Button>
          <Button variant="destructive" onClick={handleDelete}>Delete Permanently</Button>
        </div>
      </Modal>
    </div>
  );
}