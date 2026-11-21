import { toast } from "sonner";
import { FlaskConical } from "lucide-react";
import { StatusBadge } from "./ui-bits";
import { Pick } from "./forms";
import { Badge } from "@/components/ui/badge";
import { useDemo } from "@/lib/demo/store";
import type { Finding } from "@/lib/demo/data";

export const sevW = { Critical: 18, High: 10, Medium: 6, Low: 3 };
export const score = (fs: Finding[]) => Math.max(20, 100 - fs.filter((f) => f.status !== "Resolved").reduce((a, f) => a + sevW[f.severity], 0));

export function FindingCard({ f, editable }: { f: Finding; editable?: boolean }) {
  const { update, employees, clients } = useDemo();
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2"><StatusBadge status={f.severity} /><StatusBadge status={f.priority} /><Badge variant="outline" className="font-normal">{f.category}</Badge>
        {f.basis === "Hypothesis" ? <Badge variant="outline" className="gap-1 border-warning/40 font-normal"><FlaskConical className="size-3" />Hypothesis</Badge> : <Badge variant="outline" className="font-normal text-success">Evidence-backed</Badge>}
        <span className="ml-auto text-xs text-muted-foreground">{clients.find((c) => c.id === f.clientId)?.name}</span></div>
      <p className="mt-2 font-medium">{f.problem}</p>
      <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-3">
        <div><dt className="text-muted-foreground">Evidence</dt><dd className="mt-0.5">{f.evidence}</dd></div>
        <div><dt className="text-muted-foreground">Recommended action</dt><dd className="mt-0.5">{f.action}</dd></div>
        <div><dt className="text-muted-foreground">Expected impact</dt><dd className="mt-0.5">{f.impact}</dd></div>
      </dl>
      {editable && <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Pick value={f.assignee} onChange={(v) => { update("findings", (l) => l.map((x) => (x.id === f.id ? { ...x, assignee: v } : x))); toast.success(`Assigned to ${v}`); }} options={employees.map((e) => e.name)} />
        <Pick value={f.status} onChange={(v) => update("findings", (l) => l.map((x) => (x.id === f.id ? { ...x, status: v as Finding["status"] } : x)))} options={["Open", "In progress", "Resolved"]} />
      </div>}
      {!editable && <p className="mt-2 text-xs text-muted-foreground">Status: {f.status}</p>}
    </div>
  );
}

