import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, FolderPlus, FileText, Plug, ListPlus, AlertTriangle, Clock } from "lucide-react";
import { PageHeader, Kpi, Panel, StatusBadge, ClientDot, Avatar, MetricTag } from "@/components/app/ui-bits";
import { MultiChart } from "@/components/app/charts";
import { ClientDialog, TaskDialog } from "@/components/app/forms";
import { Button } from "@/components/ui/button";
import { useDemo, uid } from "@/lib/demo/store";
import { revenueTrend, TODAY } from "@/lib/demo/data";
import { inr, fmtRoas, roas, fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => seo("Agency Overview", "Your agency command centre: clients, ad spend, revenue, ROAS, approvals and tasks at a glance."),
  component: Overview,
});

function Overview() {
  const s = useDemo();
  const nav = useNavigate();
  const [addClient, setAddClient] = useState(false);
  const [task, setTask] = useState<false | "task" | "project">(false);
  const active = s.clients.filter((c) => c.status !== "Paused");
  const spend = s.clients.reduce((a, c) => a + c.spend, 0);
  const rev = s.clients.reduce((a, c) => a + c.revenue, 0);
  const retainers = active.reduce((a, c) => a + c.retainer, 0);
  const outstanding = s.invoices.filter((i) => i.status === "Sent" || i.status === "Overdue").reduce((a, i) => a + i.amount, 0);
  const overdue = s.tasks.filter((t) => t.status !== "Completed" && t.due < TODAY);
  const pending = s.approvals.filter((a) => a.status === "Pending").length;
  const projects = new Set(s.tasks.filter((t) => t.status !== "Completed").map((t) => t.project)).size;
  const cn = (id?: string) => s.clients.find((c) => c.id === id)?.name ?? "Internal";

  const genReport = () => {
    s.update("reports", (l) => [{ id: uid("r"), clientId: "roz-health", type: "Weekly performance", period: "18–24 Nov 2026", created: TODAY, status: "Draft", comments: [] }, ...l]);
    toast.success("Weekly report drafted for ROZ Health", { action: { label: "Open", onClick: () => nav({ to: "/reports" }) } });
  };

  return (
    <>
      <PageHeader title="Good evening, Yakshith" description="Agency command centre — everything across your clients, team and money in one place. Figures are for November 2026." />
      <div className="mb-6 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setAddClient(true)}><Plus className="size-3.5" />Add new client</Button>
        <Button size="sm" variant="outline" onClick={() => setTask("project")}><FolderPlus className="size-3.5" />Create project</Button>
        <Button size="sm" variant="outline" onClick={genReport}><FileText className="size-3.5" />Generate report</Button>
        <Button size="sm" variant="outline" asChild><Link to="/integrations"><Plug className="size-3.5" />Connect ad account</Link></Button>
        <Button size="sm" variant="outline" onClick={() => setTask("task")}><ListPlus className="size-3.5" />Create task</Button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Active clients" value={String(active.length)} hint={`${s.clients.filter((c) => c.status === "Onboarding").length} onboarding`} />
        <Kpi label="Ad spend managed (MTD)" value={inr(spend, { compact: true })} delta={8.4} hint="vs Oct" tag="Platform" />
        <Kpi label="Agency revenue (retainers)" value={inr(retainers, { compact: true })} delta={4.1} hint="monthly" />
        <Kpi label="Average ROAS" value={fmtRoas(roas(rev, spend))} delta={-6.2} hint="blended" tag="Calculated" />
        <Kpi label="Pending approvals" value={String(pending)} hint="awaiting clients" />
        <Kpi label="Active projects" value={String(projects)} />
        <Kpi label="Overdue tasks" value={String(overdue.length)} hint="need attention" />
        <Kpi label="Outstanding payments" value={inr(outstanding, { compact: true })} hint={`${s.invoices.filter((i) => i.status === "Overdue").length} overdue`} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2" title="Revenue trend" description="Monthly agency revenue vs operating expenses (₹)">
          <MultiChart data={revenueTrend} x="month" money series={[{ key: "revenue", label: "Revenue", type: "area" }, { key: "expenses", label: "Expenses", type: "line" }]} />
        </Panel>
        <Panel title="Important alerts" action={<Link to="/alerts" className="text-xs text-primary">View all</Link>} bodyClass="p-0">
          {s.alerts.filter((a) => !a.resolved).slice(0, 5).map((a) => (
            <div key={a.id} className="flex gap-2.5 border-b px-4 py-3 last:border-0">
              <AlertTriangle className={a.severity === "critical" ? "mt-0.5 size-4 shrink-0 text-destructive" : a.severity === "warning" ? "mt-0.5 size-4 shrink-0 text-warning" : "mt-0.5 size-4 shrink-0 text-info"} />
              <div className="min-w-0"><p className="text-xs font-medium">{a.title}</p><p className="truncate text-[11px] text-muted-foreground">{a.detail}</p></div>
            </div>
          ))}
        </Panel>
      </div>

      <Panel className="mt-4" title="Client performance overview" description="Month to date. Spend & revenue are platform-reported; ROAS is calculated." bodyClass="p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground"><tr className="border-b">{["Client", "Status", "Spend", "Revenue", "ROAS", "Retainer", "Manager"].map((h) => <th key={h} className="px-4 py-2 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>{s.clients.map((c) => (
            <tr key={c.id} className="border-b last:border-0 hover:bg-secondary/50">
              <td className="px-4 py-2.5"><Link to="/clients/$clientId" params={{ clientId: c.id }} className="flex items-center gap-2 font-medium hover:underline"><ClientDot color={c.color} name={c.name} />{c.name}</Link></td>
              <td className="px-4"><StatusBadge status={c.status} /></td>
              <td className="px-4 tabular-nums">{inr(c.spend)}</td><td className="px-4 tabular-nums">{inr(c.revenue)}</td>
              <td className="px-4 font-medium tabular-nums">{fmtRoas(roas(c.revenue, c.spend))}</td>
              <td className="px-4 tabular-nums">{inr(c.retainer)}</td><td className="px-4 text-muted-foreground">{c.manager}</td>
            </tr>
          ))}</tbody>
        </table>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Pending tasks" action={<Link to="/projects" className="text-xs text-primary">Board</Link>} bodyClass="p-0">
          {s.tasks.filter((t) => t.status !== "Completed").sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6).map((t) => (
            <div key={t.id} className="flex items-center gap-2 border-b px-4 py-2.5 last:border-0">
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{t.title}</p><p className="text-[11px] text-muted-foreground">{cn(t.clientId)} · {t.assignee}</p></div>
              <span className={t.due < TODAY ? "text-[11px] font-medium text-destructive" : "text-[11px] text-muted-foreground"}>{fmtDate(t.due).slice(0, 6)}</span>
            </div>
          ))}
        </Panel>
        <Panel title="Upcoming meetings" action={<Link to="/meetings" className="text-xs text-primary">Calendar</Link>} bodyClass="p-0">
          {s.meetings.filter((m) => m.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5).map((m) => (
            <div key={m.id} className="flex items-center gap-3 border-b px-4 py-2.5 last:border-0">
              <div className="w-10 text-center"><p className="text-[10px] uppercase text-muted-foreground">{new Date(m.date).toLocaleDateString("en-IN", { month: "short" })}</p><p className="text-sm font-semibold">{new Date(m.date).getDate()}</p></div>
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{m.title}</p><p className="flex items-center gap-1 text-[11px] text-muted-foreground"><Clock className="size-3" />{m.time} · {m.type}</p></div>
            </div>
          ))}
        </Panel>
        <Panel title="Recent activity" bodyClass="p-0">
          {[
            ["Zoya Khan", "submitted 6 creatives for Evolving Apes approval", "2h"],
            ["Kabir Sethi", "approved the October report (ROZ Health)", "1d"],
            ["Neha Kulkarni", "moved “Campaign launch — Black Friday” to Review", "3h"],
            ["Karthik Iyer", "marked INV-2026-0152 as paid", "6d"],
            ["Arjun Rao", "logged a WhatsApp call with The Gut Odos", "2d"],
          ].map(([who, what, when]) => (
            <div key={what} className="flex gap-2.5 border-b px-4 py-2.5 last:border-0"><Avatar name={who!} /><p className="text-xs"><span className="font-medium">{who}</span> <span className="text-muted-foreground">{what}</span> <span className="text-muted-foreground/70">· {when}</span></p></div>
          ))}
        </Panel>
      </div>
      <p className="mt-6 flex items-center gap-2 text-[11px] text-muted-foreground"><MetricTag tag="Platform" /> figures are sample values shaped like ad-platform data, not live Meta Ads data.</p>
      <ClientDialog open={addClient} onOpenChange={setAddClient} />
      <TaskDialog open={!!task} onOpenChange={(o) => !o && setTask(false)} defaults={task === "project" ? { title: "Project kickoff", project: "New project" } : {}} />
    </>
  );
}
