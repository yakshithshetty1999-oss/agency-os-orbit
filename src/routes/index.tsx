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
import { useDemoAccess } from "@/components/demo-access/DemoAccess";
import { DemoAgencyDashboard } from "@/components/demo-access/DemoAgencyDashboard";

export const Route = createFileRoute("/")({
  head: () => seo("Agency Overview", "Your agency command centre: clients, ad spend, revenue, ROAS, approvals and tasks at a glance."),
  component: AgencyHome,
});

function AgencyHome() {
  const { slug } = useDemoAccess();
  return slug ? <DemoAgencyDashboard /> : <Overview />;
}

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
      <div className="grid min-w-0 grid-cols-1 gap-3 min-[24rem]:grid-cols-2 md:grid-cols-4">
        <Kpi className="dashboard-kpi" label="Active clients" value={String(active.length)} hint={`${s.clients.filter((c) => c.status === "Onboarding").length} onboarding`} to="/clients" search={{ status: "active" }} />
        <Kpi className="dashboard-kpi" label="Ad spend managed (MTD)" value={inr(spend, { compact: true })} delta={8.4} hint="vs Oct" tag="Platform" to="/performance" />
        <Kpi className="dashboard-kpi" label="Agency revenue (retainers)" value={inr(retainers, { compact: true })} delta={4.1} hint="monthly" to="/revenue" />
        <Kpi className="dashboard-kpi" label="Average ROAS" value={fmtRoas(roas(rev, spend))} delta={-6.2} hint="blended" tag="Calculated" to="/performance" />
        <Kpi className="dashboard-kpi" label="Pending approvals" value={String(pending)} hint="awaiting clients" to="/approvals" search={{ status: "Pending" }} />
        <Kpi className="dashboard-kpi" label="Active projects" value={String(projects)} to="/projects" search={{ view: "active-projects", tab: "list" }} />
        <Kpi className="dashboard-kpi" label="Overdue tasks" value={String(overdue.length)} hint="need attention" to="/projects" search={{ view: "overdue", tab: "list" }} />
        <Kpi className="dashboard-kpi" label="Outstanding payments" value={inr(outstanding, { compact: true })} hint={`${s.invoices.filter((i) => i.status === "Overdue").length} overdue`} to="/invoices" search={{ status: "Outstanding" }} />
      </div>

      <div className="mt-6 grid min-w-0 gap-4 xl:grid-cols-3">
        <Panel className="min-w-0 xl:col-span-2" title="Revenue trend" description="Monthly agency revenue vs operating expenses (₹)">
          <Link to="/revenue" aria-label="Open revenue trend details" className="block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><MultiChart data={revenueTrend} x="month" money series={[{ key: "revenue", label: "Revenue", type: "area" }, { key: "expenses", label: "Expenses", type: "line" }]} /></Link>
        </Panel>
        <Panel className="min-w-0" title="Important alerts" action={<Link to="/alerts" className="text-xs text-primary">View all</Link>} bodyClass="p-0">
          {s.alerts.filter((a) => !a.resolved).slice(0, 5).map((a) => (
            <Link key={a.id} to="/alerts" search={{ alert: a.id }} className="flex gap-2.5 border-b px-4 py-3 transition last:border-0 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <AlertTriangle className={a.severity === "critical" ? "mt-0.5 size-4 shrink-0 text-destructive" : a.severity === "warning" ? "mt-0.5 size-4 shrink-0 text-warning" : "mt-0.5 size-4 shrink-0 text-info"} />
              <div className="min-w-0"><p className="break-words text-sm font-medium">{a.title}</p><p className="break-words text-xs text-muted-foreground">{a.detail}</p></div>
            </Link>
          ))}
        </Panel>
      </div>

      <Panel className="mt-4 min-w-0" title="Client performance overview" description="Month to date. Spend & revenue are platform-reported; ROAS is calculated." bodyClass="p-0 overflow-x-auto">
        <p className="px-4 pt-3 text-xs text-muted-foreground">Scroll horizontally to see all client performance columns.</p>
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-xs text-muted-foreground"><tr className="border-b">{["Client", "Status", "Spend", "Revenue", "ROAS", "Retainer", "Manager"].map((h) => <th key={h} className="px-4 py-2 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>{s.clients.map((c) => (
            <tr key={c.id} className="relative border-b transition last:border-0 hover:bg-secondary/50">
              <td className="px-4 py-2.5"><Link to="/clients/$clientId" params={{ clientId: c.id }} className="flex items-center gap-2 font-medium after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none"><ClientDot color={c.color} name={c.name} />{c.name}</Link></td>
              <td className="px-4"><StatusBadge status={c.status} /></td>
              <td className="px-4 tabular-nums">{inr(c.spend)}</td><td className="px-4 tabular-nums">{inr(c.revenue)}</td>
              <td className="px-4 font-medium tabular-nums">{fmtRoas(roas(c.revenue, c.spend))}</td>
              <td className="px-4 tabular-nums">{inr(c.retainer)}</td><td className="px-4 text-muted-foreground">{c.manager}</td>
            </tr>
          ))}</tbody>
        </table>
      </Panel>

      <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-3">
        <Panel className="min-w-0" title="Pending tasks" action={<Link to="/projects" search={{ view: "pending", tab: "list" }} className="text-xs text-primary">Board</Link>} bodyClass="p-0">
          {s.tasks.filter((t) => t.status !== "Completed").sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6).map((t) => (
            <Link key={t.id} to="/projects" search={{ task: t.id }} className="flex items-center gap-2 border-b px-4 py-2.5 transition last:border-0 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{t.title}</p><p className="text-xs text-muted-foreground">{cn(t.clientId)} · {t.assignee}</p></div>
              <span className={t.due < TODAY ? "shrink-0 text-[11px] font-medium text-destructive" : "shrink-0 text-[11px] text-muted-foreground"}>{fmtDate(t.due).slice(0, 6)}</span>
            </Link>
          ))}
        </Panel>
        <Panel className="min-w-0" title="Upcoming meetings" action={<Link to="/meetings" className="text-xs text-primary">Calendar</Link>} bodyClass="p-0">
          {s.meetings.filter((m) => m.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5).map((m) => (
            <Link key={m.id} to="/meetings" search={{ meeting: m.id }} className="flex items-start gap-3 border-b px-4 py-2.5 transition last:border-0 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <div className="w-10 text-center"><p className="text-[10px] uppercase text-muted-foreground">{new Date(m.date).toLocaleDateString("en-IN", { month: "short" })}</p><p className="text-sm font-semibold">{new Date(m.date).getDate()}</p></div>
              <div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{m.title}</p><p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3 shrink-0" />{m.time} · {m.type}</p></div>
            </Link>
          ))}
        </Panel>
        <Panel className="min-w-0" title="Recent activity" bodyClass="p-0">
          <Link to="/approvals" search={{ status: "Pending", type: "Creative", client: "evolving-apes" }} className="flex gap-2.5 border-b px-4 py-2.5 transition hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Avatar name="Zoya Khan" /><p className="min-w-0 break-words text-xs"><span className="font-medium">Zoya Khan</span> <span className="text-muted-foreground">submitted 6 creatives for Evolving Apes approval</span> <span className="text-muted-foreground/70">· 2h</span></p></Link>
          <Link to="/approvals" search={{ status: "Approved", type: "Report", client: "roz-health" }} className="flex gap-2.5 border-b px-4 py-2.5 transition hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Avatar name="Kabir Sethi" /><p className="min-w-0 break-words text-xs"><span className="font-medium">Kabir Sethi</span> <span className="text-muted-foreground">approved the October report (ROZ Health)</span> <span className="text-muted-foreground/70">· 1d</span></p></Link>
          <Link to="/projects" search={{ task: "t3" }} className="flex gap-2.5 border-b px-4 py-2.5 transition hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Avatar name="Neha Kulkarni" /><p className="min-w-0 break-words text-xs"><span className="font-medium">Neha Kulkarni</span> <span className="text-muted-foreground">moved “Campaign launch — Black Friday” to Review</span> <span className="text-muted-foreground/70">· 3h</span></p></Link>
          <Link to="/invoices" search={{ status: "Paid", q: "INV-2026-0152" }} className="flex gap-2.5 border-b px-4 py-2.5 transition hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Avatar name="Karthik Iyer" /><p className="min-w-0 break-words text-xs"><span className="font-medium">Karthik Iyer</span> <span className="text-muted-foreground">marked INV-2026-0152 as paid</span> <span className="text-muted-foreground/70">· 6d</span></p></Link>
          <Link to="/clients/$clientId" params={{ clientId: "gut-odos" }} className="flex gap-2.5 px-4 py-2.5 transition hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Avatar name="Arjun Rao" /><p className="min-w-0 break-words text-xs"><span className="font-medium">Arjun Rao</span> <span className="text-muted-foreground">logged a WhatsApp call with The Gut Odos</span> <span className="text-muted-foreground/70">· 2d</span></p></Link>
        </Panel>
      </div>
      <p className="mt-6 flex items-center gap-2 text-[11px] text-muted-foreground"><MetricTag tag="Platform" /> figures are sample values shaped like ad-platform data, not live Meta Ads data.</p>
      <ClientDialog open={addClient} onOpenChange={setAddClient} />
      <TaskDialog open={!!task} onOpenChange={(o) => !o && setTask(false)} defaults={task === "project" ? { title: "Project kickoff", project: "New project" } : {}} />
    </>
  );
}
