import { useEffect, useMemo, useState } from "react";
import { ActivityDashboard } from "@/components/activity/ActivityDashboard";
import { useActivityEvents } from "@/lib/activity/useActivityEvents";
import { makeDemoActivityEntry, presentActivityEvent } from "@/lib/activity/presenters";
import { recordBrandActivity } from "@/lib/activity/events";
import { useSessionUser } from "@/components/agency-assistant/useAgencyAI";
import { supabase } from "@/integrations/supabase/client";
import { useBrand } from "./useBrand";
import { makeBrandMessageLogs, useBrandLogs } from "@/lib/brand/logs";

export function BrandLogsPage() {
  const b = useBrand();
  const { user } = useSessionUser();
  const localLogs = useBrandLogs((state) => state.logs);
  const { events, loading, loaded, error, reload } = useActivityEvents({ product: "brand_os", brandWorkspaceId: b.activeId });
  const [members, setMembers] = useState<Record<string, string>>({});
  useEffect(() => {
    void supabase.from("brand_members").select("user_id,display_name").eq("workspace_id", b.activeId).then(({ data }) => {
      setMembers(Object.fromEntries((data ?? []).map((member) => [member.user_id, member.display_name || "Brand member"])));
    });
  }, [b.activeId]);
  const entries = useMemo(() => {
    const actorName = user?.user_metadata?.["display_name"] as string | undefined;
    const actors = { ...members, ...(user ? { [user.id]: actorName || user.email || "Brand member" } : {}) };
    const real = events.map((event) => presentActivityEvent(event, { actors, brandName: b.workspace.profile.name }));
    const activityDemos = localLogs.filter((log) => log.workspaceId === b.activeId).map((log) => makeDemoActivityEntry({
      id: `local-${log.id}`, brand_workspace_id: b.activeId, product_scope: "brand_os",
      actor_name: log.actor, actor_role: log.role, category: log.path.includes("communication") ? "messages" : "system",
      event_type: `demo.${log.action}`, title: log.detail, description: log.detail,
      source_module: "brand_activity", path: log.path, occurred_at: log.at,
    }));
    const messageDemos = makeBrandMessageLogs(b.activeId, b.workspace.messages, b.workspace.agencies).map((log) => makeDemoActivityEntry({
      id: `local-${log.id}`, brand_workspace_id: b.activeId, product_scope: "brand_os",
      actor_name: log.actor, actor_role: log.role, category: "messages", event_type: "demo.message",
      title: "Agency conversation", description: log.detail, source_module: "brand_messages", path: log.path, occurred_at: log.at,
    }));
    return [...real, ...activityDemos, ...messageDemos];
  }, [events, members, user, localLogs, b.activeId, b.workspace]);

  return <ActivityDashboard
    eyebrow="Brand Settings"
    description="Real brand-specific activity, agency conversations and append-only audit history. Browser demo records remain separate and never enter real counts."
    entries={entries}
    loading={loading}
    loaded={loaded}
    error={error}
    onRefresh={() => void reload()}
    onExport={user ? () => void recordBrandActivity(b.activeId, user.id, {
      category: "system", event_type: "report.exported", title: "All Logs CSV exported",
      description: "Authorised Brand OS activity records exported", source_module: "logs", path: "/brand/settings/logs", status: "Succeeded",
    }) : undefined}
  />;
}
