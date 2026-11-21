import { describe, expect, it } from "vitest";
import { contribution, contributionMargin, fmtRoas, roas, inr } from "./format";

describe("agency math", () => {
  it("₹4L spend and ₹7.5L revenue gives ROAS 1.88x", () => {
    expect(fmtRoas(roas(750000, 400000))).toBe("1.88x");
  });
  it("contribution = retainer − direct costs", () => {
    expect(contribution(120000, 78000)).toBe(42000);
  });
  it("contribution margin = contribution / retainer × 100", () => {
    expect(contributionMargin(120000, 78000)).toBeCloseTo(35, 5);
  });
  it("formats INR with Indian grouping", () => {
    expect(inr(1234567)).toBe("₹12,34,567");
  });
});
