import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Minus, Eye, Lock } from "lucide-react";
import { PageHeader, Panel, Avatar } from "@/components/app/ui-bits";
import { Pick } from "@/components/app/forms";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDemo } from "@/lib/demo/store";
import { ROLES, type Role } from "@/lib/demo/data";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/permissions")({
  head: () => seo("Permissions & Roles", "Role assignment, permission matrix, client access restrictions and module access control."),
  component: Permissions,
});
const MODULES = ["Clients & CRM", "Projects & Tasks", "Performance & Campaigns", "Audits & Reports", "Approvals", "Communication", "Revenue & Profitability", "Invoices", "AI Assistant", "Automation", "Integrations", "Settings & Billing"];
type Lvl = "full" | "view" | "none";
const base: Record<Role, Lvl[]> = {
  "Agency Owner": Array(12).fill("full"),
  Admin: ["full", "full", "full", "full", "full", "full", "view", "view", "full", "full", "full", "full"],
  "Marketing Manager": ["full", "full", "full", "full", "full", "full", "view", "none", "full", "full", "view", "none"],
  "Performance Marketer": ["view", "full", "full", "full", "view", "view", "none", "none", "full", "view", "view", "none"],
  "Creative Strategist": ["view", "full", "view", "view", "full", "view", "none", "none", "full", "none", "none", "none"],
  "Account Manager": ["full", "full", "view", "full", "full", "full", "none", "view", "full", "view", "none", "none"],
  "Finance Manager": ["view", "none", "none", "view", "none", "view", "full", "full", "view", "none", "none", "view"],
};

function Permissions() {
  const s = useDemo();
  const [m, setM] = useState(base);
  const cycle = (r: Role, i: number) => { if (r === "Agency Owner") { toast.error("Agency Owner always has full access"); return; } const order: Lvl[] = ["full", "view", "none"]; setM({ ...m, [r]: m[r].map((v, j) => (j === i ? order[(order.indexOf(v) + 1) % 3]! : v)) }); };
  const I = ({ v }: { v: Lvl }) => v === "full" ? <Check className="mx-auto size-4 text-success" /> : v === "view" ? <Eye className="mx-auto size-4 text-info" /> : <Minus className="mx-auto size-4 text-muted-foreground/50" />;
  return (
    <>
      <PageHeader title="Permissions & Roles" description="Agency users only see the clients they're assigned to. Brand users only see their own brand workspace." />
      <Panel title="User directory & client access" bodyClass="p-0 overflow-x-auto">
        <Table><TableHeader><TableRow><TableHead>User</TableHead><TableHead className="w-56">Role</TableHead>{s.clients.map((c) => <TableHead key={c.id} className="text-center text-xs">{c.name}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{s.employees.map((e) => (
            <TableRow key={e.id}><TableCell><span className="flex items-center gap-2"><Avatar name={e.name} /><span><span className="block font-medium">{e.name}</span><span className="text-xs text-muted-foreground">{e.email}</span></span></span></TableCell>
              <TableCell><Pick value={e.role} onChange={(v) => { s.update("employees", (l) => l.map((x) => (x.id === e.id ? { ...x, role: v as Role } : x))); toast.success(`${e.name} is now ${v}`); }} options={ROLES} /></TableCell>
              {s.clients.map((c) => <TableCell key={c.id} className="text-center"><Checkbox aria-label={`${e.name} access to ${c.name}`} disabled={e.role === "Agency Owner"} checked={e.role === "Agency Owner" || e.clients.includes(c.id)} onCheckedChange={(v) => s.update("employees", (l) => l.map((x) => (x.id === e.id ? { ...x, clients: v ? [...x.clients, c.id] : x.clients.filter((y) => y !== c.id) } : x)))} /></TableCell>)}
            </TableRow>
          ))}
          {s.clients.slice(0, 3).map((c) => <TableRow key={c.id} className="bg-secondary/40"><TableCell><span className="flex items-center gap-2"><Avatar name={c.contacts[0]?.name ?? "B U"} /><span><span className="block font-medium">{c.contacts[0]?.name}</span><span className="text-xs text-muted-foreground">Brand user</span></span></span></TableCell><TableCell><Badge variant="outline">Brand User</Badge></TableCell>{s.clients.map((x) => <TableCell key={x.id} className="text-center">{x.id === c.id ? <Check className="mx-auto size-4 text-success" /> : <Lock className="mx-auto size-3.5 text-muted-foreground/50" />}</TableCell>)}</TableRow>)}
          </TableBody></Table>
      </Panel>
      <Panel className="mt-4" title="Permission matrix" description="Click a cell to cycle Full → View only → No access." bodyClass="p-0 overflow-x-auto">
        <Table><TableHeader><TableRow><TableHead>Module</TableHead>{ROLES.map((r) => <TableHead key={r} className="text-center text-xs">{r}</TableHead>)}<TableHead className="text-center text-xs">Brand User</TableHead></TableRow></TableHeader>
          <TableBody>{MODULES.map((mod, i) => (
            <TableRow key={mod}><TableCell className="font-medium">{mod}</TableCell>{ROLES.map((r) => <TableCell key={r} className="p-0 text-center"><button className="h-10 w-full hover:bg-secondary" aria-label={`${r} ${mod}`} onClick={() => cycle(r, i)}><I v={m[r][i]!} /></button></TableCell>)}
              <TableCell className="text-center"><I v={["Performance & Campaigns", "Audits & Reports", "Approvals", "Communication", "Invoices", "AI Assistant"].includes(mod) ? "view" : "none"} /></TableCell></TableRow>
          ))}</TableBody></Table>
        <div className="flex gap-4 border-t px-4 py-2.5 text-xs text-muted-foreground"><span className="flex items-center gap-1"><Check className="size-3.5 text-success" />Full</span><span className="flex items-center gap-1"><Eye className="size-3.5 text-info" />View only</span><span className="flex items-center gap-1"><Minus className="size-3.5" />No access</span><span className="ml-auto flex items-center gap-1"><Lock className="size-3" />Brand users never see internal notes, financials, other clients or employee discussions.</span></div>
      </Panel>
    </>
  );
}
