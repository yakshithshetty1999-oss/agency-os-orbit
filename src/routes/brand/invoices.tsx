import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader, StatusBadge, EmptyState, Kpi } from "@/components/app/ui-bits";
import { useBrand } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDemo } from "@/lib/demo/store";
import { inr, fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/invoices")({
  head: () => seo("Invoices", "Invoices from your agency and their payment status."),
  component: BrandInvoices,
});

function BrandInvoices() {
  const b = useBrand();
  const update = useDemo((s) => s.update);
  const due = b.invoices.filter((i) => i.status === "Sent" || i.status === "Overdue").reduce((a, i) => a + i.amount, 0);
  return (
    <>
      <PageHeader title="Invoices" description="Invoices issued to your brand. Payment here is simulated — no money moves." />
      <div className="mb-4 grid grid-cols-2 gap-3 md:w-1/2"><Kpi label="Amount due" value={inr(due)} /><Kpi label="Invoices" value={String(b.invoices.length)} /></div>
      {b.invoices.length ? <div className="overflow-x-auto rounded-lg border bg-card"><Table><TableHeader><TableRow>{["Invoice", "Description", "Amount", "Due", "Status", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
        <TableBody>{b.invoices.map((i) => <TableRow key={i.id}><TableCell className="font-mono text-xs">{i.number}</TableCell><TableCell>{i.description}</TableCell><TableCell className="tabular-nums">{inr(i.amount)}</TableCell><TableCell>{fmtDate(i.due)}</TableCell><TableCell><StatusBadge status={i.status} /></TableCell>
          <TableCell>{(i.status === "Sent" || i.status === "Overdue") && <Button size="sm" onClick={() => { update("invoices", (l) => l.map((x) => (x.id === i.id ? { ...x, status: "Paid" } : x))); toast.success("Demo payment completed"); }}>Pay now (demo)</Button>}</TableCell></TableRow>)}</TableBody></Table></div>
        : <EmptyState title="No invoices" hint="Invoices from your agency will appear here." />}
    </>
  );
}
