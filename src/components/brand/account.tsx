import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
type Profile = Database["public"]["Tables"]["profiles"]["Row"];
const AccountContext = createContext<{
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  recovery: boolean;
  refresh: () => Promise<void>;
}>({ user: null, profile: null, loading: true, recovery: false, refresh: async () => {} });
export function BrandAccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [profile, setProfile] = useState<Profile | null>(null),
    [loading, setLoading] = useState(true),
    [recovery, setRecovery] = useState(false);
  const refresh = async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data.user);
    if (data.user) {
      const p = await supabase.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
      setProfile(p.data);
    } else setProfile(null);
    setLoading(false);
  };
  useEffect(() => {
    let active = true;
    if (new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery")
      setRecovery(true);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      if (event === "SIGNED_OUT") setRecovery(false);
      if (["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED", "PASSWORD_RECOVERY"].includes(event)) {
        setTimeout(() => {
          if (active) void refresh();
        }, 0);
      }
    });
    void refresh();
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);
  return (
    <AccountContext.Provider value={{ user, profile, loading, recovery, refresh }}>
      {children}
    </AccountContext.Provider>
  );
}
export const useBrandAccount = () => useContext(AccountContext);
