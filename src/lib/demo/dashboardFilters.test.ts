import { describe, expect, it } from "vitest";
import { TODAY, type Finding, type Invoice } from "./data";
import { alerts, clients, employees, findings as demoFindings, invoices, messages, tasks } from "./seed.server";
import { activeDemoProjectNames, aggregateDemoTeamWorkload, buildDemoClientWatchlist, buildDemoRecentActivity, filterCriticalAlerts, filterDemoTasks, matchesClientStatus, matchesInvoiceStatus } from "./dashboardFilters";

const watchlistInvoice = (id: string, clientId: string, status: Invoice["status"], amount = 100, due = "2026-11-20"): Invoice => ({
  ...invoices[0]!, id, clientId, status, amount, due,
});

const watchlistFinding = (id: string, clientId: string, patch: Partial<Finding> = {}): Finding => ({
  ...demoFindings[0]!, id, clientId, status: "Open", basis: "Evidence", severity: "High", ...patch,
});
const allActiveClients = clients.map((client) => ({ ...client, status: "Active" as const }));

describe("Agency dashboard drill-down filters", () => {
  it("the legacy lowercase active filter keeps the not-paused client view", () => {
    expect(clients.filter((c) => matchesClientStatus(c.status, "active"))).toHaveLength(5);
  });
  it("the exact Active filter includes only Active clients", () => {
    const rows = clients.filter((c) => matchesClientStatus(c.status, "Active"));
    expect(rows.every((c) => c.status === "Active")).toBe(true);
    expect(rows.map((c) => c.id)).toEqual(clients.filter((c) => c.status === "Active").map((c) => c.id));
  });
  it("Overdue tasks ignores missing dates and excludes only Completed status", () => {
    const missingDate = { ...tasks[0]!, id: "missing-date", due: "" };
    const cancelled = { ...tasks[0]!, id: "cancelled-overdue", status: "Cancelled" as (typeof tasks)[number]["status"], due: "2026-11-20" };
    // Includes new agency deliverable tasks that are overdue (td4 has due 2026-11-19)
    expect(filterDemoTasks([...tasks, missingDate, cancelled], "overdue", TODAY).map((t) => t.id)).toEqual(["t5", "t7", "td4", "cancelled-overdue"]);
  });
  it("critical alerts excludes resolved alerts and other severities", () => {
    expect(filterCriticalAlerts(alerts).map((a) => a.id)).toEqual(alerts.filter((a) => a.severity === "critical" && !a.resolved).map((a) => a.id));
  });
  it("builds recent activity from existing messages and alerts in timestamp order", () => {
    const activity = buildDemoRecentActivity(messages, alerts, 3);

    expect(activity.map((item) => item.id)).toEqual(["al1", "ms1", "al2"]);
    expect(activity[1]).toMatchObject({ kind: "message", clientId: "evolving-apes", actor: "Rohan Mehta" });
    expect(buildDemoRecentActivity([], [], 3)).toEqual([]);
  });
  it("Overdue invoice filtering excludes Sent invoices", () => {
    const rows = invoices.filter((i) => matchesInvoiceStatus(i.status, "Overdue"));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((i) => i.status === "Overdue")).toBe(true);
  });
  it("the legacy task-derived project list remains unchanged", () => {
    // Includes "Agency deliverable" as a new project for agency deliverables
    expect(activeDemoProjectNames(tasks)).toHaveLength(7);
  });
  it("Outstanding payments opens sent and overdue invoices totalling ₹2,41,900", () => {
    const rows = invoices.filter((i) => matchesInvoiceStatus(i.status, "Outstanding"));
    expect(rows).toHaveLength(3);
    expect(rows.reduce((sum, i) => sum + i.amount, 0)).toBe(241900);
  });

  it("matches assignments to employees by normalized assignee name only", () => {
    const neha = employees.filter((employee) => employee.name === "Neha Kulkarni");
    const workload = aggregateDemoTeamWorkload(neha, [
      { ...tasks[0]!, assignee: "  nEha Kulkarni  " },
      { ...tasks[1]!, id: "unmatched", assignee: "Unknown Employee" },
    ], TODAY);

    expect(workload.members[0]!.assignedTasks).toBe(1);
    expect(workload.unmatchedTaskCount).toBe(1);
  });

  it("keeps all four exact task statuses separate", () => {
    const workload = aggregateDemoTeamWorkload(employees.filter((employee) => employee.name === "Neha Kulkarni"), [
      { ...tasks[0]!, status: "Not Started" },
      { ...tasks[0]!, id: "in-progress", status: "In Progress" },
      { ...tasks[0]!, id: "review", status: "Review" },
      { ...tasks[0]!, id: "completed", status: "Completed" },
    ], TODAY);

    expect(workload.members[0]!.statusCounts).toEqual({ "Not Started": 1, "In Progress": 1, Review: 1, Completed: 1 });
  });

  it("uses the dashboard snapshot for overdue counts and keeps overdue work in its status bucket", () => {
    const workload = aggregateDemoTeamWorkload(employees.filter((employee) => employee.name === "Neha Kulkarni"), [
      { ...tasks[0]!, due: "2026-11-20", status: "In Progress" },
      { ...tasks[0]!, id: "due-today", due: TODAY, status: "Review" },
      { ...tasks[0]!, id: "completed-overdue", due: "2026-11-20", status: "Completed" },
      { ...tasks[0]!, id: "missing-due", due: "", status: "Not Started" },
    ], TODAY);

    expect(workload.members[0]!.overdueTasks).toBe(1);
    expect(workload.members[0]!.statusCounts["In Progress"]).toBe(1);
    expect(workload.members[0]!.statusCounts.Completed).toBe(1);
  });

  it("includes employees with no tasks and assigns zero workload share safely", () => {
    const workload = aggregateDemoTeamWorkload(employees.slice(0, 2), [], TODAY);

    expect(workload.members).toHaveLength(2);
    expect(workload.members.every((member) => member.assignedTasks === 0 && member.sharePercent === 0)).toBe(true);
    expect(workload.totalAssignedTasks).toBe(0);
    expect(workload.unmatchedTaskCount).toBe(0);
  });

  it("handles no employees without division by zero and leaves tasks unattributed", () => {
    const workload = aggregateDemoTeamWorkload([], [tasks[0]!], TODAY);

    expect(workload.members).toEqual([]);
    expect(workload.totalAssignedTasks).toBe(0);
    expect(workload.unmatchedTaskCount).toBe(1);
  });

  it("calculates each employee's share of matched assigned task volume", () => {
    const neha = employees.find((employee) => employee.name === "Neha Kulkarni")!;
    const zoya = employees.find((employee) => employee.name === "Zoya Khan")!;
    const workload = aggregateDemoTeamWorkload([neha, zoya], [
      { ...tasks[0]!, assignee: neha.name },
      { ...tasks[1]!, assignee: neha.name },
      { ...tasks[2]!, assignee: zoya.name },
    ], TODAY);

    expect(workload.totalAssignedTasks).toBe(3);
    expect(workload.members.map((member) => member.sharePercent)).toEqual([67, 33]);
  });

  it("does not attribute tasks when employee names are ambiguous", () => {
    const duplicateName = { ...employees[0]!, id: "duplicate", name: employees[0]!.name.toUpperCase() };
    const workload = aggregateDemoTeamWorkload([employees[0]!, duplicateName], [tasks[0]!], TODAY);

    expect(workload.members.every((member) => member.assignedTasks === 0)).toBe(true);
    expect(workload.unmatchedTaskCount).toBe(1);
  });

  it("includes only exact Overdue invoices and matches them by clientId", () => {
    const rows = buildDemoClientWatchlist(allActiveClients, [watchlistInvoice("due", "gut-odos", "Overdue")], []).rows;
    expect(rows).toHaveLength(1);
    expect(rows[0]!.client.id).toBe("gut-odos");
    expect(rows[0]!.overdueInvoices).toHaveLength(1);
  });

  it("excludes Sent, Paid, Draft and Cancelled invoices", () => {
    const nonOverdue = (["Sent", "Paid", "Draft", "Cancelled"] as const).map((status) => watchlistInvoice(status, "gut-odos", status));
    expect(buildDemoClientWatchlist(allActiveClients, nonOverdue, []).rows).toEqual([]);
  });

  it("does not infer invoice ownership from names and reports unmatched overdue invoices", () => {
    const result = buildDemoClientWatchlist(allActiveClients, [watchlistInvoice("unknown", "Evolving Apes", "Overdue")], []);
    expect(result.rows).toEqual([]);
    expect(result.unmatchedOverdueInvoiceCount).toBe(1);
  });

  it("groups multiple overdue invoices and calculates count, amount and oldest due date", () => {
    const result = buildDemoClientWatchlist(clients, [
      watchlistInvoice("later", "gut-odos", "Overdue", 250, "2026-11-20"),
      watchlistInvoice("earlier", "gut-odos", "Overdue", 750, "2026-11-10"),
    ], []);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]!.overdueInvoices).toHaveLength(2);
    expect(result.rows[0]!.overdueInvoiceAmount).toBe(1000);
    expect(result.rows[0]!.earliestOverdueDue).toBe("2026-11-10");
    expect(result.rows[0]!.overdueInvoices.map((invoice) => invoice.id)).toEqual(["earlier", "later"]);
  });

  it("includes only exact Churn risk status as a standalone status reason", () => {
    const result = buildDemoClientWatchlist(clients, [], []);
    expect(result.rows.map((row) => row.client.id)).toEqual(["gut-odos"]);
    expect(result.rows[0]!.churnRisk).toBe(true);
  });

  it("does not include Paused or Onboarding clients solely by status", () => {
    const rows = buildDemoClientWatchlist(clients.map((client) => ({
      ...client,
      status: client.id === "gut-odos" ? "Active" as const : client.id === "kaveri-naturals" ? "Onboarding" as const : "Paused" as const,
    })), [], []).rows;
    expect(rows).toEqual([]);
  });

  it("includes unresolved Evidence findings with Open and In progress statuses", () => {
    const result = buildDemoClientWatchlist(allActiveClients, [], [
      watchlistFinding("open", "evolving-apes", { status: "Open" }),
      watchlistFinding("progress", "roz-health", { status: "In progress", severity: "Critical" }),
    ]);
    expect(result.rows.map((row) => row.client.id)).toEqual(["roz-health", "evolving-apes"]);
    expect(result.rows.every((row) => row.findings.length === 1)).toBe(true);
  });

  it("excludes Hypothesis findings from verified watchlist concerns", () => {
    const result = buildDemoClientWatchlist(allActiveClients, [], [watchlistFinding("hypothesis", "evolving-apes", { basis: "Hypothesis" })]);
    expect(result.rows).toEqual([]);
    expect(result.unmatchedEvidenceFindingCount).toBe(0);
  });

  it("excludes Resolved Evidence findings", () => {
    expect(buildDemoClientWatchlist(allActiveClients, [], [watchlistFinding("resolved", "evolving-apes", { status: "Resolved" })]).rows).toEqual([]);
  });

  it("groups invoice, churn and finding reasons into one client row", () => {
    const result = buildDemoClientWatchlist(clients, [watchlistInvoice("due", "gut-odos", "Overdue", 500)], [watchlistFinding("finding", "gut-odos")]);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({ churnRisk: true, overdueInvoiceAmount: 500 });
    expect(result.rows[0]!.overdueInvoices).toHaveLength(1);
    expect(result.rows[0]!.findings.map((finding) => finding.id)).toEqual(["finding"]);
  });

  it("orders overdue clients by oldest due date before other attention categories", () => {
    const result = buildDemoClientWatchlist(clients, [
      watchlistInvoice("newer", "gut-odos", "Overdue", 100, "2026-11-18"),
      watchlistInvoice("older", "aora-spectrum", "Overdue", 100, "2026-11-09"),
    ], [watchlistFinding("finding", "evolving-apes")]);
    expect(result.rows.map((row) => row.client.id)).toEqual(["aora-spectrum", "gut-odos", "evolving-apes"]);
  });

  it("places clients with Churn risk before findings-only clients", () => {
    const result = buildDemoClientWatchlist(clients, [], [watchlistFinding("finding", "evolving-apes")]);
    expect(result.rows.map((row) => row.client.id)).toEqual(["gut-odos", "evolving-apes"]);
  });

  it("orders findings-only clients by the existing severity order", () => {
    const result = buildDemoClientWatchlist(allActiveClients, [], [
      watchlistFinding("medium", "evolving-apes", { severity: "Medium" }),
      watchlistFinding("critical", "roz-health", { severity: "Critical" }),
    ]);
    expect(result.rows.map((row) => row.client.id)).toEqual(["roz-health", "evolving-apes"]);
  });

  it("orders findings within each client by the existing severity order", () => {
    const result = buildDemoClientWatchlist(allActiveClients, [], [
      watchlistFinding("medium", "evolving-apes", { severity: "Medium" }),
      watchlistFinding("critical", "evolving-apes", { severity: "Critical" }),
    ]);
    expect(result.rows[0]!.findings.map((finding) => finding.severity)).toEqual(["Critical", "Medium"]);
  });

  it("reports unmatched Evidence findings without attributing them to a client", () => {
    const result = buildDemoClientWatchlist(allActiveClients, [], [watchlistFinding("orphan", "missing-client")]);
    expect(result.rows).toEqual([]);
    expect(result.unmatchedEvidenceFindingCount).toBe(1);
  });

  it("returns no watchlist rows when there are no client records", () => {
    const result = buildDemoClientWatchlist([], [], []);
    expect(result.rows).toEqual([]);
    expect(result.unmatchedOverdueInvoiceCount).toBe(0);
    expect(result.unmatchedEvidenceFindingCount).toBe(0);
  });

  it("returns no qualifying clients when clients have no supported attention reasons", () => {
    expect(buildDemoClientWatchlist(allActiveClients, [], []).rows).toEqual([]);
  });

  it("keeps other attention reasons when there are no overdue invoices", () => {
    const result = buildDemoClientWatchlist(clients, [], [watchlistFinding("finding", "evolving-apes")]);
    expect(result.rows.map((row) => row.client.id)).toEqual(["gut-odos", "evolving-apes"]);
    expect(result.rows.every((row) => row.overdueInvoices.length === 0)).toBe(true);
  });
});
