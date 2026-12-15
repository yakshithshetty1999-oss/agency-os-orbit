import { describe, expect, it } from "vitest";
import {
  activitySource,
  makeCommunicationLogs,
  makeDemoActivityLogs,
  makeTeamMessageLogs,
  type ActivityLog,
} from "./activity-log";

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

describe("Agency OS message and communication logs", () => {
  it("includes a team discussion with its linked task and message body", () => {
    const rows = makeTeamMessageLogs([{
      id: "message-1",
      agency_id: "agency-1",
      kind: "comment",
      task_id: "task-1",
      project_id: null,
      author_id: "designer",
      title: null,
      body: "Creative revision is ready",
      mentions: [],
      created_at: "2026-11-22T12:00:00Z",
      updated_at: "2026-11-22T12:00:00Z",
    }], [{ id: "task-1", title: "Diwali reel" }], []);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      actor_id: "designer",
      action: "message",
      target: "Task message · Diwali reel",
      detail: "Creative revision is ready",
      path: "/team-tasks",
    });
  });

  it("includes the Communication Hub channel, client, sender and demo label", () => {
    const rows = makeCommunicationLogs("agency-1", [{
      id: "ms-1",
      clientId: "evolving-apes",
      channel: "WhatsApp",
      from: "Priya Nair",
      text: "Weekly report shared",
      at: "2026-11-22T12:00:00Z",
      status: "Replied",
    }], [{ id: "evolving-apes", name: "Evolving Apes" }], [{ user_id: "manager", display_name: "Priya Nair" }]);

    expect(rows[0]).toMatchObject({
      actor_id: "manager",
      actorName: "Priya Nair",
      action: "message",
      target: "WhatsApp · Evolving Apes",
      detail: "Weekly report shared · Status: Replied",
      path: "/communication",
      demo: true,
    });
  });
});
