import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useSessionUser } from "@/components/agency-assistant/useAgencyAI";
import { recordAgencyActivity } from "@/lib/activity/events";

/** Records page views and clicks for signed-in agency members into the central event stream. */
export function ActivityTracker() {
  const { user } = useSessionUser();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const agency = useRef<string | null>(null);
  const lastView = useRef("");
  const pathRef = useRef(path); pathRef.current = path;

  const log = (action: "viewed" | "clicked", target: string) => {
    if (!user || !agency.current) return;
    if (action === "viewed") {
      const key = `${agency.current}:${pathRef.current}`;
      if (lastView.current === key) return;
      lastView.current = key;
    }
    void recordAgencyActivity(agency.current, user.id, {
      category: "system",
      event_type: action === "viewed" ? "page.viewed" : "interaction.clicked",
      title: target.slice(0, 160),
      description: action === "viewed" ? "Page viewed" : "Interaction clicked",
      entity_type: action === "viewed" ? "page" : "interaction",
      source_module: "activity_tracker",
      path: pathRef.current,
      status: "Succeeded",
    }).catch(() => { /* Supplementary tracking never blocks the workflow. */ });
  };

  useEffect(() => {
    agency.current = null;
    lastView.current = "";
    if (!user) return;
    void supabase.from("agency_members").select("agency_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle().then(({ data }) => {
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
