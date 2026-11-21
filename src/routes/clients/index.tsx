import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search, Pencil, Upload } from "lucide-react";
import { PageHeader, StatusBadge, ClientDot, EmptyState } from "@/components/app/ui-bits";
import { ClientDialog } from "@/components/app/forms";
import { SortHead } from "@/components/app/SortHead";
import { useSort } from "@/components/app/sort";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDemo } from "@/lib/demo/store";
import type { Client } from "@/lib/demo/data";
import { inr, fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/clients/")({
  head: () => seo("Clients & Brands", "Client CRM: directory, retainers, ad budgets, contracts and account managers."),
  component: Clients,
});

function Clients() {
  const { clients, employees } = useDemo();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [mgr, setMgr] = useState("all");
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Client | undefined>();
  const rows = useMemo(() => clients.filter((c) => (status === "all" || c.status === status) && (mgr === "all" || c.manager === mgr) && (c.name + c.industry + c.city).toLowerCase().includes(q.toLowerCase())), [clients, q, status, mgr]);
  const s = useSort<Client>(rows, "retainer");
  return (
    <>
      <PageHeader title="Clients & Brands" description="Every brand you work with — commercial terms, ownership and contract dates." actions={<><Button size="sm" variant="outline" asChild><Link to="/imports/new"><Upload className="size-3.5" />Import Data</Link></Button><Button size="sm" onClick={() => { setEdit(undefined); setOpen(true); }}><Plus className="size-3.5" />Add client</Button></>} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by brand, industry or city" className="pl-8" /></div>
        <Select value={status} onValueChange={setStatus}><SelectTrigger className="sm:w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem>{["Active", "Onboarding", "Paused", "Churn risk"].map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select>
        <Select value={mgr} onValueChange={setMgr}><SelectTrigger className="sm:w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All managers</SelectItem>{employees.map((e) => <SelectItem key={e.id} value={e.name}>{e.name}</SelectItem>)}</SelectContent></Select>
      </div>
      {rows.length === 0 ? <EmptyState title="No clients match these filters" hint="Clear the search or filters, or add a new client to get started." action={<Button size="sm" variant="outline" onClick={() => { setQ(""); setStatus("all"); setMgr("all"); }}>Clear filters</Button>} /> : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader><TableRow>
              <SortHead k="name" label="Brand" s={s} /><SortHead k="status" label="Status" s={s} /><SortHead k="manager" label="Account manager" s={s} />
              <TableHead>Services</TableHead><SortHead k="retainer" label="Retainer / mo" s={s} /><SortHead k="adBudget" label="Ad budget / mo" s={s} /><SortHead k="contractEnd" label="Contract ends" s={s} /><TableHead />
            </TableRow></TableHeader>
            <TableBody>{s.sorted.map((c) => (
              <TableRow key={c.id}>
                <TableCell><Link to="/clients/$clientId" params={{ clientId: c.id }} className="flex items-center gap-2.5"><ClientDot color={c.color} name={c.name} /><span><span className="block font-medium hover:underline">{c.name}</span><span className="text-xs text-muted-foreground">{c.industry} · {c.city}</span></span></Link></TableCell>
                <TableCell><StatusBadge status={c.status} /></TableCell>
                <TableCell className="whitespace-nowrap">{c.manager}</TableCell>
                <TableCell><div className="flex max-w-56 flex-wrap gap-1">{c.services.map((x) => <Badge key={x} variant="secondary" className="font-normal">{x}</Badge>)}</div></TableCell>
                <TableCell className="tabular-nums">{inr(c.retainer)}</TableCell><TableCell className="tabular-nums">{inr(c.adBudget)}</TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDate(c.contractEnd)}</TableCell>
                <TableCell><Button variant="ghost" size="icon" className="size-8" aria-label={`Edit ${c.name}`} onClick={() => { setEdit(c); setOpen(true); }}><Pencil className="size-3.5" /></Button></TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        </div>
      )}
      <ClientDialog open={open} onOpenChange={setOpen} {...(edit ? { client: edit } : {})} />
    </>
  );
}
