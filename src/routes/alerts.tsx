import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCheck, AlertTriangle, Info, AlertCircle, Check, Undo2 } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/alerts")({
  validateSearch: z.object({ category: z.string().optional(), view: z.string().optional(), alert: z.string().optional() }),
  head: () => seo("Reminders & Alerts", "Notification centre for performance, campaign, payment, approval, task and contract alerts."),
  component: Alerts,
});
const CATS = ["Performance", "Campaign", "Client", "Payment", "Approval", "Task", "Contract"];

function Alerts() {
  const { alerts, update } = useDemo();
  const nav = useNavigate();
  const search = Route.useSearch();
  const cat = search.category ?? "all", view = search.view ?? "open";
  const setFilter = (patch: { category?: string; view?: string }) => void nav({ to: "/alerts", search: { category: patch.category ?? cat, view: patch.view ?? view }, replace: true });
  const list = alerts.filter((a) => search.alert ? a.id === search.alert : (cat === "all" || a.category === cat) && (view === "open" ? !a.resolved : view === "unread" ? !a.read && !a.resolved : a.resolved));
  const set = (id: string, patch: { read?: boolean; resolved?: boolean }) => update("alerts", (l) => l.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  return (
    <>
      <PageHeader title="Reminders & Alerts" description="Everything that needs your attention, grouped by type." actions={<Button size="sm" variant="outline" onClick={() => { update("alerts", (l) => l.map((a) => ({ ...a, read: true }))); toast.success("All notifications marked as read"); }}><CheckCheck className="size-3.5" />Mark all read</Button>} />
      <div className="mb-4 flex flex-col gap-2 md:flex-row">
        <Tabs value={view} onValueChange={(view) => setFilter({ view })}><TabsList><TabsTrigger value="open">Open</TabsTrigger><TabsTrigger value="unread">Unread ({alerts.filter((a) => !a.read && !a.resolved).length})</TabsTrigger><TabsTrigger value="resolved">Resolved</TabsTrigger></TabsList></Tabs>
        <div className="flex flex-wrap gap-1 md:ml-auto">{["all", ...CATS].map((c) => <Button key={c} size="sm" variant={cat === c ? "default" : "outline"} className="h-7 text-xs" onClick={() => setFilter({ category: c })}>{c === "all" ? "All" : c}</Button>)}</div>
      </div>
      <div className="space-y-2">
        {list.map((a) => { const I = a.severity === "critical" ? AlertCircle : a.severity === "warning" ? AlertTriangle : Info; return (
          <div key={a.id} className={cn("flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center", !a.read && "border-l-2 border-l-primary")}>
            <I className={cn("size-5 shrink-0", a.severity === "critical" ? "text-destructive" : a.severity === "warning" ? "text-warning" : "text-info")} />
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className={cn("text-sm", !a.read && "font-semibold")}>{a.title}</p><Badge variant="outline" className="font-normal">{a.category}</Badge></div><p className="text-xs text-muted-foreground">{a.detail} · {new Date(a.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p></div>
            <div className="flex gap-1.5">
              <Button size="sm" variant="ghost" onClick={() => set(a.id, { read: !a.read })}>{a.read ? "Mark unread" : "Mark read"}</Button>
              {a.resolved ? <Button size="sm" variant="outline" onClick={() => set(a.id, { resolved: false })}><Undo2 className="size-3.5" />Reopen</Button> : <Button size="sm" variant="outline" onClick={() => { set(a.id, { resolved: true, read: true }); toast.success("Alert resolved"); }}><Check className="size-3.5" />Resolve</Button>}
            </div>
          </div>
        ); })}
        {!list.length && <EmptyState title="No notifications here" hint="You're all caught up. Alerts from automations will appear here." />}
      </div>
    </>
  );
}
