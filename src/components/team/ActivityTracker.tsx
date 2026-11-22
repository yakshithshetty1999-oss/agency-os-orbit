import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useSessionUser } from "@/components/agency-assistant/useAgencyAI";

/** Records page views and clicks for signed-in agency members into agency_activity_log. */
export function ActivityTracker() {
  const { user } = useSessionUser();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const agency = useRef<string | null>(null);
  const pathRef = useRef(path); pathRef.current = path;

  const log = (action: "viewed" | "clicked", target: string) => {
    if (!user || !agency.current) return;
    void supabase.from("agency_activity_log").insert({ agency_id: agency.current, actor_id: user.id, action, target: target.slice(0, 160), path: pathRef.current });
  };

  useEffect(() => {
    agency.current = null;
    if (!user) return;
    void supabase.from("agency_members").select("agency_id").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      agency.current = data?.agency_id ?? null;
      log("viewed", document.title || pathRef.current);
    });
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { const t = setTimeout(() => log("viewed", document.title || path), 300); return () => clearTimeout(t); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest("button, a, [role=button], [role=tab], [role=menuitem], [role=option]") as HTMLElement | null;
      if (!el) return;
      const label = (el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || "").replace(/\s+/g, " ").trim();
      if (label) log("clicked", label);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
