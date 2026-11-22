import { describe, expect, it } from "vitest";
import { activitySource, makeDemoActivityLogs, type ActivityLog } from "./activity-log";

const members = [{ user_id: "owner" }, { user_id: "manager" }, { user_id: "designer" }];

describe("Agency OS activity log samples", () => {
  it("shows 20 labelled sample entries when the agency has no real logs", () => {
    const samples = makeDemoActivityLogs("agency-1", members, "owner", true, new Date("2026-11-22T12:00:00Z"));
    expect(samples).toHaveLength(20);
    expect(samples.every((l) => l.id.startsWith("demo-agency-1-") && l.agency_id === "agency-1")).toBe(true);
    expect(activitySource([], samples, true)).toBe(samples);
  });

  it("never replaces or mixes samples with real activity", () => {
    const real = [{ id: "real-1" } as ActivityLog];
    const samples = makeDemoActivityLogs("agency-1", members, "owner", true);
    expect(activitySource(real, samples, true)).toBe(real);
    expect(activitySource([], samples, false)).toEqual([]);
  });

  it("scopes sample activity to the current member without team permission", () => {
    const samples = makeDemoActivityLogs("agency-1", members, "designer", false);
    expect(new Set(samples.map((l) => l.actor_id))).toEqual(new Set(["designer"]));
  });
});
