import { createContext, createElement, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { useSessionUser } from "@/components/agency-assistant/useAgencyAI";
import { invitationTokenFromSearch, PENDING_INVITATION_KEY } from "@/lib/team/invitations";
import { leaveClient, type TLeave, type TLeaveAvailability, type TLeaveWorkflow } from "@/lib/team/leave";

export type { TLeave, TLeaveWorkflow, TLeaveAvailability } from "@/lib/team/leave";
export type TMember = Tables<"agency_members">; export type TRole = Tables<"agency_roles">; export type TTask = Tables<"team_tasks">;
export type TProject = Tables<"team_projects">; export type TMilestone = Tables<"team_milestones">; export type TNotif = Tables<"team_notifications">;
export type TMessage = Tables<"team_messages">;
export type TeamData = { agency: Tables<"agencies">; me: TMember; role: TRole; roles: TRole[]; members: TMember[]; tasks: TTask[]; projects: TProject[]; milestones: TMilestone[]; notifications: TNotif[]; leave: TLeaveWorkflow[]; leaveAvailability?: TLeaveAvailability[]; leaveAvailabilityError?: string | null; announcements: TMessage[]; invites: Tables<"agency_invites">[] };
export type Team = {
  user: ReturnType<typeof useSessionUser>["user"];
  data: TeamData | null;
  state: "loading" | "signed-out" | "no-agency" | "ready" | "error";
  error: string | null;
  reload: () => Promise<void>;
  can: (permission: string) => boolean;
  nameOf: (id: string | null | undefined) => string;
};
const TeamContext = createContext<Team | null>(null);

export function TeamProvider({ team, children }: { team: Team; children: ReactNode }) {
  return createElement(TeamContext.Provider, { value: team, children });
}

export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
export const weekStart = () => { const d = new Date(today()); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

export function useTeam(): Team {
  const inheritedTeam = useContext(TeamContext);
  const localTeam = useLocalTeam(inheritedTeam === null);
  return inheritedTeam ?? localTeam;
}

function useLocalTeam(enabled: boolean): Team {
  const { user, loading: authLoading } = useSessionUser();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;
  const key = ["team-workspace", userId] as const;
  const [data, setData] = useState<TeamData | null>(() => queryClient.getQueryData<TeamData>(key) ?? null);
  const [state, setState] = useState<"loading" | "signed-out" | "no-agency" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const token = invitationTokenFromSearch(window.location.search);
    if (token) sessionStorage.setItem(PENDING_INVITATION_KEY, token);
  }, [enabled]);

  const load = useCallback(async () => {
    if (!enabled || !user) return;
    setError(null);
    const pendingToken = invitationTokenFromSearch(window.location.search) || sessionStorage.getItem(PENDING_INVITATION_KEY);
    if (pendingToken) {
      const { error: invitationError } = await supabase.rpc("accept_invitation", { _token: pendingToken });
      if (invitationError) {
        setError(invitationError.message);
        setState("error");
        return;
      }
      sessionStorage.removeItem(PENDING_INVITATION_KEY);
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete("invite");
      window.history.replaceState(window.history.state, "", `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
    }
    try {
      const loaded = await queryClient.fetchQuery({
        queryKey: ["team-workspace", userId],
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        queryFn: async (): Promise<TeamData | null> => {
    const { data: me, error: e1 } = await supabase.from("agency_members").select("*").eq("user_id", user.id).maybeSingle();
    if (e1) throw new Error(e1.message);
    if (!me) return null;
    const a = me.agency_id;
    const [ag, roles, members, tasks, projects, ms, notifs, leave, availability, ann, inv] = await Promise.all([
      supabase.from("agencies").select("*").eq("id", a).single(),
      supabase.from("agency_roles").select("*").eq("agency_id", a).order("created_at"),
      supabase.from("agency_members").select("*").eq("agency_id", a).order("display_name"),
      supabase.from("team_tasks").select("*").eq("agency_id", a).order("deadline", { ascending: true, nullsFirst: false }),
      supabase.from("team_projects").select("*").eq("agency_id", a).order("deadline", { ascending: true, nullsFirst: false }),
      supabase.from("team_milestones").select("*").eq("agency_id", a).order("due"),
      supabase.from("team_notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
      leaveClient.from("team_leave").select("*").eq("agency_id", a).order("start_date"),
      leaveClient.rpc("get_team_leave_availability", { _agency_id: a }),
      supabase.from("team_messages").select("*").eq("agency_id", a).eq("kind", "announcement").order("created_at", { ascending: false }).limit(20),
      supabase.from("agency_invites").select("*").eq("agency_id", a).order("created_at", { ascending: false }),
    ]);
    const err = [ag, roles, members, tasks, projects, ms, notifs, leave, ann, inv].find((r) => r.error)?.error;
    if (err || !ag.data) throw new Error(err?.message ?? "Agency not found");
    const role = roles.data?.find((r) => r.id === me.role_id);
    if (!role) throw new Error("Your agency role could not be verified");
    // Availability is deliberately non-fatal: a pre-migration database must not break
    // the rest of the team workspace. Detailed leave still honours the RLS policies.
    // Detect PGRST202 (missing RPC function) and surface it as a specific schema-not-ready error.
    // Do NOT convert this into confirmed empty availability.
    const availabilityError = availability.error;
    const isFunctionNotFound = availabilityError && typeof availabilityError === "object" && "code" in availabilityError && availabilityError.code === "PGRST202";
    const leaveAvailabilityError = isFunctionNotFound
      ? "Approved team availability requires the leave workflow migration (0032) to be applied in Lovable Cloud."
      : (availabilityError?.message ?? null);
    return {
      agency: ag.data,
      me,
      role,
      roles: roles.data ?? [],
      members: members.data ?? [],
      tasks: tasks.data ?? [],
      projects: projects.data ?? [],
      milestones: ms.data ?? [],
      notifications: notifs.data ?? [],
      leave: leave.data ?? [],
      ...(availability.error ? {} : { leaveAvailability: availability.data ?? [] }),
      leaveAvailabilityError,
      announcements: ann.data ?? [],
      invites: inv.data ?? [],
    };
        },
      });
      setData(loaded);
      setState(loaded ? "ready" : "no-agency");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Team data could not be loaded");
      setState("error");
    }
  }, [enabled, userId, queryClient]);
  useEffect(() => {
    if (!enabled) return;
    if (authLoading) return;
    if (!userId) { setData(null); setState("signed-out"); return; }
    const cached = queryClient.getQueryData<TeamData | null>(["team-workspace", userId]);
    setData(cached ?? null);
    setState(cached ? "ready" : "loading");
    void load();
  }, [enabled, userId, authLoading, load, queryClient]);
  const reload = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["team-workspace", userId] });
    await load();
  }, [queryClient, userId, load]);
  const can = (p: string) => !!data?.role.permissions.includes(p);
  const nameOf = (id: string | null | undefined) => (id && data?.members.find((m) => m.user_id === id)?.display_name) || (id ? "Former member" : "Unassigned");
  return { user, data, state, error, reload, can, nameOf };
}
