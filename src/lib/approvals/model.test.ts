import { describe, expect, it } from "vitest";
import {
  getNextMarketingWorkflowStatuses,
  getNextTaskApprovalStatuses,
  isFinalDecision,
  isPendingApproval,
} from "./model";

describe("approval workflow model", () => {
  it("recognizes only pending workflow states as active", () => {
    expect(isPendingApproval("Pending")).toBe(true);
    expect(isPendingApproval("Submitted")).toBe(true);
    expect(isPendingApproval("Approved")).toBe(false);
    expect(isPendingApproval("Draft")).toBe(false);
  });

  it("does not offer task decisions to non-reviewers or after a final decision", () => {
    expect(getNextTaskApprovalStatuses("Pending", false, false)).toEqual([]);
    expect(getNextTaskApprovalStatuses("Pending", true, false)).toEqual([
      "Approved",
      "Rejected",
      "Changes requested",
    ]);
    expect(getNextTaskApprovalStatuses("Approved", true, true)).toEqual([]);
  });

  it("prevents marketing authors from approving their own submission", () => {
    expect(getNextMarketingWorkflowStatuses("Submitted", true, true, false)).toEqual([]);
    expect(getNextMarketingWorkflowStatuses("Submitted", false, true, false)).toEqual([
      "Approved",
      "Revision Required",
    ]);
  });

  it("recognizes task and marketing final decisions", () => {
    expect(isFinalDecision("Changes requested")).toBe(true);
    expect(isFinalDecision("Revision Required")).toBe(true);
    expect(isFinalDecision("Submitted")).toBe(false);
  });
});
