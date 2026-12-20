import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { useTeam, today } from "@/components/team/useTeam";
import { useDemo } from "@/lib/demo/store";
import { scopedClientIds } from "@/lib/marketing/model";

export type TInsight = Tables<"marketing_insights">;
export type TReport = Tables<"marketing_report_submissions">;

/**
 * My Marketing Workspace data: the team workspace plus this person's insights
 * and report submissions, scoped to the clients they are allowed to see.
 */
export function useMarketing() {
  const team = useTeam();
  const queryClient = useQueryClient();
  const d = team.data;
  const clients = useDemo((s) => s.clients);
  const [insights, setInsights] = useState<TInsight[]>([]);
  const [reports, setReports] = useState<TReport[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!d) return;
    const [i, r] = await queryClient.fetchQuery({
      queryKey: ["marketing-workspace", d.me.user_id, d.agency.id],
      staleTime: 30_000,
      queryFn: () => Promise.all([
      supabase.from("marketing_insights").select("*").eq("agency_id", d.agency.id).order("created_at", { ascending: false }),
      supabase.from("marketing_report_submissions").select("*").eq("agency_id", d.agency.id).order("created_at", { ascending: false }),
    ]),
    });
    const err = i.error ?? r.error;
    setLoadError(err ? err.message : null);
    setInsights(i.data ?? []);
    setReports(r.data ?? []);
  }, [d, queryClient]);
  const reload = useCallback(async () => {
    if (!d) return;
    await queryClient.invalidateQueries({ queryKey: ["marketing-workspace", d.me.user_id, d.agency.id] });
    await load();
  }, [d, queryClient, load]);

  useEffect(() => { void load(); }, [load]);

  const seesAll = team.can("reports.view_all") || team.can("clients.all");
  const workedClientIds = useMemo(() => {
    if (!d) return [];
    const me = d.me.user_id;
    return [...new Set(d.tasks.filter((t) => t.client_id && (t.assignee_id === me || t.reviewer_id === me || t.created_by === me)).map((t) => t.client_id as string))];
  }, [d]);

  const clientIds = useMemo(
    () => scopedClientIds(clients, { seesAll, assignedIds: d?.me.client_ids ?? [], workedClientIds }),
    [clients, seesAll, d, workedClientIds],
  );
  const myClients = useMemo(() => clients.filter((c) => clientIds.includes(c.id)), [clients, clientIds]);

  const actor = useMemo(
    () => ({
      userId: d?.me.user_id ?? "",
      isReviewer: false,
      isManager: team.can("insights.approve") || team.can("tasks.review"),
      canShare: team.can("brand.share_report"),
    }),
    [d, team],
  );
  const actorFor = useCallback(
    (reviewerId: string | null) => ({ ...actor, isReviewer: !!reviewerId && reviewerId === actor.userId }),
    [actor],
  );

  return {
    team,
    data: d,
    today: today(),
    clients: myClients,
    clientIds,
    seesAll,
    insights,
    reports,
    loadError,
    reload,
    actor,
    actorFor,
    nameOf: team.nameOf,
    clientName: (id: string) => clients.find((c) => c.id === id)?.name ?? id,
  };
}

export type Marketing = ReturnType<typeof useMarketing>;
