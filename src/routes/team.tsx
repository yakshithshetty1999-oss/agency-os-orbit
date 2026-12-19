import { createFileRoute } from "@tanstack/react-router";
import { useSessionState } from "@/hooks/useSessionState";
import { useState } from "react";
import { toast } from "sonner";
import { UserPlus, Search } from "lucide-react";
import { PageHeader, Panel, Avatar, Bar, StatusBadge, Kpi } from "@/components/app/ui-bits";
import { Field, Pick, TaskDialog } from "@/components/app/forms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDemo, uid } from "@/lib/demo/store";
import { ROLES, type Employee, type Role } from "@/lib/demo/data";
import { inr } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/team")({
  head: () => seo("Team Management", "Employee directory, roles, client assignments, workload and performance."),
  component: Team,
});

function Team() {
  const s = useDemo();
  const [q, setQ] = useSessionState("q", "");
  const [assign, setAssign] = useState<Employee | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [taskFor, setTaskFor] = useState<string | null>(null);
  const [invite, setInvite] = useSessionState("invite-open", false);
  const [nf, setNf] = useSessionState("invite-form", { name: "", email: "", role: "Performance Marketer" as Role });
  const [err, setErr] = useState("");
  const rows = s.employees.filter((e) => (e.name + e.role).toLowerCase().includes(q.toLowerCase()));
  const cn = (id: string) => s.clients.find((c) => c.id === id)?.name ?? id;
  const active = (n: string) => s.tasks.filter((t) => t.assignee === n && t.status !== "Completed").length;
  const avgLoad = Math.round(s.employees.reduce((a, e) => a + e.capacity, 0) / s.employees.length);

  return (
    <>
      <PageHeader title="Team Management" description="Who works on what — assign people to clients and tasks, and keep workload balanced." actions={<Button size="sm" onClick={() => setInvite(true)}><UserPlus className="size-3.5" />Add team member</Button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Team members" value={String(s.employees.length)} /><Kpi label="Average workload" value={`${avgLoad}%`} hint="of capacity" />
        <Kpi label="Over capacity (>85%)" value={String(s.employees.filter((e) => e.capacity > 85).length)} /><Kpi label="Open tasks" value={String(s.tasks.filter((t) => t.status !== "Completed").length)} />
      </div>
      <div className="relative mb-4 max-w-sm"><Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" /><Input className="pl-8" placeholder="Search people or roles" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((e) => (
          <Panel key={e.id}>
            <div className="flex items-start gap-3"><Avatar name={e.name} className="size-10 text-sm" />
              <div className="min-w-0 flex-1"><p className="font-medium">{e.name}</p><p className="text-xs text-muted-foreground">{e.role} · {e.email}</p></div>
              <StatusBadge status={e.score >= 90 ? "Active" : "Review"} className="hidden" />
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div><div className="mb-1 flex justify-between"><span className="text-muted-foreground">Workload</span><span className="font-medium">{e.capacity}%</span></div><Bar value={e.capacity} /></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Active tasks</span><span className="font-medium">{active(e.name)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Performance score</span><span className="font-medium">{e.score}/100</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Monthly cost</span><span className="font-medium">{e.monthlyCost ? inr(e.monthlyCost) : "—"}</span></div>
              <div><p className="mb-1 text-muted-foreground">Assigned clients</p><div className="flex flex-wrap gap-1">{e.clients.length ? e.clients.map((c) => <Badge key={c} variant="secondary" className="font-normal">{cn(c)}</Badge>) : <span className="text-muted-foreground">None</span>}</div></div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button size="sm" variant="outline" className="flex-1" onClick={() => { setAssign(e); setSel(e.clients); }}>Assign clients</Button>
              <Button size="sm" variant="outline" className="flex-1" onClick={() => setTaskFor(e.name)}>Assign task</Button>
            </div>
          </Panel>
        ))}
      </div>
      <Dialog open={!!assign} onOpenChange={(o) => !o && setAssign(null)}>
        <DialogContent><DialogHeader><DialogTitle>Assign clients to {assign?.name}</DialogTitle><DialogDescription>They will only see data for the clients checked here.</DialogDescription></DialogHeader>
          <div className="space-y-2">{s.clients.map((c) => <label key={c.id} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Checkbox checked={sel.includes(c.id)} onCheckedChange={(v) => setSel(v ? [...sel, c.id] : sel.filter((x) => x !== c.id))} />{c.name}</label>)}</div>
          <DialogFooter><Button variant="outline" onClick={() => setAssign(null)}>Cancel</Button><Button onClick={() => { s.update("employees", (l) => l.map((x) => (x.id === assign?.id ? { ...x, clients: sel } : x))); toast.success(`Client access updated for ${assign?.name}`); setAssign(null); }}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={invite} onOpenChange={setInvite}>
        <DialogContent><DialogHeader><DialogTitle>Add team member</DialogTitle><DialogDescription>Demo only — no invitation email is sent.</DialogDescription></DialogHeader>
          <div className="space-y-3"><Field label="Full name" htmlFor="nn"><Input id="nn" value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} /></Field>
            <Field label="Work email" htmlFor="ne" error={err}><Input id="ne" value={nf.email} onChange={(e) => setNf({ ...nf, email: e.target.value })} /></Field>
            <Field label="Role"><Pick value={nf.role} onChange={(v) => setNf({ ...nf, role: v as Role })} options={ROLES} /></Field></div>
          <DialogFooter><Button onClick={() => {
            if (nf.name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(nf.email)) { setErr("Enter a name and a valid email"); return; }
            s.update("employees", (l) => [...l, { id: uid("e"), name: nf.name, email: nf.email, role: nf.role, clients: [], capacity: 0, score: 0, monthlyCost: 0 }]);
            toast.success(`${nf.name} added as ${nf.role}`); setInvite(false); setNf({ name: "", email: "", role: "Performance Marketer" }); setErr("");
          }}>Add member</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <TaskDialog open={!!taskFor} onOpenChange={(o) => !o && setTaskFor(null)} defaults={{ assignee: taskFor ?? "" }} />
    </>
  );
}
