import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useBrandLogs } from "@/lib/brand/logs";

export function BrandActivityTracker({ workspaceId, actor, role }: { workspaceId: string; actor: string; role: string }) {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const add = useBrandLogs((s) => s.add), ensureSeed = useBrandLogs((s) => s.ensureSeed);
  useEffect(() => { ensureSeed(workspaceId); }, [workspaceId, ensureSeed]);
  useEffect(() => {
    add({ workspaceId, actor, role, action: "viewed", detail: `Opened ${document.title.split(" · ")[0] || path}`, path });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, workspaceId]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest("button,a,[role=button],[role=tab]");
      if (!el) return;
      const label = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
      if (!label) return;
      add({ workspaceId, actor, role, action: "clicked", detail: `Clicked “${label}”`, path: window.location.pathname });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [add, workspaceId, actor, role]);
  return null;
}
