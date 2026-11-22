import { useEffect, useMemo, useState } from "react";
import type { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { useTeam } from "./useTeam";
import { PageHeader } from "@/components/app/ui-bits";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Log = Tables<"agency_activity_log">;
const ACTIONS = ["all", "viewed", "clicked", "created", "changed", "deleted"];

export function AllLogsPage() {
  const team = useTeam();
  const [logs, setLogs] = useState<Log[]>([]);
  const [who, setWho] = useState("all"); const [act, setAct] = useState("all"); const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const load = async () => {
    if (!team.data) return; setLoading(true);
    let r = supabase.from("agency_activity_log").select("*").eq("agency_id", team.data.agency.id).order("created_at", { ascending: false }).limit(500);
    if (who !== "all") r = r.eq("actor_id", who);
    if (act !== "all") r = r.eq("action", act);
    const { data } = await r; setLogs(data ?? []); setLoading(false);
  };
  useEffect(() => { void load(); }, [team.data, who, act]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useMemo(() => { const s = q.toLowerCase(); return s ? logs.filter((l) => `${l.target} ${l.path} ${l.detail}`.toLowerCase().includes(s)) : logs; }, [logs, q]);

  if (team.state === "signed-out") return <p className="p-6 text-sm text-muted-foreground">Sign in to see activity logs.</p>;
  if (team.state === "no-agency") return <p className="p-6 text-sm text-muted-foreground">Create or join an agency team first (My Workspace).</p>;
  if (!team.data) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;
  const manager = team.can("team.manage");
  return (
    <div className="space-y-4">
      <PageHeader demo={false} title="All Logs" description={manager ? "Everything every team member — including you — viewed, clicked, created, changed or deleted." : "Your own activity. Only owners and managers see the whole team."}
        actions={<Button size="sm" variant="outline" onClick={() => void load()}>{loading ? "Refreshing…" : "Refresh"}</Button>} />
      <div className="flex flex-wrap gap-2">
        {manager && <Select value={who} onValueChange={setWho}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All people</SelectItem>{team.data.members.map((m) => <SelectItem key={m.user_id} value={m.user_id}>{m.display_name || m.email}</SelectItem>)}</SelectContent></Select>}
        <Select value={act} onValueChange={setAct}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent>{ACTIONS.map((a) => <SelectItem key={a} value={a}>{a === "all" ? "All actions" : a[0]!.toUpperCase() + a.slice(1)}</SelectItem>)}</SelectContent></Select>
        <Input placeholder="Search page, button, item…" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
      </div>
      <Card className="divide-y">
        {shown.length === 0 && <p className="p-6 text-sm text-muted-foreground">No activity yet.</p>}
        {shown.map((l) => (
          <div key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
            <span className="w-36 shrink-0 font-mono text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</span>
            <span className="w-36 shrink-0 truncate font-medium">{team.nameOf(l.actor_id)}</span>
            <Badge variant={["created", "changed", "deleted"].includes(l.action) ? "default" : "secondary"} className="capitalize">{l.action}</Badge>
            <span className="min-w-0 flex-1 truncate">{l.target}{l.detail && <span className="text-muted-foreground"> · {l.detail}</span>}</span>
            {l.path && <span className="font-mono text-xs text-muted-foreground">{l.path}</span>}
          </div>
        ))}
      </Card>
    </div>
  );
}
