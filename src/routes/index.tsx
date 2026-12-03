import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, FolderPlus, FileText, Plug, ListPlus, AlertTriangle, Clock } from "lucide-react";
import { PageHeader, Kpi, Panel, StatusBadge, ClientDot, Avatar, EmptyState } from "@/components/app/ui-bits";
import { MultiChart } from "@/components/app/charts";
import { ClientDialog, TaskDialog } from "@/components/app/forms";
import { Button } from "@/components/ui/button";
import { DemoTeamWorkloadPanel } from "@/components/app/DemoTeamWorkloadPanel";
import { useDemo, uid } from "@/lib/demo/store";
import { revenueTrend, TODAY } from "@/lib/demo/data";
import { buildDemoClientWatchlist, filterCriticalAlerts, filterDemoTasks } from "@/lib/demo/dashboardFilters";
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
  const [greeting, setGreeting] = useState("Welcome back");

  useEffect(() => {
    const updateGreeting = () => {
      const hour = new Date().getHours();
      setGreeting(hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");
    };
    updateGreeting();
    const interval = window.setInterval(updateGreeting, 60_000);
    return () => window.clearInterval(interval);
  }, []);
  const nav = useNavigate();
  const [addClient, setAddClient] = useState(false);
  const [task, setTask] = useState<false | "task" | "project">(false);
  const active = s.clients.filter((c) => c.status !== "Paused");
  const activeClients = s.clients.filter((c) => c.status === "Active");
  const spend = s.clients.reduce((a, c) => a + c.spend, 0);
  const rev = s.clients.reduce((a, c) => a + c.revenue, 0);
  const retainers = active.reduce((a, c) => a + c.retainer, 0);
  const outstanding = s.invoices.filter((i) => i.status === "Sent" || i.status === "Overdue").reduce((a, i) => a + i.amount, 0);
  const overdue = filterDemoTasks(s.tasks, "overdue", TODAY);
  const pendingApprovals = s.approvals.filter((a) => a.status === "Pending");
  const pending = pendingApprovals.length;
  const projects = new Set(s.tasks.filter((t) => t.status !== "Completed").map((t) => t.project)).size;
  const overdueInvoices = s.invoices.filter((i) => i.status === "Overdue").sort((a, b) => a.due.localeCompare(b.due));
  const criticalAlerts = filterCriticalAlerts(s.alerts);
  const clientWatchlist = buildDemoClientWatchlist(s.clients, s.invoices, s.findings);
  const attentionCount = overdue.length + pendingApprovals.length + overdueInvoices.length + criticalAlerts.length;
  const pendingTasks = s.tasks.filter((t) => t.status !== "Completed" && !(Boolean(t.due) && t.due < TODAY)).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6);
  const cn = (id?: string) => s.clients.find((c) => c.id === id)?.name ?? "Internal";

  const genReport = () => {
    s.update("reports", (l) => [{ id: uid("r"), clientId: "roz-health", type: "Weekly performance", period: "Sample period: 18–24 Nov 2026", created: TODAY, status: "Draft", comments: [] }, ...l]);
    toast.success("Sample weekly report drafted for ROZ Health · 18–24 Nov 2026", { action: { label: "Open", onClick: () => nav({ to: "/reports" }) } });
  };

  return (
    <>
      <PageHeader title={`${greeting}, Yakshith`} description="Agency command centre — everything across your clients, team and money in one place. Demo snapshot: 21 Nov 2026; revenue trend shows 12 monthly points (Dec–Nov)." />
      <div className="mb-6 grid grid-cols-2 gap-2 min-[24rem]:flex min-[24rem]:flex-wrap">
        <Button className="h-auto min-h-10 min-w-0 justify-start whitespace-normal px-2 py-2 text-left" size="sm" onClick={() => setAddClient(true)}><Plus className="size-3.5 shrink-0" />Add new client</Button>
        <Button className="h-auto min-h-10 min-w-0 justify-start whitespace-normal px-2 py-2 text-left" size="sm" variant="outline" onClick={() => setTask("project")}><FolderPlus className="size-3.5 shrink-0" />Create project</Button>
        <Button className="h-auto min-h-10 min-w-0 justify-start whitespace-normal px-2 py-2 text-left" size="sm" variant="outline" onClick={genReport}><FileText className="size-3.5 shrink-0" />Generate report</Button>
        <Button className="h-auto min-h-10 min-w-0 justify-start whitespace-normal px-2 py-2 text-left" size="sm" variant="outline" asChild><Link to="/integrations"><Plug className="size-3.5 shrink-0" />Connect ad account</Link></Button>
        <Button className="h-auto min-h-10 min-w-0 justify-start whitespace-normal px-2 py-2 text-left" size="sm" variant="outline" onClick={() => setTask("task")}><ListPlus className="size-3.5 shrink-0" />Create task</Button>
      </div>
      <section aria-labelledby="needs-attention-heading" className="mb-6">
        <div className="mb-3">
          <h2 id="needs-attention-heading" className="ds-section-title font-semibold">Needs Attention</h2>
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-3 min-[24rem]:grid-cols-2 xl:grid-cols-4">
          <Kpi className="dashboard-kpi" label="Overdue tasks" value={String(overdue.length)} hint="Need attention" to="/projects" search={{ view: "overdue", tab: "list" }} />
          <Kpi className="dashboard-kpi" label="Pending approvals" value={String(pending)} hint="Awaiting clients" to="/approvals" search={{ status: "Pending" }} />
          {overdueInvoices.length > 0 && (
            <Panel className="min-w-0" title={<>Overdue invoices <span className="text-xs font-normal text-muted-foreground">({overdueInvoices.length})</span></>} action={<Link to="/invoices" search={{ status: "Overdue" }} className="text-xs text-primary">View all</Link>} bodyClass="p-0">
              {overdueInvoices.slice(0, 3).map((invoice) => (
                <Link key={invoice.id} to="/invoices" search={{ status: "Overdue" }} className="flex min-w-0 items-center justify-between gap-3 border-b px-4 py-3 text-sm last:border-0 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="min-w-0"><span className="block font-medium">{invoice.number}</span><span className="block truncate text-xs text-muted-foreground">{cn(invoice.clientId)} · Due {fmtDate(invoice.due)}</span></span>
                  <span className="shrink-0 font-medium tabular-nums">{inr(invoice.amount, { compact: true })}</span>
                </Link>
              ))}
            </Panel>
          )}
          {criticalAlerts.length > 0 && (
            <Panel className="min-w-0" title={<>Critical alerts <span className="text-xs font-normal text-muted-foreground">({criticalAlerts.length})</span></>} action={<Link to="/alerts" className="text-xs text-primary">View all</Link>} bodyClass="p-0">
              {criticalAlerts.slice(0, 3).map((alert) => (
                <Link key={alert.id} to="/alerts" search={{ alert: alert.id }} className="flex min-w-0 gap-2.5 border-b px-4 py-3 last:border-0 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                  <span className="min-w-0"><span className="block break-words text-sm font-medium">{alert.title}</span><span className="block break-words text-xs text-muted-foreground">{alert.detail}</span></span>
                </Link>
              ))}
            </Panel>
          )}
        </div>
        {attentionCount === 0 && (
          <p role="status" className="mt-3 rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">
            No action items require attention. Overdue tasks, pending approvals, overdue invoices, and critical alerts will appear here when present.
          </p>
        )}
      </section>

      <section aria-labelledby="agency-performance-heading" className="mt-8">
        <div className="mb-3">
          <h2 id="agency-performance-heading" className="ds-section-title font-semibold">Agency Performance</h2>
          <p className="mt-1 text-sm text-muted-foreground">Outstanding Payments sums demo invoices marked Sent or Overdue; it is not a verified receivable. Client advertising metrics are separate from agency retainers.</p>
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-3 min-[24rem]:grid-cols-2 xl:grid-cols-4">
          <Kpi className="dashboard-kpi" label="Client Ad Spend (Demo Snapshot)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(spend, { compact: true })} hint="Seeded client ad spend · no date range" to="/performance" />
          <Kpi className="dashboard-kpi" label="Monthly Retainers (Demo)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(retainers, { compact: true })} hint="Nominal monthly retainers · non-paused clients" to="/revenue" />
          <Kpi className="dashboard-kpi" label="Average ROAS" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={fmtRoas(roas(rev, spend))} hint="Client platform revenue ÷ ad spend · demo" tag="Calculated" to="/performance" />
          <Kpi className="dashboard-kpi" label="Outstanding Payments" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(outstanding, { compact: true })} hint={String(overdueInvoices.length) + " overdue · demo Sent + Overdue balance"} to="/invoices" search={{ status: "Outstanding" }} />
        </div>
        <Panel className="mt-4 min-w-0" title="Sample Monthly Revenue vs Expenses" description="Manually seeded demo values; not derived from invoice transactions or reconciled expense records. Month labels have no year.">
          <Link to="/revenue" aria-label="Open sample revenue and expense trend details" className="block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><MultiChart data={revenueTrend} x="month" money ariaSummary="Sample chart comparing manually seeded revenue and expenses across 12 monthly data points. Month labels omit the year; values are not derived from reconciled transactions." series={[{ key: "revenue", label: "Revenue", type: "area" }, { key: "expenses", label: "Expenses", type: "line" }]} /></Link>
        </Panel>

      <Panel className="mt-4 min-w-0" title="Client performance overview" description="Sample client ad spend and platform-attributed revenue; reporting dates are not stored. ROAS is calculated." bodyClass="p-0">
        <p id="client-performance-scroll-help" className="px-4 pt-3 text-xs text-muted-foreground">Scroll horizontally to see all client performance columns. Keyboard users can focus the table region and use the arrow keys to scroll.</p>
        <div role="region" aria-label="Client performance table" aria-describedby="client-performance-scroll-help" tabIndex={0} className="overflow-x-auto rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-xs text-muted-foreground"><tr className="border-b">{["Client", "Status", "Client ad spend", "Platform revenue", "ROAS", "Retainer", "Manager"].map((h) => <th key={h} className="px-4 py-2 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>{s.clients.length ? s.clients.map((c) => (
              <tr key={c.id} className="relative border-b transition last:border-0 hover:bg-secondary/50">
                <td className="px-4 py-2.5"><Link to="/clients/$clientId" params={{ clientId: c.id }} className="flex items-center gap-2 font-medium after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none"><ClientDot color={c.color} name={c.name} />{c.name}</Link></td>
                <td className="px-4"><StatusBadge status={c.status} /></td>
                <td className="px-4 tabular-nums">{inr(c.spend)}</td><td className="px-4 tabular-nums">{inr(c.revenue)}</td>
                <td className="px-4 font-medium tabular-nums">{fmtRoas(roas(c.revenue, c.spend))}</td>
                <td className="px-4 tabular-nums">{inr(c.retainer)}</td><td className="px-4 text-muted-foreground">{c.manager}</td>
              </tr>
            )) : <tr><td colSpan={7} className="p-4"><EmptyState title="No client performance records available." hint="Client ad spend, platform revenue and ROAS appear here when client records are available." /></td></tr>}
          </tbody>
        </table>
        </div>
      </Panel>
      </section>

      <section aria-labelledby="operations-heading" className="mt-8">
        <div className="mb-3"><h2 id="operations-heading" className="ds-section-title font-semibold">Operations &amp; Delivery</h2></div>
        <div className="grid min-w-0 grid-cols-1 gap-3 min-[24rem]:grid-cols-2">
          <Kpi className="dashboard-kpi" label="Active clients" value={String(activeClients.length)} hint="Active status only" to="/clients" search={{ status: "Active" }} />
          <Kpi className="dashboard-kpi" label="Active projects" value={String(projects)} hint="Distinct open-task names" to="/projects" search={{ view: "active-projects", tab: "list" }} />
        </div>
        <Panel className="mt-4 min-w-0" title="Client Watchlist (Demo)" description="Clients grouped from overdue invoices, Churn risk status, and unresolved evidence-based audit findings." bodyClass="p-0">
          {s.clients.length === 0 ? (
            <div className="p-4"><EmptyState title="No client records available." hint="The demo store has no client records to evaluate." /></div>
          ) : clientWatchlist.rows.length === 0 ? (
            <div className="p-4"><EmptyState title="No clients require follow-up in this demo snapshot." hint="No overdue invoices, Churn risk statuses, or unresolved evidence-based findings are recorded." /></div>
          ) : (
            <div className="divide-y">
              {clientWatchlist.rows.map((row) => (
                <article key={row.client.id} className="min-w-0 p-4">
                  <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <ClientDot color={row.client.color} name={row.client.name} />
                      <Link to="/clients/$clientId" params={{ clientId: row.client.id }} className="break-words font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{row.client.name}</Link>
                      {row.churnRisk && <StatusBadge status="Churn risk" />}
                    </div>
                    {row.overdueInvoices.length > 0 && <Link to="/invoices" search={{ status: "Overdue", q: row.client.name }} className="shrink-0 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">View overdue invoices</Link>}
                  </div>
                  {row.overdueInvoices.length > 0 && (
                    <div className="mt-3 min-w-0 rounded-md bg-secondary/50 p-3">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <StatusBadge status="Overdue" />
                        <span className="font-medium tabular-nums">{row.overdueInvoices.length} {row.overdueInvoices.length === 1 ? "invoice" : "invoices"} · {inr(row.overdueInvoiceAmount)}</span>
                      </div>
                      <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                        {row.overdueInvoices.map((invoice) => <li key={invoice.id} className="break-words">{invoice.number} · Due {invoice.due ? fmtDate(invoice.due) : "date unavailable"} · {inr(invoice.amount)}</li>)}
                      </ul>
                    </div>
                  )}
                  {row.findings.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {row.findings.map((finding) => (
                        <li key={finding.id} className="min-w-0 rounded-md border p-3">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <span className="min-w-0 break-words text-sm font-medium">{finding.problem}</span>
                            <StatusBadge status={finding.severity} />
                            <StatusBadge status={finding.status} />
                          </div>
                          <p className="mt-1 break-words text-xs text-muted-foreground">Evidence · {finding.evidence}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}
          {(clientWatchlist.unmatchedOverdueInvoiceCount > 0 || clientWatchlist.unmatchedEvidenceFindingCount > 0) && (
            <p role="note" className="border-t px-4 py-3 text-xs text-muted-foreground">
              {clientWatchlist.unmatchedOverdueInvoiceCount > 0 && `${clientWatchlist.unmatchedOverdueInvoiceCount} overdue ${clientWatchlist.unmatchedOverdueInvoiceCount === 1 ? "invoice" : "invoices"} `}
              {clientWatchlist.unmatchedOverdueInvoiceCount > 0 && clientWatchlist.unmatchedEvidenceFindingCount > 0 && "and "}
              {clientWatchlist.unmatchedEvidenceFindingCount > 0 && `${clientWatchlist.unmatchedEvidenceFindingCount} evidence ${clientWatchlist.unmatchedEvidenceFindingCount === 1 ? "finding" : "findings"} `}
              reference client IDs that are not available and were not attributed.
            </p>
          )}
        </Panel>
        <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="min-w-0 md:col-span-2 xl:col-span-3"><DemoTeamWorkloadPanel /></div>
          <Panel className="min-w-0" title="Pending tasks" description="Overdue tasks appear in Needs Attention." action={<Link to="/projects" search={{ view: "pending", tab: "list" }} className="text-xs text-primary">Board</Link>} bodyClass="p-0">
          {pendingTasks.map((t) => (
            <Link key={t.id} to="/projects" search={{ task: t.id }} className="flex items-center gap-2 border-b px-4 py-2.5 transition last:border-0 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{t.title}</p><p className="text-xs text-muted-foreground">{cn(t.clientId)} · {t.assignee}</p></div>
              <span className={t.due && t.due < TODAY ? "shrink-0 text-[11px] font-medium text-destructive" : "shrink-0 text-[11px] text-muted-foreground"}>{t.due ? fmtDate(t.due).slice(0, 6) : "No due date"}</span>
            </Link>
          ))}
          {!pendingTasks.length && <p className="px-4 py-3 text-sm text-muted-foreground">No pending tasks.</p>}
        </Panel>
          <Panel className="min-w-0" title="Upcoming meetings" action={<Link to="/meetings" className="text-xs text-primary">Calendar</Link>} bodyClass="p-0">
          {s.meetings.filter((m) => m.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5).map((m) => (
            <Link key={m.id} to="/meetings" search={{ meeting: m.id }} className="flex items-start gap-3 border-b px-4 py-2.5 transition last:border-0 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <div className="w-10 text-center"><p className="text-[10px] uppercase text-muted-foreground">{new Date(m.date).toLocaleDateString("en-IN", { month: "short" })}</p><p className="text-sm font-semibold">{new Date(m.date).getDate()}</p></div>
              <div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{m.title}</p><p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3 shrink-0" />{m.time} · {m.type}</p></div>
            </Link>
          ))}
          {!s.meetings.some((m) => m.date >= TODAY) && <p className="px-4 py-3 text-sm text-muted-foreground">No upcoming meetings.</p>}
        </Panel>
          <Panel className="min-w-0" title="Recent activity" bodyClass="p-0">
          <Link to="/approvals" search={{ status: "Pending", type: "Creative", client: "evolving-apes" }} className="flex gap-2.5 border-b px-4 py-2.5 transition hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Avatar name="Zoya Khan" /><p className="min-w-0 break-words text-xs"><span className="font-medium">Zoya Khan</span> <span className="text-muted-foreground">submitted 6 creatives for Evolving Apes approval</span> <span className="text-muted-foreground/70">· 2h</span></p></Link>
          <Link to="/approvals" search={{ status: "Approved", type: "Report", client: "roz-health" }} className="flex gap-2.5 border-b px-4 py-2.5 transition hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Avatar name="Kabir Sethi" /><p className="min-w-0 break-words text-xs"><span className="font-medium">Kabir Sethi</span> <span className="text-muted-foreground">approved the October report (ROZ Health)</span> <span className="text-muted-foreground/70">· 1d</span></p></Link>
          <Link to="/projects" search={{ task: "t3" }} className="flex gap-2.5 border-b px-4 py-2.5 transition hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Avatar name="Neha Kulkarni" /><p className="min-w-0 break-words text-xs"><span className="font-medium">Neha Kulkarni</span> <span className="text-muted-foreground">moved “Campaign launch — Black Friday” to Review</span> <span className="text-muted-foreground/70">· 3h</span></p></Link>
          <Link to="/invoices" search={{ status: "Paid", q: "INV-2026-0152" }} className="flex gap-2.5 border-b px-4 py-2.5 transition hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Avatar name="Karthik Iyer" /><p className="min-w-0 break-words text-xs"><span className="font-medium">Karthik Iyer</span> <span className="text-muted-foreground">marked INV-2026-0152 as paid</span> <span className="text-muted-foreground/70">· 6d</span></p></Link>
          <Link to="/clients/$clientId" params={{ clientId: "gut-odos" }} className="flex gap-2.5 px-4 py-2.5 transition hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Avatar name="Arjun Rao" /><p className="min-w-0 break-words text-xs"><span className="font-medium">Arjun Rao</span> <span className="text-muted-foreground">logged a WhatsApp call with The Gut Odos</span> <span className="text-muted-foreground/70">· 2d</span></p></Link>
        </Panel>
      </div>
      </section>
      <p className="mt-6 flex items-center gap-2 text-[11px] text-muted-foreground">All dashboard figures are fictional sample data; the snapshot is dated 21 Nov 2026, and the revenue trend covers 12 monthly points (Dec–Nov).</p>
      <ClientDialog open={addClient} onOpenChange={setAddClient} />
      <TaskDialog open={!!task} onOpenChange={(o) => !o && setTask(false)} defaults={task === "project" ? { title: "Project kickoff", project: "New project" } : {}} />
    </>
  );
}
