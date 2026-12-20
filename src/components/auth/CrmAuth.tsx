import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { setSessionStateOwner, clearSessionState } from "@/hooks/useSessionState";
import { demoRegistration, clearDemoRegistrations } from "@/lib/demo-access/registration";
import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { AgencyAccess, BrandAccess, WorkspaceAccess } from "@/lib/auth/access";
import { normalizeBrandRole } from "@/lib/brand/model";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type AccessSnapshot = WorkspaceAccess & { profile: Profile | null };

type CrmAuthValue = AccessSnapshot & {
  user: User | null;
  loading: boolean;
  recovery: boolean;
  error: string;
  refresh: () => Promise<AccessSnapshot>;
  signOut: () => Promise<void>;
};

const emptyAccess: AccessSnapshot = { profile: null, agencies: [], brands: [] };
const CrmAuthContext = createContext<CrmAuthValue>({
  ...emptyAccess,
  user: null,
  loading: true,
  recovery: false,
  error: "",
  refresh: async () => emptyAccess,
  signOut: async () => {},
});

export function CrmAuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [access, setAccess] = useState<AccessSnapshot>(emptyAccess);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(0);
  const verifiedId = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    const requestId = ++request.current;
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      if (requestId === request.current) {
        setUser(null);
        setAccess(emptyAccess);
        setLoading(false);
      }
      return emptyAccess;
    }
    const currentUser = authData.user;
    // Independent, RLS-scoped lookup: overlap it with the access checks.
    void demoRegistration(currentUser.id);
    const [profileResult, memberResult, brandResult] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", currentUser.id).maybeSingle(),
      supabase.from("agency_members").select("agency_id,role_id").eq("user_id", currentUser.id).limit(50),
      supabase.from("brand_members").select("workspace_id,role").eq("user_id", currentUser.id).limit(50),
    ]);
    const firstError = profileResult.error || memberResult.error || brandResult.error;
    if (firstError) {
      if (requestId === request.current) {
        setUser(currentUser);
        setError(firstError.message);
        setLoading(false);
      }
      return emptyAccess;
    }
    const memberships = memberResult.data ?? [];
    const brandMemberships = brandResult.data ?? [];
    const roleIds = [...new Set(memberships.map((m) => m.role_id))];
    const agencyIds = [...new Set(memberships.map((m) => m.agency_id))];
    const workspaceIds = [...new Set(brandMemberships.map((m) => m.workspace_id))];
    const [rolesResult, agenciesResult, workspacesResult] = await Promise.all([
      roleIds.length ? supabase.from("agency_roles").select("id,name,permissions").in("id", roleIds).limit(50) : Promise.resolve({ data: [], error: null }),
      agencyIds.length ? supabase.from("agencies").select("id,name").in("id", agencyIds).limit(50) : Promise.resolve({ data: [], error: null }),
      workspaceIds.length ? supabase.from("brand_workspaces").select("id,name").in("id", workspaceIds).limit(50) : Promise.resolve({ data: [], error: null }),
    ]);
    const relatedError = rolesResult.error || agenciesResult.error || workspacesResult.error;
    if (relatedError) {
      if (requestId === request.current) {
        setUser(currentUser);
        setError(relatedError.message);
        setLoading(false);
      }
      return emptyAccess;
    }
    const roles = new Map((rolesResult.data ?? []).map((r) => [r.id, r]));
    const agencyNames = new Map((agenciesResult.data ?? []).map((a) => [a.id, a.name]));
    const workspaceNames = new Map((workspacesResult.data ?? []).map((w) => [w.id, w.name]));
    const agencies: AgencyAccess[] = memberships.flatMap((m) => {
      const role = roles.get(m.role_id);
      const name = agencyNames.get(m.agency_id);
      return role && name ? [{ id: m.agency_id, name, role: role.name, permissions: role.permissions }] : [];
    });
    const brands: BrandAccess[] = brandMemberships.flatMap((m) => {
      const name = workspaceNames.get(m.workspace_id);
      return name ? [{ id: m.workspace_id, name, role: normalizeBrandRole(m.role) }] : [];
    });
    const next = { profile: profileResult.data, agencies, brands };
    if (requestId === request.current) {
      verifiedId.current = currentUser.id;
      setSessionStateOwner(currentUser.id);
      setUser(currentUser);
      setAccess(next);
      setError("");
      setLoading(false);
    }
    return next;
  }, []);

  useEffect(() => {
    let active = true;
    if (new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery") setRecovery(true);
    void refresh();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      if (event === "SIGNED_OUT") {
        request.current += 1;
        verifiedId.current = null;
        clearSessionState();
        setSessionStateOwner(null);
        clearDemoRegistrations();
        setRecovery(false);
        setUser(null);
        setAccess(emptyAccess);
        setError("");
        setLoading(false);
        queryClient.clear();
        return;
      }
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "PASSWORD_RECOVERY") {
        // Chrome emits SIGNED_IN again when this same session regains focus.
        // Do not tear down the entire app (and its open forms) for that event.
        if (event === "SIGNED_IN" && session?.user.id === verifiedId.current) return;
        if (session?.user.id !== verifiedId.current) {
          queryClient.clear();
          setLoading(true);
        }
        setTimeout(() => { if (active) void refresh(); }, 0);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queryClient, refresh]);

  const signOut = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/agency-login", replace: true });
  }, [navigate, queryClient]);

  return <CrmAuthContext.Provider value={{ ...access, user, loading, recovery, error, refresh, signOut }}>{children}</CrmAuthContext.Provider>;
}

export function useCrmAuth() {
  return useContext(CrmAuthContext);
}
