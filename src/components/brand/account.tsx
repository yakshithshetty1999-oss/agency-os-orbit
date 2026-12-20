import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { createJSONStorage } from "zustand/middleware";
import type { Database } from "@/integrations/supabase/types";
import { useCrmAuth } from "@/components/auth/CrmAuth";
import { initialBrandState, loadBrandSeeds, useBrandStore } from "@/lib/brand/store";
import { emptyWorkspace } from "@/lib/brand/data";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
const AccountContext = createContext<{
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  recovery: boolean;
  refresh: () => Promise<unknown>;
}>({ user: null, profile: null, loading: true, recovery: false, refresh: async () => {} });

export function BrandAccountProvider({ children }: { children: ReactNode }) {
  const auth = useCrmAuth();
  const [storeLoading, setStoreLoading] = useState(true);
  const hydratedFor = useRef<string | null>(null);
  // User/profile objects can be replaced by auth refreshes without an identity change.
  const userId = auth.user?.id ?? null;
  const memberships = JSON.stringify(auth.brands);

  useEffect(() => {
    if (auth.loading) return;
    if (!userId) {
      hydratedFor.current = null;
      setStoreLoading(false);
      return;
    }
    let active = true;
    setStoreLoading(true);

    void (async () => {
      if (hydratedFor.current !== userId) {
        useBrandStore.persist.setOptions({ storage: undefined });
        useBrandStore.setState(initialBrandState());
        const storageName = `brand-os-demo-v1-${userId}`;
        const legacy = localStorage.getItem("brand-os-demo-v1");
        if (legacy && !localStorage.getItem(storageName)) localStorage.setItem(storageName, legacy);
        if (legacy) localStorage.removeItem("brand-os-demo-v1");
        useBrandStore.persist.setOptions({ name: storageName, storage: createJSONStorage(() => localStorage) });
        await useBrandStore.persist.rehydrate();
        if (!active) return;
        hydratedFor.current = userId;
      }
      if (auth.brands.length) {
        useBrandStore.setState((state) => {
          const workspaces = auth.brands.map((access) => state.workspaces.find((w) => w.id === access.id) ?? emptyWorkspace(access.id, access.name));
          const activeId = workspaces.some((w) => w.id === state.activeId) ? state.activeId : workspaces[0]!.id;
          const role = auth.brands.find((brand) => brand.id === activeId)?.role ?? "Brand Manager";
          return { workspaces, activeId, role };
        });
      }
      await loadBrandSeeds();
      if (!active) return;
      setStoreLoading(false);
    })();
    return () => { active = false; };
  }, [userId, memberships, auth.loading]);

  return <AccountContext.Provider value={{ user: auth.user, profile: auth.profile, loading: auth.loading || storeLoading, recovery: auth.recovery, refresh: auth.refresh }}>{children}</AccountContext.Provider>;
}

export const useBrandAccount = () => useContext(AccountContext);
