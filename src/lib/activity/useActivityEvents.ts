import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type ActivityEvent = Tables<"activity_events">;
type Scope = { product: "agency_os"; agencyId?: string | undefined; brandWorkspaceId?: never } | { product: "brand_os"; agencyId?: never; brandWorkspaceId?: string | undefined };

/** Reads only rows permitted by backend policies and refreshes on realtime changes. */
export function useActivityEvents(scope: Scope) {
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = scope.product === "agency_os" ? scope.agencyId : scope.brandWorkspaceId;

  const load = useCallback(async (silent = false) => {
    if (!id) return;
    if (!silent) setLoading(true);
    let query = supabase.from("activity_events").select("*").eq("product_scope", scope.product).order("occurred_at", { ascending: false }).limit(1500);
    if (scope.product === "agency_os") query = query.eq("agency_id", id);
    else query = query.eq("brand_workspace_id", id);
    const { data, error: nextError } = await query;
    if (!nextError) setEvents(data ?? []);
    setError(nextError?.message ?? null);
    setLoaded(true);
    if (!silent) setLoading(false);
  }, [id, scope.product]);

  useEffect(() => {
    setLoaded(false);
    setEvents([]);
    void load();
    if (!id) return;
    const filter = scope.product === "agency_os" ? `agency_id=eq.${id}` : `brand_workspace_id=eq.${id}`;
    const channel = supabase.channel(`activity-events-${scope.product}-${id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "activity_events", filter }, () => { void load(true); })
      .subscribe();
    const interval = window.setInterval(() => { if (document.visibilityState === "visible") void load(true); }, 30_000);
    const focus = () => { void load(true); };
    window.addEventListener("focus", focus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", focus);
      void supabase.removeChannel(channel);
    };
  }, [id, scope.product, load]);

  return { events, loading, loaded, error, reload: load };
}
