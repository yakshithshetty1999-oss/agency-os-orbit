import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Activity, AlertTriangle, CalendarClock, CheckCircle2, ClipboardCheck, FileText, FolderOpen, ListPlus, Plug, Plus, Receipt, TrendingUp, Users, Wallet } from "lucide-react";
import { DemoBadge, Kpi, Panel, StatusBadge, ClientDot, Avatar, EmptyState } from "@/components/app/ui-bits";
import { MultiChart } from "@/components/app/charts";
import { ClientDialog, TaskDialog } from "@/components/app/forms";
import { Button } from "@/components/ui/button";
import { DemoTeamWorkloadPanel } from "@/components/app/DemoTeamWorkloadPanel";
import { useDemo, uid } from "@/lib/demo/store";
import { revenueTrend, TODAY } from "@/lib/demo/data";
import { buildDemoClientWatchlist, buildDemoRecentActivity, filterCriticalAlerts, filterDemoTasks } from "@/lib/demo/dashboardFilters";
import { inr, fmtRoas, roas, fmtDate } from "@/lib/format";
import { getProfileFirstName, resolveProfileName } from "@/lib/profileIdentity";
import { seo } from "@/lib/seo";
import { useSessionUser } from "@/components/agency-assistant/useAgencyAI";

export const Route = createFileRoute("/")({
  head: () => seo("Agency Overview", "Your agency command centre: clients, ad spend, revenue, ROAS, approvals and tasks at a glance."),
  component: AgencyHome,
});

function AgencyHome() {
  return <Overview />;
}

function Overview() {
  const s = useDemo();
  const { user } = useSessionUser();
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
  const profileName = resolveProfileName(user?.user_metadata?.["display_name"], user?.user_metadata?.["full_name"], user?.user_metadata?.["name"], user?.email?.split("@")[0], s.employees[0]?.name);
  const firstName = getProfileFirstName(profileName);
  const snapshotDate = new Date(`${TODAY}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const reportPeriod = `Demo snapshot as of ${snapshotDate}`;
  const active = s.clients.filter((c) => c.status !== "Paused");
  const activeClients = s.clients.filter((c) => c.status === "Active");
  const spend = s.clients.reduce((a, c) => a + c.spend, 0);
  const rev = s.clients.reduce((a, c) => a + c.revenue, 0);
  const retainers = active.reduce((a, c) => a + c.retainer, 0);
  const outstanding = s.invoices.filter((i) => i.status === "Sent" || i.status === "Overdue").reduce((a, i) => a + i.amount, 0);
  const overdue = filterDemoTasks(s.tasks, "overdue", TODAY);
  const pendingApprovals = s.approvals.filter((a) => a.status === "Pending");
  const overdueInvoices = s.invoices.filter((i) => i.status === "Overdue").sort((a, b) => a.due.localeCompare(b.due));
  const overdueInvoiceTotal = overdueInvoices.reduce((total, invoice) => total + invoice.amount, 0);
  const criticalAlerts = filterCriticalAlerts(s.alerts);
  const clientWatchlist = buildDemoClientWatchlist(s.clients, s.invoices, s.findings);
  const attentionCount = overdue.length + pendingApprovals.length + overdueInvoices.length + criticalAlerts.length;
  const pendingTaskCount = filterDemoTasks(s.tasks, "pending", TODAY).length;
  const upcomingMeetings = s.meetings.filter((meeting) => meeting.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date));
  const recentActivity = buildDemoRecentActivity(s.messages, s.alerts);
  const clientName = (id?: string) => s.clients.find((c) => c.id === id)?.name ?? "Client unavailable";
  const reportClient = s.clients[0];

  const genReport = () => {
    if (!reportClient) {
      toast.error("Add a client before generating a demo report");
      return;
    }
    s.update("reports", (reports) => [{ id: uid("r"), clientId: reportClient.id, type: "Weekly performance", period: reportPeriod, created: TODAY, status: "Draft", comments: [] }, ...reports]);
    toast.success(`Demo report draft created for ${reportClient.name}`, { action: { label: "Open", onClick: () => nav({ to: "/reports" }) } });
  };

  return (
    <>
      <header className="mb-5 flex min-w-0 flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="ds-page-title min-w-0 break-words font-semibold tracking-tight">{greeting}, {firstName}</h1>
            <DemoBadge />
          </div>
          <p className="mt-1 break-words text-sm text-muted-foreground">Agency command centre · {reportPeriod} · Historical seeded demo data, not live reporting.</p>
        </div>
        <Button size="sm" onClick={genReport} disabled={!reportClient}><FileText className="size-3.5" />Generate report</Button>
      </header>
      <div className="mb-6 grid min-w-0 grid-cols-2 gap-2 md:flex md:flex-wrap">
        <Button className="h-auto min-h-10 min-w-0 justify-start whitespace-normal px-2 py-2 text-left" size="sm" onClick={() => setAddClient(true)}><Plus className="size-3.5 shrink-0" />Add new client</Button>
        <Button className="h-auto min-h-10 min-w-0 justify-start whitespace-normal px-2 py-2 text-left" size="sm" variant="outline" onClick={() => setTask("project")}><FolderOpen className="size-3.5 shrink-0" />Create project</Button>
        <Button className="h-auto min-h-10 min-w-0 justify-start whitespace-normal px-2 py-2 text-left" size="sm" variant="outline" asChild><Link to="/integrations"><Plug className="size-3.5 shrink-0" />Connect ad account</Link></Button>
        <Button className="h-auto min-h-10 min-w-0 justify-start whitespace-normal px-2 py-2 text-left" size="sm" variant="outline" onClick={() => setTask("task")}><ListPlus className="size-3.5 shrink-0" />Create task</Button>
      </div>
      <section aria-labelledby="needs-attention-heading" className="mb-6">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 id="needs-attention-heading" className="ds-section-title font-semibold">Needs Attention</h2>
          <span className="text-xs text-muted-foreground">Agency demo snapshot</span>
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-3 min-[24rem]:grid-cols-2 xl:grid-cols-4">
          <Kpi className="dashboard-kpi border-l-4 border-l-destructive" icon={ClipboardCheck} iconClassName="text-destructive" label="Overdue Tasks" value={String(overdue.length)} hint="Due before this demo snapshot" to="/projects" search={{ view: "overdue", tab: "list" }} />
          <Kpi className="dashboard-kpi border-l-4 border-l-warning" icon={CheckCircle2} iconClassName="text-warning" label="Pending Approvals" value={String(pendingApprovals.length)} hint="Status exactly Pending" to="/approvals" search={{ status: "Pending" }} />
          <Kpi className="dashboard-kpi border-l-4 border-l-orange-500" icon={Receipt} iconClassName="text-orange-600" label="Overdue Invoices" value={String(overdueInvoices.length)} hint={`${inr(overdueInvoiceTotal, { compact: true })} overdue demo balance`} hintClassName="whitespace-normal" to="/invoices" search={{ status: "Overdue" }} />
          <Kpi className="dashboard-kpi border-l-4 border-l-destructive" icon={AlertTriangle} iconClassName="text-destructive" label="Critical Alerts" value={String(criticalAlerts.length)} hint="Unresolved critical severity" to="/alerts" />
        </div>
        {attentionCount === 0 && (
          <p role="status" className="mt-3 rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">
            No action items are recorded in this demo snapshot.
          </p>
        )}
      </section>

      <section aria-labelledby="agency-performance-heading" className="mt-8">
        <div className="mb-3">
          <h2 id="agency-performance-heading" className="ds-section-title font-semibold">Agency Performance</h2>
          <p className="mt-1 text-sm text-muted-foreground">Nominal retainers, client advertising performance and demo invoice statuses are separate measures; none represents verified cash income.</p>
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-3 min-[24rem]:grid-cols-2 xl:grid-cols-4">
          <Kpi className="dashboard-kpi" icon={Wallet} label="Monthly Retainers (Demo)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(retainers, { compact: true })} hint="Nominal monthly value · non-paused clients" to="/revenue" />
          <Kpi className="dashboard-kpi" icon={TrendingUp} label="Client Ad Spend (Demo Snapshot)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(spend, { compact: true })} hint="Seeded client spend · no date filter" to="/performance" />
          <Kpi className="dashboard-kpi" icon={Activity} label="Average ROAS" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={fmtRoas(roas(rev, spend))} hint="Client-attributed revenue ÷ ad spend" hintClassName="whitespace-normal" tag="Calculated" to="/performance" />
          <Kpi className="dashboard-kpi" icon={Receipt} label="Outstanding Payments (Demo)" labelClassName="min-w-0 whitespace-normal break-words leading-tight" value={inr(outstanding, { compact: true })} hint="Sent + Overdue invoice status balance" hintClassName="whitespace-normal" to="/invoices" search={{ status: "Outstanding" }} />
        </div>
        <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <Panel className="min-w-0" title="Sample Monthly Revenue vs Expenses" description="Seeded demo values; not derived from reconciled invoices or expense records. Month labels do not include years.">
            <Link to="/revenue" aria-label="Open sample revenue and expense trend details" className="block min-w-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <MultiChart data={revenueTrend} x="month" money ariaSummary="Sample chart comparing seeded demo revenue and expenses across 12 monthly points. Month labels do not include years; values are not derived from reconciled transactions." series={[{ key: "revenue", label: "Sample revenue", type: "area" }, { key: "expenses", label: "Sample expenses", type: "line" }]} />
            </Link>
          </Panel>
          <Panel className="min-w-0" title="Client Performance (Demo)" description="Client ad spend, platform-attributed revenue and calculated ROAS. Reporting dates are not stored." bodyClass="p-0">
            <p id="client-performance-scroll-help" className="px-4 pt-3 text-xs text-muted-foreground">Scroll horizontally to see all client performance columns. Keyboard users can focus this region and use the arrow keys to scroll.</p>
            <div role="region" aria-label="Client performance table" aria-describedby="client-performance-scroll-help" tabIndex={0} className="overflow-x-auto rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="text-xs text-muted-foreground"><tr className="border-b">{["Client", "Status", "Client ad spend", "Platform revenue", "ROAS", "Retainer", "Manager"].map((heading) => <th key={heading} scope="col" className="px-4 py-2 text-left font-medium">{heading}</th>)}</tr></thead>
                <tbody>{s.clients.length ? s.clients.map((client) => (
                  <tr key={client.id} className="relative border-b transition last:border-0 hover:bg-secondary/50">
                    <th scope="row" className="px-4 py-2.5 text-left font-medium"><Link to="/clients/$clientId" params={{ clientId: client.id }} className="flex items-center gap-2 after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none"><ClientDot color={client.color} name={client.name} />{client.name}</Link></th>
                    <td className="px-4"><StatusBadge status={client.status} /></td>
                    <td className="px-4 tabular-nums">{inr(client.spend)}</td><td className="px-4 tabular-nums">{inr(client.revenue)}</td>
                    <td className="px-4 font-medium tabular-nums">{fmtRoas(roas(client.revenue, client.spend))}</td>
                    <td className="px-4 tabular-nums">{inr(client.retainer)}</td><td className="px-4 text-muted-foreground">{client.manager}</td>
                  </tr>
                )) : <tr><td colSpan={7} className="p-4"><EmptyState title="No client performance records available." hint="Client ad spend, platform revenue and ROAS appear here when client records are available." /></td></tr>}</tbody>
              </table>
            </div>
          </Panel>
        </div>
      </section>

      <section aria-labelledby="operations-heading" className="mt-8">
        <div className="mb-3"><h2 id="operations-heading" className="ds-section-title font-semibold">Operations &amp; Delivery</h2></div>
        <div className="grid min-w-0 grid-cols-1 gap-3 min-[24rem]:grid-cols-2 xl:grid-cols-4">
          <Kpi className="dashboard-kpi" icon={Users} label="Active Clients" value={String(activeClients.length)} hint="Status exactly Active" to="/clients" search={{ status: "Active" }} />
          <Kpi className="dashboard-kpi" icon={FolderOpen} label="Active Projects" value="Not tracked" hint="No standalone project records in Agency OS demo data" hintClassName="whitespace-normal" to="/projects" />
          <Kpi className="dashboard-kpi" icon={ClipboardCheck} label="Pending Tasks" value={String(pendingTaskCount)} hint="Tasks not marked Completed · demo" to="/projects" search={{ view: "pending", tab: "list" }} />
          <Kpi className="dashboard-kpi" icon={CalendarClock} label="Upcoming Meetings" value={String(upcomingMeetings.length)} hint={upcomingMeetings[0] ? `Next: ${upcomingMeetings[0].title} · ${fmtDate(upcomingMeetings[0].date)} ${upcomingMeetings[0].time}` : "No upcoming meetings in this demo snapshot"} hintClassName="line-clamp-2 whitespace-normal" to="/meetings" />
        </div>
        <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <DemoTeamWorkloadPanel />
          <Panel className="min-w-0" title="Client Watchlist (Demo)" description="Only overdue invoices, exact Churn risk status and unresolved Evidence findings are included." bodyClass="p-0">
            {s.clients.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">No client records available.</p>
            ) : clientWatchlist.rows.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">No clients require follow-up in this demo snapshot.</p>
            ) : (
              <div className="divide-y">
                {clientWatchlist.rows.map((row) => (
                  <article key={row.client.id} className="min-w-0 p-4">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <ClientDot color={row.client.color} name={row.client.name} />
                      <Link to="/clients/$clientId" params={{ clientId: row.client.id }} className="break-words font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{row.client.name}</Link>
                      {row.churnRisk && <StatusBadge status="Churn risk" />}
                    </div>
                    {row.overdueInvoices.length > 0 && (
                      <div className="mt-3 min-w-0 rounded-md bg-secondary/50 p-3">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <StatusBadge status="Overdue" />
                          <span className="font-medium tabular-nums">{row.overdueInvoices.length} {row.overdueInvoices.length === 1 ? "invoice" : "invoices"} · {inr(row.overdueInvoiceAmount)}</span>
                          <Link to="/invoices" search={{ status: "Overdue", q: row.client.name }} className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">View invoices</Link>
                        </div>
                        <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                          {row.overdueInvoices.map((invoice) => <li key={invoice.id} className="break-words"><Link to="/invoices" search={{ status: "Overdue", q: invoice.number }} className="hover:text-primary hover:underline">{invoice.number}</Link> · Due {invoice.due ? fmtDate(invoice.due) : "date unavailable"} · {inr(invoice.amount)}</li>)}
                        </ul>
                      </div>
                    )}
                    {row.findings.length > 0 && (
                      <ul className="mt-3 space-y-2">
                        {row.findings.map((finding) => (
                          <li key={finding.id} className="min-w-0 rounded-md border p-3">
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                              <Link to="/audit" className="min-w-0 break-words text-sm font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{finding.problem}</Link>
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
                reference unavailable client IDs and were not attributed.
              </p>
            )}
          </Panel>
          <Panel className="min-w-0" title="Recent Activity" description="Timestamped demo messages and alert records; no separate activity log is available." bodyClass="p-0">
            {recentActivity.length ? recentActivity.map((item) => {
              const activityDate = new Date(item.at);
              const timestamp = Number.isNaN(activityDate.getTime()) ? "Time unavailable" : activityDate.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
              const content = item.kind === "message" ? (
                <>
                  <Avatar name={item.actor} />
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium">{item.actor} · {item.channel} · {clientName(item.clientId)}</p>
                    <p className="mt-0.5 line-clamp-2 break-words text-xs text-muted-foreground">{item.summary}</p>
                    <time dateTime={item.at} className="mt-1 block text-[11px] text-muted-foreground/80">{timestamp}</time>
                  </div>
                </>
              ) : (
                <>
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium">{item.title}</p>
                    <p className="mt-0.5 line-clamp-2 break-words text-xs text-muted-foreground">{item.summary}</p>
                    <time dateTime={item.at} className="mt-1 block text-[11px] text-muted-foreground/80">{timestamp}</time>
                  </div>
                </>
              );
              return item.kind === "message" ? (
                <Link key={`message-${item.id}`} to="/communication" className="flex min-w-0 items-start gap-2.5 border-b px-4 py-3 last:border-0 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{content}</Link>
              ) : (
                <Link key={`alert-${item.id}`} to="/alerts" search={{ alert: item.id }} className="flex min-w-0 items-start gap-2.5 border-b px-4 py-3 last:border-0 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{content}</Link>
              );
            }) : <div className="p-4"><EmptyState title="No recent activity records." hint="No timestamped demo messages or alerts are available in this snapshot." /></div>}
          </Panel>
        </div>
      </section>
      <p className="mt-6 flex items-center gap-2 text-[11px] text-muted-foreground">All dashboard figures are seeded demo data from the historical Agency snapshot. Trend month labels do not identify a year.</p>
      <ClientDialog open={addClient} onOpenChange={setAddClient} />
      <TaskDialog open={!!task} onOpenChange={(o) => !o && setTask(false)} defaults={task === "project" ? { title: "Project kickoff", project: "New project" } : {}} />
    </>
  );
}
