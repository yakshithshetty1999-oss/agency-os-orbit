import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSessionState } from "@/hooks/useSessionState";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Search, MoreHorizontal } from "lucide-react";
import { PageHeader, Kpi, StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { Field, Pick } from "@/components/app/forms";
import { SortHead } from "@/components/app/SortHead";
import { useSort } from "@/components/app/sort";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDemo, uid } from "@/lib/demo/store";
import { TODAY, type Invoice, type InvoiceStatus } from "@/lib/demo/data";
import { inr, fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";
import { matchesInvoiceStatus } from "@/lib/demo/dashboardFilters";

export const Route = createFileRoute("/invoices")({
  validateSearch: z.object({ status: z.string().optional(), q: z.string().optional() }),
  head: () => seo("Invoices & Payments", "Create, send and track client invoices in INR with payment statuses."),
  component: Invoices,
});

function Invoices() {
  const s = useDemo();
  const nav = useNavigate();
  const search = Route.useSearch();
  const q = search.q ?? "", st = search.status ?? "all";
  const setQ = (q: string) => void nav({ to: "/invoices", search: (prev) => ({ ...prev, q }), replace: true });
  const setSt = (status: string) => void nav({ to: "/invoices", search: (prev) => ({ ...prev, status }), replace: true });
  const [edit, setEdit] = useSessionState<Invoice | null>("invoice-edit", null);
  const [open, setOpen] = useSessionState("invoice-open", false);
  const blank = (): Invoice => ({ id: "", number: `INV-2026-0${156 + s.invoices.length}`, clientId: s.clients[0]?.id ?? "", amount: 0, issued: TODAY, due: "2026-12-06", status: "Draft", description: "" });
  const [f, setF] = useSessionState<Invoice>("invoice-form", blank);
  const [err, setErr] = useState<Record<string, string>>({});
  const cn = (id: string) => s.clients.find((c) => c.id === id)?.name ?? "";
  const rows = s.invoices.filter((i) => matchesInvoiceStatus(i.status, st) && (i.number + cn(i.clientId)).toLowerCase().includes(q.toLowerCase()));
  const sort = useSort(rows, "issued");
  const setStatus = (id: string, status: InvoiceStatus) => { s.update("invoices", (l) => l.map((i) => (i.id === id ? { ...i, status } : i))); toast.success(status === "Paid" ? "Demo payment recorded — marked as paid" : `Invoice marked ${status}`); };
  const openForm = (inv?: Invoice) => { setEdit(inv ?? null); setF(inv ?? blank()); setErr({}); setOpen(true); };
  const save = () => {
    const e: Record<string, string> = {};
    if (!(f.amount > 0)) e["amount"] = "Amount must be greater than ₹0";
    if (!f.description.trim()) e["description"] = "Add a line-item description";
    if (f.due < f.issued) e["due"] = "Due date must be after issue date";
    setErr(e); if (Object.keys(e).length) return;
    if (edit) s.update("invoices", (l) => l.map((i) => (i.id === edit.id ? f : i))); else s.update("invoices", (l) => [{ ...f, id: uid("i") }, ...l]);
    toast.success(edit ? "Invoice updated" : `Invoice ${f.number} created`); setOpen(false);
  };
  const sum = (x: InvoiceStatus[]) => s.invoices.filter((i) => x.includes(i.status)).reduce((a, i) => a + i.amount, 0);
  return (
    <>
      <PageHeader title="Invoices & Payments" description="Demo invoice statuses only. Paid totals include invoices currently marked Paid; payments are simulated, with no paid date or payment gateway connected. This is not verified cash collection for any month." actions={<Button size="sm" onClick={() => openForm()}><Plus className="size-3.5" />Create invoice</Button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Paid Invoices (Demo)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(sum(["Paid"]))} hint="Current Paid status · no paid date recorded" /><Kpi label="Awaiting payment" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(sum(["Sent"]))} /><Kpi label="Overdue" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(sum(["Overdue"]))} /><Kpi label="Drafts" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(sum(["Draft"]))} />
      </div>
      <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center">
        <Tabs value={st} onValueChange={setSt}><TabsList>{["all", "Outstanding", "Draft", "Sent", "Paid", "Overdue", "Cancelled"].map((x) => <TabsTrigger key={x} value={x} className="text-xs">{x === "all" ? "All" : x}</TabsTrigger>)}</TabsList></Tabs>
        <div className="relative md:ml-auto md:w-64"><Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" /><Input className="pl-8" placeholder="Search invoice or client" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {rows.length ? <div className="overflow-x-auto rounded-lg border bg-card"><Table><TableHeader><TableRow>
        <SortHead k="number" label="Invoice #" s={sort} /><SortHead k="clientId" label="Client" s={sort} /><SortHead k="amount" label="Amount" s={sort} /><SortHead k="issued" label="Issued" s={sort} /><SortHead k="due" label="Due" s={sort} /><SortHead k="status" label="Status" s={sort} /><TableHead />
      </TableRow></TableHeader><TableBody>{sort.sorted.map((i) => (
        <TableRow key={i.id}><TableCell className="font-mono text-xs">{i.number}</TableCell><TableCell><p className="font-medium">{cn(i.clientId)}</p><p className="text-xs text-muted-foreground">{i.description}</p></TableCell><TableCell className="font-medium tabular-nums">{inr(i.amount)}</TableCell><TableCell className="whitespace-nowrap">{fmtDate(i.issued)}</TableCell><TableCell className="whitespace-nowrap">{fmtDate(i.due)}</TableCell><TableCell><StatusBadge status={i.status} /></TableCell>
          <TableCell><div className="flex items-center gap-1">{(i.status === "Sent" || i.status === "Overdue") && <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setStatus(i.id, "Paid")}>Mark paid</Button>}
            <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="size-7" aria-label="Invoice actions"><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end"><DropdownMenuItem onClick={() => openForm(i)}>Edit details</DropdownMenuItem>{i.status === "Draft" && <DropdownMenuItem onClick={() => setStatus(i.id, "Sent")}>Send to client</DropdownMenuItem>}<DropdownMenuItem onClick={() => toast("Payment reminder logged (demo — no email sent)")}>Send reminder</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem className="text-destructive" onClick={() => setStatus(i.id, "Cancelled")}>Cancel invoice</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></TableCell>
        </TableRow>
      ))}</TableBody></Table></div> : <EmptyState title="No invoices match" hint="Try another status or create a new invoice." />}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent><DialogHeader><DialogTitle>{edit ? `Edit ${edit.number}` : "Create invoice"}</DialogTitle><DialogDescription>Amounts in INR, inclusive of GST.</DialogDescription></DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Invoice number" htmlFor="in"><Input id="in" value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} /></Field>
            <Field label="Client"><Pick value={f.clientId} onChange={(v) => setF({ ...f, clientId: v })} options={s.clients.map((c) => ({ value: c.id, label: c.name }))} /></Field>
            <div className="sm:col-span-2"><Field label="Description" htmlFor="ids" error={err["description"]}><Input id="ids" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="December retainer (incl. 18% GST)" /></Field></div>
            <Field label="Amount (₹)" htmlFor="ia" error={err["amount"]}><Input id="ia" type="number" value={f.amount || ""} onChange={(e) => setF({ ...f, amount: +e.target.value })} /></Field>
            <Field label="Status"><Pick value={f.status} onChange={(v) => setF({ ...f, status: v as InvoiceStatus })} options={["Draft", "Sent", "Paid", "Overdue", "Cancelled"]} /></Field>
            <Field label="Issue date" htmlFor="ii"><Input id="ii" type="date" value={f.issued} onChange={(e) => setF({ ...f, issued: e.target.value })} /></Field>
            <Field label="Due date" htmlFor="idd" error={err["due"]}><Input id="idd" type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save}>{edit ? "Save" : "Create invoice"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
