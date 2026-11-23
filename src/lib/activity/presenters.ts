import type { ActivityEvent } from "./useActivityEvents";
import type { ActivityEntry } from "./model";

export type ActivityNames = {
  actors?: Record<string, string>;
  clients?: Record<string, string>;
  projects?: Record<string, string>;
  tasks?: Record<string, string>;
  brandName?: string;
};

export function presentActivityEvent(event: ActivityEvent, names: ActivityNames): ActivityEntry {
  return {
    ...event,
    actor_name: event.actor_id ? names.actors?.[event.actor_id] ?? "Former member" : "System / Automation",
    ...(event.client_id ? { client_name: names.clients?.[event.client_id] ?? event.client_id } : names.brandName ? { client_name: names.brandName } : {}),
    ...(event.project_id ? { project_name: names.projects?.[event.project_id] ?? "Linked project" } : {}),
    ...(event.task_id ? { task_name: names.tasks?.[event.task_id] ?? "Linked task" } : {}),
  };
}

export function makeDemoActivityEntry(
  base: Pick<ActivityEntry, "id" | "title" | "actor_name" | "occurred_at"> & Partial<ActivityEntry>,
): ActivityEntry {
  return {
    agency_id: null,
    brand_workspace_id: null,
    product_scope: "agency_os",
    actor_id: null,
    actor_role: "Demo",
    category: "system",
    event_type: "demo.record",
    description: "",
    entity_type: "demo_record",
    entity_id: base.id,
    client_id: null,
    project_id: null,
    task_id: null,
    conversation_id: null,
    source_module: "demo",
    path: "",
    status: "Demo",
    correlation_id: base.id,
    metadata: {},
    previous_value: null,
    new_value: null,
    is_audit: false,
    dedupe_key: `demo:${base.id}`,
    ...base,
    demo: true,
  };
}
