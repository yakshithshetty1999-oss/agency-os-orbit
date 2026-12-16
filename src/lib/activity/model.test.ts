import { describe, expect, it } from "vitest";
import { chronologicalGroup, emptyActivityFilters, filterActivity, type ActivityEntry } from "./model";
import type { ActivityEvent } from "./useActivityEvents";

const event = (patch: Partial<ActivityEntry>): ActivityEntry => ({
  id: crypto.randomUUID(), agency_id: "agency-1", brand_workspace_id: null, product_scope: "agency_os",
  actor_id: "user-1", actor_role: "Agency Owner", category: "team", event_type: "task.status",
  title: "Task updated", description: "Status changed", entity_type: "team_task_activity", entity_id: "history-1",
  client_id: "evolving-apes", project_id: null, task_id: "task-1", conversation_id: null,
  source_module: "team_task_activity", path: "/team-tasks?task=task-1", status: "Succeeded",
  correlation_id: crypto.randomUUID(), metadata: {}, previous_value: null, new_value: null,
  is_audit: false, dedupe_key: crypto.randomUUID(), occurred_at: "2026-11-23T04:00:00Z",
  actor_name: "Yakshith Shetty", client_name: "Evolving Apes", ...patch,
});

describe("central activity filters", () => {
  it("keeps real client messages in the Messages category and excludes demo rows", () => {
    const message = event({ category: "messages", event_type: "client_message.created" });
    const demo = event({ category: "messages", demo: true });
    const rows = filterActivity([message, demo], { ...emptyActivityFilters, category: "messages" });
    expect(rows).toEqual([message]);
  });

  it("includes approval activity whose source module is approvals", () => {
    const approval = event({ category: "team", source_module: "approvals" });
    const unrelated = event({ category: "team", source_module: "team_tasks" });
    const rows = filterActivity([approval, unrelated], {
      ...emptyActivityFilters,
      category: "approvals",
    });

    expect(rows).toEqual([approval]);
  });

  it("separates security audit events from the operational timeline", () => {
    const audit = event({ category: "security", is_audit: true });
    expect(filterActivity([audit], emptyActivityFilters)).toEqual([]);
    expect(filterActivity([audit], { ...emptyActivityFilters, view: "audit" })).toEqual([audit]);
  });

  it("searches actor, client and linked task references", () => {
    const row = event({ task_name: "November launch" });
    const filters = { ...emptyActivityFilters, search: "november launch" };
    expect(filterActivity([row], filters)).toEqual([row]);
  });
});

describe("chronological groups", () => {
  it("groups today, yesterday, this week and earlier in the product timezone", () => {
    const now = new Date("2026-11-23T12:00:00Z");
    expect(chronologicalGroup("2026-11-23T04:00:00Z", now)).toBe("Today");
    expect(chronologicalGroup("2026-11-22T04:00:00Z", now)).toBe("Yesterday");
    expect(chronologicalGroup("2026-11-20T04:00:00Z", now)).toBe("This week");
    expect(chronologicalGroup("2026-11-01T04:00:00Z", now)).toBe("Earlier");
  });
});
