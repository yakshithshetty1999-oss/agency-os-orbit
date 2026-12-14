import { describe, expect, it } from "vitest";
import {
  canEditContent,
  canShareWithBrand,
  deriveMetrics,
  hasAnyData,
  nextWorkflowStatuses,
  periodDelta,
  sampleDailySeries,
  scopedClientIds,
  type Actor,
  type WorkflowItem,
} from "./model";

const item = (o: Partial<WorkflowItem>): WorkflowItem => ({ status: "Draft", created_by: "me", reviewer_id: "boss", ...o });
const me: Actor = { userId: "me", isReviewer: false, isManager: false, canShare: false };
const boss: Actor = { userId: "boss", isReviewer: true, isManager: false, canShare: true };
const manager: Actor = { userId: "boss", isReviewer: false, isManager: true, canShare: true };

describe("marketing metrics never invent numbers", () => {
  it("no ROAS without both spend and revenue", () => {
    expect(deriveMetrics({ spend: 1000 }).roas).toBeNull();
    expect(deriveMetrics({ purchaseValue: 1000 }).roas).toBeNull();
    expect(deriveMetrics({ spend: 1000, purchaseValue: 2500 }).roas).toBe(2.5);
  });
  it("no CTR without impressions, no CPA without purchases", () => {
    expect(deriveMetrics({ clicks: 50 }).ctr).toBeNull();
    expect(deriveMetrics({ spend: 500 }).cpa).toBeNull();
    expect(deriveMetrics({ impressions: 10000, clicks: 150 }).ctr).toBeCloseTo(1.5);
  });
  it("calculates click-to-purchase conversion rate as a percentage", () => {
    expect(deriveMetrics({ clicks: 500, purchases: 25 }).conversionRate).toBe(5);
    expect(deriveMetrics({ linkClicks: 500, purchases: 25 }).conversionRate).toBe(5);
    expect(deriveMetrics({ clicks: 500, purchases: 0 }).conversionRate).toBe(0);
  });
  it("keeps conversion rate null when clicks or purchases are unavailable", () => {
    expect(deriveMetrics({ purchases: 25 }).conversionRate).toBeNull();
    expect(deriveMetrics({ clicks: 0, purchases: 25 }).conversionRate).toBeNull();
    expect(deriveMetrics({ clicks: 500 }).conversionRate).toBeNull();
  });
  it("frequency needs reach, and absent values stay null rather than 0", () => {
    expect(deriveMetrics({ impressions: 1000 }).frequency).toBeNull();
    expect(deriveMetrics({ impressions: 1000, reach: 400 }).frequency).toBe(2.5);
    expect(deriveMetrics({}).cpm).toBeNull();
    expect(hasAnyData({ spend: 0 })).toBe(false);
    expect(hasAnyData({ spend: 12 })).toBe(true);
  });
  it("previous-period comparison needs both sides", () => {
    expect(periodDelta(120, null)).toBeNull();
    expect(periodDelta(120, 0)).toBeNull();
    expect(periodDelta(120, 100)).toBeCloseTo(20);
    expect(periodDelta(80, 100)).toBeCloseTo(-20);
  });
});

describe("insight and report workflow", () => {
  it("an author cannot approve their own submission", () => {
    const submitted = item({ status: "Submitted" });
    expect(nextWorkflowStatuses(submitted, me)).toEqual([]);
  });
  it("the reviewer can approve or ask for revisions", () => {
    expect(nextWorkflowStatuses(item({ status: "Submitted" }), boss)).toEqual(["Approved", "Revision Required"]);
  });
  it("a draft can be submitted, an approved item cannot change", () => {
    expect(nextWorkflowStatuses(item({}), me)).toEqual(["Submitted"]);
    expect(nextWorkflowStatuses(item({ status: "Approved" }), boss)).toEqual([]);
  });
  it("a rejected item goes back to the author", () => {
    expect(nextWorkflowStatuses(item({ status: "Revision Required" }), me)).toEqual(["Submitted", "Draft"]);
  });
  it("submitted and approved content cannot be edited by its author or its reviewer", () => {
    expect(canEditContent(item({ status: "Submitted" }), me)).toBe(false);
    expect(canEditContent(item({ status: "Submitted" }), boss)).toBe(false);
    expect(canEditContent(item({ status: "Approved" }), manager)).toBe(false);
    expect(canEditContent(item({ status: "Submitted" }), manager)).toBe(true);
  });
  it("only an approved, not-yet-shared report can go to the brand", () => {
    expect(canShareWithBrand(item({ status: "Submitted" }), boss)).toBe(false);
    expect(canShareWithBrand(item({ status: "Approved" }), me)).toBe(false);
    expect(canShareWithBrand(item({ status: "Approved" }), boss)).toBe(true);
    expect(canShareWithBrand(item({ status: "Approved", shared_with_brand: true }), boss)).toBe(false);
  });
});

describe("client scoping", () => {
  const clients = [{ id: "a" }, { id: "b" }, { id: "c" }];
  it("employees only see assigned or worked-on clients", () => {
    expect(scopedClientIds(clients, { seesAll: false, assignedIds: ["a"], workedClientIds: ["c"] })).toEqual(["a", "c"]);
  });
  it("owners and managers see every client", () => {
    expect(scopedClientIds(clients, { seesAll: true, assignedIds: [], workedClientIds: [] })).toEqual(["a", "b", "c"]);
  });
});

describe("labelled sample series", () => {
  it("splits the period totals across the days", () => {
    const s = sampleDailySeries(1000, 2000, 10);
    expect(s).toHaveLength(10);
    expect(s[0]?.spend).toBeGreaterThan(0);
    expect(s.reduce((a, x) => a + x.roas, 0) / 10).toBeGreaterThan(0);
  });
});
