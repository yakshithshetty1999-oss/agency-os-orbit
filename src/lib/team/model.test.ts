import { describe, expect, it } from "vitest";
import { nextStatuses, isOverdue, todaysPriorities, workload, personalStats, parseMentions, type Task } from "./model";
const t = (o: Partial<Task>): Task => ({ id: Math.random().toString(), status: "To Do", approval_status: "Not submitted", assignee_id: "a", reviewer_id: "r", created_by: "m", deadline: null, start_date: null, completed_at: null, priority: "Medium", estimate_hours: 0, project_id: null, version: 0, ...o });
describe("task workflow", () => {
  it("assignee can't approve their own work", () => expect(nextStatuses(t({ status: "Review" }), { isAssignee: true, isReviewer: false, isManager: false })).not.toContain("Approved"));
  it("reviewer can approve or request revision", () => expect(nextStatuses(t({ status: "Review" }), { isAssignee: false, isReviewer: true, isManager: false })).toEqual(expect.arrayContaining(["Approved", "Revision Required"])));
  it("tasks with a reviewer go to Review, not straight to Completed", () => expect(nextStatuses(t({ status: "In Progress" }), { isAssignee: true, isReviewer: false, isManager: false })).toContain("Review"));
  it("only managers cancel", () => expect(nextStatuses(t({}), { isAssignee: true, isReviewer: false, isManager: false })).not.toContain("Cancelled"));
});
describe("metrics", () => {
  it("overdue only when open and past deadline", () => { expect(isOverdue(t({ deadline: "2026-11-20" }), "2026-11-22")).toBe(true); expect(isOverdue(t({ deadline: "2026-11-20", status: "Completed" }), "2026-11-22")).toBe(false); });
  it("priorities put overdue first", () => expect(todaysPriorities([t({ id: "x", priority: "Urgent" }), t({ id: "o", deadline: "2026-11-01" })], "2026-11-22")[0]?.id).toBe("o"));
  it("workload uses task estimates vs capacity", () => expect(workload([t({ estimate_hours: 30 }), t({ estimate_hours: 30 })], [{ user_id: "a", capacity_hours: 40 }])[0]?.utilisation).toBe(150));
  it("no on-time rate without data", () => expect(personalStats([], "a", "2026-11-16").onTimeRate).toBeNull());
  it("on-time rate from real completions", () => expect(personalStats([t({ status: "Completed", completed_at: "2026-11-18T10:00:00Z", deadline: "2026-11-19" }), t({ status: "Completed", completed_at: "2026-11-21T10:00:00Z", deadline: "2026-11-19" })], "a", "2026-11-16").onTimeRate).toBe(50));
  it("mentions by @name", () => expect(parseMentions("hey @Priya Nair check", [{ user_id: "p", display_name: "Priya Nair" }])).toEqual(["p"]));
});
