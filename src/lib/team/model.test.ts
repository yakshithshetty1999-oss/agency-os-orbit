import { describe, expect, it } from "vitest";
import {
  isMilestoneStatus,
  isOverdue,
  isProjectPriority,
  milestoneDoneFromStatus,
  milestoneStatusUpdate,
  milestoneStatusFromValues,
  nextStatuses,
  parseMentions,
  personalStats,
  projectsForFilters,
  tasksForView,
  todaysPriorities,
  workload,
  type Task,
} from "./model";
const t = (o: Partial<Task>): Task => ({ id: Math.random().toString(), status: "To Do", approval_status: "Not submitted", assignee_id: "a", reviewer_id: "r", created_by: "m", deadline: null, start_date: null, completed_at: null, priority: "Medium", estimate_hours: 0, project_id: null, version: 0, ...o });
describe("task workflow", () => {
  it("assignee can't approve their own work", () => expect(nextStatuses(t({ status: "Review" }), { isAssignee: true, isReviewer: false, isManager: false })).not.toContain("Approved"));
  it("reviewer can approve or request revision", () => expect(nextStatuses(t({ status: "Review" }), { isAssignee: false, isReviewer: true, isManager: false })).toEqual(expect.arrayContaining(["Approved", "Revision Required"])));
  it("tasks with a reviewer go to Review, not straight to Completed", () => expect(nextStatuses(t({ status: "In Progress" }), { isAssignee: true, isReviewer: false, isManager: false })).toContain("Review"));
  it("only managers cancel", () => expect(nextStatuses(t({}), { isAssignee: true, isReviewer: false, isManager: false })).not.toContain("Cancelled"));
});
describe("project and milestone rules", () => {
  it("uses the existing task priority choices for projects", () => {
    expect(isProjectPriority("Low")).toBe(true);
    expect(isProjectPriority("Medium")).toBe(true);
    expect(isProjectPriority("High")).toBe(true);
    expect(isProjectPriority("Urgent")).toBe(true);
    expect(isProjectPriority("Critical")).toBe(false);
  });
  it("filters projects by priority and inclusive start-date range", () => {
    const projects = [
      { id: "in-range", status: "Active", priority: "High", start_date: "2026-03-01" },
      { id: "before", status: "Active", priority: "High", start_date: "2026-02-28" },
      { id: "after", status: "Active", priority: "High", start_date: "2026-04-01" },
      { id: "no-date", status: "Active", priority: "High", start_date: null },
      { id: "low", status: "Planning", priority: "Low", start_date: "2026-03-15" },
    ];

    expect(
      projectsForFilters(projects, {
        priority: "High",
        startDateFrom: "2026-03-01",
        startDateTo: "2026-03-31",
      }).map((project) => project.id),
    ).toEqual(["in-range"]);
  });
  it("preserves existing status filtering alongside project filters", () => {
    const projects = [
      { id: "active", status: "Active", priority: "Medium", start_date: "2026-03-01" },
      { id: "delivered", status: "Delivered", priority: "Medium", start_date: "2026-03-01" },
    ];

    expect(
      projectsForFilters(projects, { status: "active", priority: "Medium" }).map(
        (project) => project.id,
      ),
    ).toEqual(["active"]);
  });
  it("accepts only the supported milestone statuses", () => {
    expect(isMilestoneStatus("Not Started")).toBe(true);
    expect(isMilestoneStatus("In Progress")).toBe(true);
    expect(isMilestoneStatus("Completed")).toBe(true);
    expect(isMilestoneStatus("Blocked")).toBe(false);
  });
  it("uses done as a fallback for older milestone rows without status", () => {
    expect(milestoneStatusFromValues(undefined, true)).toBe("Completed");
    expect(milestoneStatusFromValues(null, false)).toBe("Not Started");
  });
  it("preserves In Progress and synchronizes the done indicator from status", () => {
    expect(milestoneStatusFromValues("In Progress", false)).toBe("In Progress");
    expect(milestoneDoneFromStatus("Not Started")).toBe(false);
    expect(milestoneDoneFromStatus("In Progress")).toBe(false);
    expect(milestoneDoneFromStatus("Completed")).toBe(true);
  });
  it("sends status-only milestone changes for database trigger synchronization", () => {
    expect(milestoneStatusUpdate("Completed")).toEqual({ status: "Completed" });
  });
});
describe("metrics", () => {
  it("overdue only when open and past deadline", () => { expect(isOverdue(t({ deadline: "2026-11-20" }), "2026-11-22")).toBe(true); expect(isOverdue(t({ deadline: "2026-11-20", status: "Completed" }), "2026-11-22")).toBe(false); });
  it("priorities put overdue first", () => expect(todaysPriorities([t({ id: "x", priority: "Urgent" }), t({ id: "o", deadline: "2026-11-01" })], "2026-11-22")[0]?.id).toBe("o"));
  it("workload uses task estimates vs capacity", () => expect(workload([t({ estimate_hours: 30 }), t({ estimate_hours: 30 })], [{ user_id: "a", capacity_hours: 40 }])[0]?.utilisation).toBe(150));
  it("no on-time rate without data", () => expect(personalStats([], "a", "2026-11-16").onTimeRate).toBeNull());
  it("on-time rate from real completions", () => expect(personalStats([t({ status: "Completed", completed_at: "2026-11-18T10:00:00Z", deadline: "2026-11-19" }), t({ status: "Completed", completed_at: "2026-11-21T10:00:00Z", deadline: "2026-11-19" })], "a", "2026-11-16").onTimeRate).toBe(50));
  it("counts a Monday completion in India even when its UTC date is Sunday", () => {
    const rows = [t({ id: "monday", status: "Completed", completed_at: "2026-11-22T20:30:00Z", deadline: "2026-11-23" })];
    expect(personalStats(rows, "a", "2026-11-23").completedThisWeek).toBe(1);
    expect(tasksForView(rows, "completed-week", "2026-11-23", "2026-11-23").map((x) => x.id)).toEqual(["monday"]);
  });
  it("mentions by @name", () => expect(parseMentions("hey @Priya Nair check", [{ user_id: "p", display_name: "Priya Nair" }])).toEqual(["p"]));
  it("open drill-down excludes completed, cancelled and approved tasks", () => {
    const rows = tasksForView([t({ id: "open" }), t({ id: "done", status: "Completed" }), t({ id: "cancelled", status: "Cancelled" }), t({ id: "approved", status: "Approved" })], "open", "2026-11-22", "2026-11-16");
    expect(rows.map((x) => x.id)).toEqual(["open"]);
  });
  it("review and overdue drill-downs match their dashboard definitions", () => {
    const rows = [t({ id: "review", status: "Review", deadline: "2026-11-20" }), t({ id: "done", status: "Completed", deadline: "2026-11-20" })];
    expect(tasksForView(rows, "review", "2026-11-22", "2026-11-16").map((x) => x.id)).toEqual(["review"]);
    expect(tasksForView(rows, "overdue", "2026-11-22", "2026-11-16").map((x) => x.id)).toEqual(["review"]);
  });
  it("completed-this-week and on-time drill-downs use completion dates", () => {
    const rows = [t({ id: "week", status: "Completed", completed_at: "2026-11-18T10:00:00Z", deadline: "2026-11-19" }), t({ id: "old", status: "Completed", completed_at: "2026-11-10T10:00:00Z", deadline: "2026-11-10" }), t({ id: "late", status: "Completed", completed_at: "2026-11-21T10:00:00Z", deadline: "2026-11-19" })];
    expect(tasksForView(rows, "completed-week", "2026-11-22", "2026-11-16").map((x) => x.id)).toEqual(["week", "late"]);
    expect(tasksForView(rows, "on-time", "2026-11-22", "2026-11-16").map((x) => x.id)).toEqual(["week", "old"]);
  });
});
