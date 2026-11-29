import { useCallback, useEffect, useState } from "react";
import type { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { useSessionUser } from "@/components/agency-assistant/useAgencyAI";
import { invitationTokenFromSearch, PENDING_INVITATION_KEY } from "@/lib/team/invitations";

export type TMember = Tables<"agency_members">; export type TRole = Tables<"agency_roles">; export type TTask = Tables<"team_tasks">;
export type TProject = Tables<"team_projects">; export type TMilestone = Tables<"team_milestones">; export type TNotif = Tables<"team_notifications">;
export type TLeave = Tables<"team_leave">; export type TMessage = Tables<"team_messages">;
export type TeamData = { agency: Tables<"agencies">; me: TMember; role: TRole; roles: TRole[]; members: TMember[]; tasks: TTask[]; projects: TProject[]; milestones: TMilestone[]; notifications: TNotif[]; leave: TLeave[]; announcements: TMessage[]; invites: Tables<"agency_invites">[] };
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
export const weekStart = () => { const d = new Date(today()); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

export function useTeam() {
  const { user, loading: authLoading } = useSessionUser();
  const [data, setData] = useState<TeamData | null>(null);
  const [state, setState] = useState<"loading" | "signed-out" | "no-agency" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = invitationTokenFromSearch(window.location.search);
    if (token) sessionStorage.setItem(PENDING_INVITATION_KEY, token);
  }, []);

  const load = useCallback(async () => {
    if (!user) return;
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
    const { data: me, error: e1 } = await supabase.from("agency_members").select("*").eq("user_id", user.id).maybeSingle();
    if (e1) { setError(e1.message); setState("error"); return; }
    if (!me) { setData(null); setState("no-agency"); return; }
    const a = me.agency_id;
    const [ag, roles, members, tasks, projects, ms, notifs, leave, ann, inv] = await Promise.all([
      supabase.from("agencies").select("*").eq("id", a).single(),
      supabase.from("agency_roles").select("*").eq("agency_id", a).order("created_at"),
      supabase.from("agency_members").select("*").eq("agency_id", a).order("display_name"),
      supabase.from("team_tasks").select("*").eq("agency_id", a).order("deadline", { ascending: true, nullsFirst: false }),
      supabase.from("team_projects").select("*").eq("agency_id", a).order("deadline", { ascending: true, nullsFirst: false }),
      supabase.from("team_milestones").select("*").eq("agency_id", a).order("due"),
      supabase.from("team_notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
      supabase.from("team_leave").select("*").eq("agency_id", a).order("start_date"),
      supabase.from("team_messages").select("*").eq("agency_id", a).eq("kind", "announcement").order("created_at", { ascending: false }).limit(20),
      supabase.from("agency_invites").select("*").eq("agency_id", a).is("used_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()),
    ]);
    const err = [ag, roles, members, tasks, projects, ms, notifs, leave, ann, inv].find((r) => r.error)?.error;
    if (err || !ag.data) { setError(err?.message ?? "Agency not found"); setState("error"); return; }
    const role = roles.data?.find((r) => r.id === me.role_id);
    if (!role) { setData(null); setError("Your agency role could not be verified"); setState("error"); return; }
    setData({ agency: ag.data, me, role, roles: roles.data ?? [], members: members.data ?? [], tasks: tasks.data ?? [], projects: projects.data ?? [], milestones: ms.data ?? [], notifications: notifs.data ?? [], leave: leave.data ?? [], announcements: ann.data ?? [], invites: inv.data ?? [] });
    setState("ready");
  }, [user]);
  useEffect(() => { setData(null); if (authLoading) return; if (!user) { setState("signed-out"); return; } setState("loading"); void load(); }, [user, authLoading, load]);
  const can = (p: string) => !!data?.role.permissions.includes(p);
  const nameOf = (id: string | null | undefined) => (id && data?.members.find((m) => m.user_id === id)?.display_name) || (id ? "Former member" : "Unassigned");
  return { user, data, state, error, reload: load, can, nameOf };
}
export type Team = ReturnType<typeof useTeam>;
