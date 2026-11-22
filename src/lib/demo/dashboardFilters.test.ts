import { describe, expect, it } from "vitest";
import { clients, invoices, tasks, TODAY } from "./data";
import { activeDemoProjectNames, filterDemoTasks, matchesClientStatus, matchesInvoiceStatus } from "./dashboardFilters";

describe("Agency dashboard drill-down filters", () => {
  it("Active clients opens all five non-paused clients", () => {
    expect(clients.filter((c) => matchesClientStatus(c.status, "active"))).toHaveLength(5);
  });
  it("Overdue tasks opens exactly the two overdue records", () => {
    expect(filterDemoTasks(tasks, "overdue", TODAY).map((t) => t.id)).toEqual(["t5", "t7"]);
  });
  it("Active projects opens the same six projects counted on the dashboard", () => {
    expect(activeDemoProjectNames(tasks)).toHaveLength(6);
  });
  it("Outstanding payments opens sent and overdue invoices totalling ₹2,41,900", () => {
    const rows = invoices.filter((i) => matchesInvoiceStatus(i.status, "Outstanding"));
    expect(rows).toHaveLength(3);
    expect(rows.reduce((sum, i) => sum + i.amount, 0)).toBe(241900);
  });
});
