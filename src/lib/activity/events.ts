import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert } from "@/integrations/supabase/types";

export type SupplementaryEventType = "page.viewed" | "interaction.clicked" | "report.exported" | "assistant.opened";
type EventInput = Omit<TablesInsert<"activity_events">,
  "agency_id" | "brand_workspace_id" | "product_scope" | "actor_id" | "actor_role" | "event_type" | "dedupe_key"
> & { event_type: SupplementaryEventType; dedupe_key?: string };

const key = (prefix: string) => `${prefix}:${crypto.randomUUID()}`;

/** Low-risk browser events supplement backend triggers; important business changes are logged server-side. */
export async function recordAgencyActivity(agencyId: string, actorId: string, event: EventInput) {
  const { error } = await supabase.from("activity_events").insert({
    ...event,
    agency_id: agencyId,
    product_scope: "agency_os",
    actor_id: actorId,
    dedupe_key: event.dedupe_key ?? key(`agency:${agencyId}:${event.event_type}`),
  });
  if (error) throw error;
}

export async function recordBrandActivity(workspaceId: string, actorId: string, event: EventInput) {
  const { error } = await supabase.from("activity_events").insert({
    ...event,
    brand_workspace_id: workspaceId,
    product_scope: "brand_os",
    actor_id: actorId,
    dedupe_key: event.dedupe_key ?? key(`brand:${workspaceId}:${event.event_type}`),
  });
  if (error) throw error;
}
