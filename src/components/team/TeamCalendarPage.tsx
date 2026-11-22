import { useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app/ui-bits";
import { supabase } from "@/integrations/supabase/client";
import { useDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";
import { useTeam, today } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";

type Ev = { date: string; label: string; kind: "task" | "milestone" | "meeting" | "leave" };
const color = { task: "bg-new/10 text-new", milestone: "bg-primary/10 text-primary", meeting: "bg-secondary text-foreground", leave: "bg-amber-500/15 text-amber-700 dark:text-amber-300" };
export function TeamCalendarPage() {
  const team = useTeam(); const d = team.data; const meetings = useDemo((s) => s.meetings);
  const [month, setMonth] = useState(() => today().slice(0, 7)), [view, setView] = useState<"me" | "team">("me"), [lv, setLv] = useState({ start_date: "", end_date: "", kind: "Leave", note: "" });
  if (!d) return <TeamGate team={team} title="Team Calendar">{null}</TeamGate>;
  const me = d.me.user_id, teamView = view === "team" && team.can("tasks.view_all");
  const evs: Ev[] = [];
  d.tasks.filter((t) => t.deadline && (teamView || t.assignee_id === me || t.reviewer_id === me) && t.status !== "Cancelled").forEach((t) => evs.push({ date: t.deadline!, label: `${t.title}${teamView ? ` · ${team.nameOf(t.assignee_id)}` : ""}`, kind: "task" }));
  d.milestones.filter((m) => m.due).forEach((m) => evs.push({ date: m.due!, label: `◆ ${m.title}`, kind: "milestone" }));
  d.leave.filter((l) => teamView || l.user_id === me).forEach((l) => { for (let x = new Date(l.start_date); x <= new Date(l.end_date); x.setDate(x.getDate() + 1)) evs.push({ date: x.toISOString().slice(0, 10), label: `${team.nameOf(l.user_id)} · ${l.kind}`, kind: "leave" }); });
  meetings.forEach((m) => evs.push({ date: m.date, label: `${m.time} ${m.title} (demo)`, kind: "meeting" }));
  const [y, mo] = month.split("-").map(Number) as [number, number];
  const first = new Date(y, mo - 1, 1), offset = (first.getDay() + 6) % 7, days = new Date(y, mo, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => { const n = i - offset + 1; return n >= 1 && n <= days ? `${month}-${String(n).padStart(2, "0")}` : null; });
  const shift = (k: number) => { const x = new Date(y, mo - 1 + k, 1); setMonth(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`); };
  const away = d.leave.filter((l) => l.start_date <= today() && l.end_date >= today());
  return (
    <TeamGate team={team} title="Team Calendar">
      <NewHeader title="Team Calendar" description="Task deadlines, project milestones, meetings, leave and availability." actions={<>
        <Button size="sm" variant={view === "me" ? "default" : "outline"} onClick={() => setView("me")}>My calendar</Button>
        {team.can("tasks.view_all") && <Button size="sm" variant={view === "team" ? "default" : "outline"} onClick={() => setView("team")}>Team view</Button>}</>} />
      <div className="mb-3 flex items-center gap-2"><Button size="icon" variant="outline" aria-label="Previous month" onClick={() => shift(-1)}><ChevronLeft /></Button><b className="w-40 text-center">{first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</b><Button size="icon" variant="outline" aria-label="Next month" onClick={() => shift(1)}><ChevronRight /></Button>
        <span className="ml-3 flex gap-2 text-[11px]">{Object.entries(color).map(([k, c]) => <span key={k} className={cn("rounded px-1", c)}>{k}</span>)}</span></div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border bg-border text-xs">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((x) => <div key={x} className="bg-secondary p-1 text-center font-medium">{x}</div>)}
        {cells.map((c, i) => <div key={i} className={cn("min-h-24 bg-card p-1", c === today() && "ring-2 ring-inset ring-new")}>{c && <><p className="text-[10px] text-muted-foreground">{Number(c.slice(8))}</p>{evs.filter((e) => e.date === c).slice(0, 4).map((e, j) => <p key={j} className={cn("mt-0.5 truncate rounded px-1 text-[10px]", color[e.kind])} title={e.label}>{e.label}</p>)}{evs.filter((e) => e.date === c).length > 4 && <p className="text-[10px] text-muted-foreground">+{evs.filter((e) => e.date === c).length - 4} more</p>}</>}</div>)}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Panel title="Availability today">{d.members.map((m) => { const l = away.find((x) => x.user_id === m.user_id); return <p key={m.user_id} className="flex justify-between py-0.5 text-sm"><span>{m.display_name}</span><span className={l ? "text-amber-600" : "text-muted-foreground"}>{l ? `${l.kind} until ${l.end_date}` : "Available"}</span></p>; })}</Panel>
        <Panel title="Add leave / unavailability">
          <form className="grid grid-cols-2 gap-2 text-xs" onSubmit={async (e) => { e.preventDefault(); if (lv.end_date < lv.start_date) return void toast.error("End date is before start date"); const { error } = await supabase.from("team_leave").insert({ agency_id: d.agency.id, ...lv }); if (error) toast.error(error.message); else { toast.success("Saved"); setLv({ start_date: "", end_date: "", kind: "Leave", note: "" }); void team.reload(); } }}>
            <label>From<Input type="date" required value={lv.start_date} onChange={(e) => setLv({ ...lv, start_date: e.target.value })} /></label>
            <label>To<Input type="date" required value={lv.end_date} onChange={(e) => setLv({ ...lv, end_date: e.target.value })} /></label>
            <label>Type<select className="mt-1 h-9 w-full rounded-md border bg-background px-2" value={lv.kind} onChange={(e) => setLv({ ...lv, kind: e.target.value })}>{["Leave", "Sick leave", "Holiday", "Out of office", "Half day"].map((k) => <option key={k}>{k}</option>)}</select></label>
            <label>Note<Input value={lv.note} onChange={(e) => setLv({ ...lv, note: e.target.value })} /></label>
            <Button className="col-span-2" size="sm">Save</Button>
          </form>
          <p className="mt-2 text-[11px] text-muted-foreground">Meetings come from the existing (demo) meetings module.</p>
        </Panel>
      </div>
    </TeamGate>
  );
}
