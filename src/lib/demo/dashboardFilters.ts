import type { Alert, Client, ClientStatus, Employee, Finding, Invoice, InvoiceStatus, Message, Task, TaskStatus } from "./data";

/** The lowercase "active" filter remains a legacy not-paused view; exact status values match only that status. */
export function matchesClientStatus(status: ClientStatus, filter: string) {
  if (filter === "all") return true;
  if (filter === "active") return status !== "Paused";
  return status === filter;
}

/** Outstanding invoices combine sent and overdue records, matching the overview KPI. */
export function matchesInvoiceStatus(status: InvoiceStatus, filter: string) {
  if (filter === "all") return true;
  if (filter === "Outstanding") return status === "Sent" || status === "Overdue";
  return status === filter;
}

export function filterCriticalAlerts<T extends Pick<Alert, "severity" | "resolved">>(alerts: T[]): T[] {
  return alerts.filter((alert) => !alert.resolved && alert.severity === "critical");
}

export type DemoRecentActivity =
  | { kind: "message"; id: string; at: string; clientId: string; channel: Message["channel"]; actor: string; summary: string }
  | { kind: "alert"; id: string; at: string; title: string; summary: string };

/** Uses only timestamped messages and alerts already present in the Agency demo store. */
export function buildDemoRecentActivity(messages: Message[], alerts: Alert[], limit = 5): DemoRecentActivity[] {
  return [
    ...messages.map((message): DemoRecentActivity => ({
      kind: "message",
      id: message.id,
      at: message.at,
      clientId: message.clientId,
      channel: message.channel,
      actor: message.from,
      summary: message.text,
    })),
    ...alerts.map((alert): DemoRecentActivity => ({
      kind: "alert",
      id: alert.id,
      at: alert.at,
      title: alert.title,
      summary: alert.detail,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

export interface DemoClientWatchlistRow {
  client: Client;
  overdueInvoices: Invoice[];
  overdueInvoiceAmount: number;
  earliestOverdueDue: string | null;
  churnRisk: boolean;
  findings: Finding[];
}

export interface DemoClientWatchlist {
  rows: DemoClientWatchlistRow[];
  unmatchedOverdueInvoiceCount: number;
  unmatchedEvidenceFindingCount: number;
}

const findingSeverityOrder: Finding["severity"][] = ["Critical", "High", "Medium", "Low"];

/** Groups existing Agency demo attention records by exact client ID; it does not calculate a risk score. */
export function buildDemoClientWatchlist(clients: Client[], invoices: Invoice[], findings: Finding[]): DemoClientWatchlist {
  const clientById = new Map(clients.map((client) => [client.id, client]));
  const rowsByClientId = new Map<string, DemoClientWatchlistRow>();

  clients.forEach((client) => {
    const churnRisk = client.status === "Churn risk";
    if (churnRisk) rowsByClientId.set(client.id, {
      client,
      overdueInvoices: [],
      overdueInvoiceAmount: 0,
      earliestOverdueDue: null,
      churnRisk: true,
      findings: [],
    });
  });

  let unmatchedOverdueInvoiceCount = 0;
  invoices.filter((invoice) => invoice.status === "Overdue").forEach((invoice) => {
    const client = clientById.get(invoice.clientId);
    if (!client) {
      unmatchedOverdueInvoiceCount += 1;
      return;
    }

    const row = rowsByClientId.get(client.id) ?? {
      client,
      overdueInvoices: [],
      overdueInvoiceAmount: 0,
      earliestOverdueDue: null,
      churnRisk: client.status === "Churn risk",
      findings: [],
    };
    row.overdueInvoices.push(invoice);
    row.overdueInvoiceAmount += invoice.amount;
    if (invoice.due && (!row.earliestOverdueDue || invoice.due < row.earliestOverdueDue)) row.earliestOverdueDue = invoice.due;
    rowsByClientId.set(client.id, row);
  });

  let unmatchedEvidenceFindingCount = 0;
  findings.filter((finding) => finding.status !== "Resolved" && finding.basis === "Evidence").forEach((finding) => {
    const client = clientById.get(finding.clientId);
    if (!client) {
      unmatchedEvidenceFindingCount += 1;
      return;
    }

    const row = rowsByClientId.get(client.id) ?? {
      client,
      overdueInvoices: [],
      overdueInvoiceAmount: 0,
      earliestOverdueDue: null,
      churnRisk: client.status === "Churn risk",
      findings: [],
    };
    row.findings.push(finding);
    rowsByClientId.set(client.id, row);
  });

  const severityRank = (row: DemoClientWatchlistRow) => Math.min(...row.findings.map((finding) => findingSeverityOrder.indexOf(finding.severity)), findingSeverityOrder.length);
  const rows = [...rowsByClientId.values()];
  rows.forEach((row) => {
    row.overdueInvoices.sort((a, b) => {
      if (!a.due) return b.due ? 1 : 0;
      if (!b.due) return -1;
      return a.due.localeCompare(b.due);
    });
    row.findings.sort((a, b) => findingSeverityOrder.indexOf(a.severity) - findingSeverityOrder.indexOf(b.severity));
  });
  rows.sort((a, b) => {
    const aHasOverdue = a.overdueInvoices.length > 0, bHasOverdue = b.overdueInvoices.length > 0;
    if (aHasOverdue && bHasOverdue) {
      if (!a.earliestOverdueDue && b.earliestOverdueDue) return 1;
      if (a.earliestOverdueDue && !b.earliestOverdueDue) return -1;
      if (a.earliestOverdueDue && b.earliestOverdueDue && a.earliestOverdueDue !== b.earliestOverdueDue) return a.earliestOverdueDue.localeCompare(b.earliestOverdueDue);
    }
    if (aHasOverdue !== bHasOverdue) return aHasOverdue ? -1 : 1;
    if (a.churnRisk !== b.churnRisk) return a.churnRisk ? -1 : 1;
    return severityRank(a) - severityRank(b);
  });

  return { rows, unmatchedOverdueInvoiceCount, unmatchedEvidenceFindingCount };
}

export function filterDemoTasks<T extends Task>(tasks: T[], view: string | undefined, today: string): T[] {
  if (view === "pending" || view === "active-projects") return tasks.filter((t) => t.status !== "Completed");
  if (view === "overdue") return tasks.filter((t) => Boolean(t.due) && t.status !== "Completed" && t.due < today);
  return tasks;
}

export interface DemoTeamWorkloadRow {
  employee: Employee;
  assignedTasks: number;
  statusCounts: Record<TaskStatus, number>;
  overdueTasks: number;
  sharePercent: number;
}

export interface DemoTeamWorkload {
  members: DemoTeamWorkloadRow[];
  totalAssignedTasks: number;
  unmatchedTaskCount: number;
}

const normalizeAssigneeName = (name: string) => (typeof name === "string" ? name.trim().toLocaleLowerCase("en-US") : "");

/** Task-volume summary for Agency OS demo records; ambiguous or unmatched names are never attributed. */
export function aggregateDemoTeamWorkload(employees: Employee[], tasks: Task[], today: string): DemoTeamWorkload {
  const members = employees.map((employee) => ({
    employee,
    assignedTasks: 0,
    statusCounts: { "Not Started": 0, "In Progress": 0, Review: 0, Completed: 0 } as Record<TaskStatus, number>,
    overdueTasks: 0,
    sharePercent: 0,
  }));
  const employeeByName = new Map<string, number | null>();

  members.forEach((member, index) => {
    const key = normalizeAssigneeName(member.employee.name);
    if (!key) return;
    employeeByName.set(key, employeeByName.has(key) ? null : index);
  });

  const overdueTaskIds = new Set(filterDemoTasks(tasks, "overdue", today).map((task) => task.id));
  let unmatchedTaskCount = 0;

  tasks.forEach((task) => {
    const index = employeeByName.get(normalizeAssigneeName(task.assignee));
    if (index === undefined || index === null) {
      unmatchedTaskCount += 1;
      return;
    }

    const member = members[index];
    if (!member) {
      unmatchedTaskCount += 1;
      return;
    }
    member.assignedTasks += 1;
    if (Object.prototype.hasOwnProperty.call(member.statusCounts, task.status)) member.statusCounts[task.status] += 1;
    if (overdueTaskIds.has(task.id)) member.overdueTasks += 1;
  });

  const totalAssignedTasks = members.reduce((total, member) => total + member.assignedTasks, 0);
  members.forEach((member) => {
    member.sharePercent = totalAssignedTasks === 0 ? 0 : Math.round((member.assignedTasks / totalAssignedTasks) * 100);
  });

  return { members, totalAssignedTasks, unmatchedTaskCount };
}

export function activeDemoProjectNames(tasks: Task[]) {
  return Array.from(new Set(tasks.filter((t) => t.status !== "Completed").map((t) => t.project)));
}
