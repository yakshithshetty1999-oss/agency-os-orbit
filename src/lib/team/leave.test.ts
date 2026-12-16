import { describe, expect, it } from "vitest";
import {
  canReviewLeave,
  expandLeaveDates,
  isLeaveStatus,
  isOnLeaveOn,
  leaveDateRangeIsValid,
  myLeaveRequests,
  normalizeLeaveStatus,
  pendingLeaveRequestsForManager,
  uniqueMembersOnLeave,
  type TLeaveAvailability,
  type TLeaveWorkflow,
} from "./leave";

const baseLeave: TLeaveWorkflow = {
  id: "leave-1",
  agency_id: "agency-1",
  user_id: "user-1",
  start_date: "2026-11-20",
  end_date: "2026-11-22",
  kind: "Leave",
  note: "Personal",
  created_at: "2026-11-01T00:00:00Z",
  status: "Pending",
  reviewed_by: null,
  reviewed_at: null,
  review_note: null,
};

const pendingOwn = { ...baseLeave, id: "leave-1", user_id: "user-1", status: "Pending" as const };
const pendingOther = {
  ...baseLeave,
  id: "leave-2",
  user_id: "user-2",
  status: "Pending" as const,
};
const approvedOther = {
  ...baseLeave,
  id: "leave-3",
  user_id: "user-3",
  status: "Approved" as const,
  reviewed_by: "user-2",
  reviewed_at: "2026-11-02T10:00:00Z",
};

describe("leave workflow helpers", () => {
  it("recognises only the three workflow statuses", () => {
    expect(isLeaveStatus("Pending")).toBe(true);
    expect(isLeaveStatus("Approved")).toBe(true);
    expect(isLeaveStatus("Rejected")).toBe(true);
    expect(isLeaveStatus("pending")).toBe(false);
    expect(isLeaveStatus(undefined)).toBe(false);
  });

  it("treats legacy rows without a status as Pending", () => {
    expect(normalizeLeaveStatus({})).toBe("Pending");
    expect(normalizeLeaveStatus({ status: undefined })).toBe("Pending");
    expect(normalizeLeaveStatus({ status: null })).toBe("Pending");
    expect(normalizeLeaveStatus({ status: "Rejected" })).toBe("Rejected");
    expect(normalizeLeaveStatus({ status: "Cancelled" })).toBe("Pending");
  });

  it("validates inclusive date ranges", () => {
    expect(leaveDateRangeIsValid("2026-11-20", "2026-11-20")).toBe(true);
    expect(leaveDateRangeIsValid("2026-11-20", "2026-11-22")).toBe(true);
    expect(leaveDateRangeIsValid("2026-11-22", "2026-11-20")).toBe(false);
    expect(leaveDateRangeIsValid("", "2026-11-20")).toBe(false);
  });

  it("shows employees only their own detailed requests", () => {
    const leaves = [pendingOwn, pendingOther, approvedOther];
    expect(myLeaveRequests(leaves, "user-1").map((leave) => leave.id)).toEqual(["leave-1"]);
    expect(myLeaveRequests(leaves, undefined)).toEqual([]);
  });

  it("shows managers only other people's pending requests", () => {
    const leaves = [pendingOwn, pendingOther, approvedOther];
    expect(pendingLeaveRequestsForManager(leaves, "user-1", true).map((leave) => leave.id)).toEqual(
      ["leave-2"],
    );
    expect(pendingLeaveRequestsForManager(leaves, "user-1", false)).toEqual([]);
    expect(pendingLeaveRequestsForManager(leaves, undefined, true)).toEqual([]);
  });

  it("prevents self-review and review of already decided requests", () => {
    expect(canReviewLeave(pendingOwn, "user-1", true)).toBe(false);
    expect(canReviewLeave(pendingOther, "user-1", true)).toBe(true);
    expect(canReviewLeave(pendingOther, "user-1", false)).toBe(false);
    expect(canReviewLeave(approvedOther, "user-1", true)).toBe(false);
  });

  it("uses inclusive overlap for today's availability", () => {
    expect(isOnLeaveOn(baseLeave, "2026-11-19")).toBe(false);
    expect(isOnLeaveOn(baseLeave, "2026-11-20")).toBe(true);
    expect(isOnLeaveOn(baseLeave, "2026-11-22")).toBe(true);
    expect(isOnLeaveOn(baseLeave, "2026-11-23")).toBe(false);
  });

  it("counts unique members rather than duplicate leave rows", () => {
    const availability: TLeaveAvailability[] = [
      { user_id: "user-2", start_date: "2026-11-20", end_date: "2026-11-22" },
      { user_id: "user-2", start_date: "2026-11-21", end_date: "2026-11-21" },
      { user_id: "user-3", start_date: "2026-11-20", end_date: "2026-11-20" },
      { user_id: "user-4", start_date: "2026-11-25", end_date: "2026-11-26" },
    ];

    expect(uniqueMembersOnLeave(availability, "2026-11-20")).toEqual(["user-2", "user-3"]);
    expect(uniqueMembersOnLeave(availability, "2026-11-25")).toEqual(["user-4"]);
    expect(uniqueMembersOnLeave([], "2026-11-20")).toEqual([]);
  });

  it("expands approved leave ranges into daily calendar events", () => {
    expect(expandLeaveDates(baseLeave)).toEqual(["2026-11-20", "2026-11-21", "2026-11-22"]);
    expect(
      expandLeaveDates({
        start_date: "2026-11-22",
        end_date: "2026-11-20",
      }),
    ).toEqual([]);
  });
});
