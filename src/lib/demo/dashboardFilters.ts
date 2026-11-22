import type { ClientStatus, InvoiceStatus, Task } from "./data";

/** Dashboard "Active clients" includes every client not paused, matching the overview KPI. */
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

export function filterDemoTasks<T extends Task>(tasks: T[], view: string | undefined, today: string): T[] {
  if (view === "pending" || view === "active-projects") return tasks.filter((t) => t.status !== "Completed");
  if (view === "overdue") return tasks.filter((t) => t.status !== "Completed" && t.due < today);
  return tasks;
}

export function activeDemoProjectNames(tasks: Task[]) {
  return Array.from(new Set(tasks.filter((t) => t.status !== "Completed").map((t) => t.project)));
}
