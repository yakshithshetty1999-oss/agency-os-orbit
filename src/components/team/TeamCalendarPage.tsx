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

type Ev = { date: string; label: string; kind: "task" | "milestone" | "meeting" | "leave"; time?: string; details?: string; demo?: boolean };
const color = { task: "bg-new/10 text-new", milestone: "bg-primary/10 text-primary", meeting: "bg-secondary text-foreground", leave: "bg-amber-500/15 text-amber-700 dark:text-amber-300" };
const dayLabel = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

export function TeamCalendarPage() {
  const team = useTeam(); const d = team.data; const meetings = useDemo((s) => s.meetings); const clients = useDemo((s) => s.clients);
  const [month, setMonth] = useState(() => today().slice(0, 7)), [view, setView] = useState<"me" | "team">("me"), [lv, setLv] = useState({ start_date: "", end_date: "", kind: "Leave", note: "" });
  if (!d) return <TeamGate team={team} title="Team Calendar">{null}</TeamGate>;
  const me = d.me.user_id, teamView = view === "team" && team.can("tasks.view_all");
  const evs: Ev[] = [];
  d.tasks.filter((t) => t.deadline && (teamView || t.assignee_id === me || t.reviewer_id === me) && t.status !== "Cancelled").forEach((t) => {
    const client = clients.find((c) => c.id === t.client_id)?.name ?? "Internal";
    evs.push({ date: t.deadline!, label: `${t.title}${teamView ? ` · ${team.nameOf(t.assignee_id)}` : ""}`, details: `${client} · ${team.nameOf(t.assignee_id)}`, kind: "task" });
  });
  d.milestones.filter((m) => m.due).forEach((m) => {
    const project = d.projects.find((p) => p.id === m.project_id)?.name;
    evs.push({ date: m.due!, label: `◆ ${m.title}`, details: project ? `Project · ${project}` : "Project milestone", kind: "milestone" });
  });
  d.leave.filter((l) => teamView || l.user_id === me).forEach((l) => {
    const start = new Date(`${l.start_date}T00:00:00Z`), end = new Date(`${l.end_date}T00:00:00Z`);
    for (let x = start; x <= end; x.setUTCDate(x.getUTCDate() + 1)) evs.push({ date: x.toISOString().slice(0, 10), label: `${team.nameOf(l.user_id)} · ${l.kind}`, details: team.nameOf(l.user_id), kind: "leave" });
  });
  meetings.forEach((m) => {
    const client = clients.find((c) => c.id === m.clientId)?.name;
    evs.push({ date: m.date, time: m.time, label: m.title, details: [client ?? (m.type === "Internal" ? "Internal" : "Client meeting"), m.participants.join(", ")].filter(Boolean).join(" · "), kind: "meeting", demo: true });
  });
  const [y, mo] = month.split("-").map(Number) as [number, number];
  const first = new Date(y, mo - 1, 1), offset = (first.getDay() + 6) % 7, days = new Date(y, mo, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => { const n = i - offset + 1; return n >= 1 && n <= days ? `${month}-${String(n).padStart(2, "0")}` : null; });
  const shift = (k: number) => { const x = new Date(y, mo - 1 + k, 1); setMonth(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`); };
  const away = d.leave.filter((l) => l.start_date <= today() && l.end_date >= today());
  const monthEvents = evs.filter((e) => e.date.startsWith(`${month}-`)).sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
  const agendaDays = [...new Set(monthEvents.map((e) => e.date))];
  return (
    <TeamGate team={team} title="Team Calendar">
      <NewHeader title="Team Calendar" description="Task deadlines, project milestones, meetings, leave and availability." actions={<>
        <Button size="sm" variant={view === "me" ? "default" : "outline"} onClick={() => setView("me")}>My calendar</Button>
        {team.can("tasks.view_all") && <Button size="sm" variant={view === "team" ? "default" : "outline"} onClick={() => setView("team")}>Team view</Button>}</>} />
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-start"><Button size="icon" variant="outline" aria-label="Previous month" onClick={() => shift(-1)}><ChevronLeft /></Button><b className="min-w-0 flex-1 text-center sm:w-40 sm:flex-none">{first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</b><Button size="icon" variant="outline" aria-label="Next month" onClick={() => shift(1)}><ChevronRight /></Button></div>
        <div className="flex flex-wrap gap-2 text-xs" aria-label="Calendar event types">{Object.entries(color).map(([k, c]) => <span key={k} className={cn("rounded px-2 py-1 capitalize", c)}>{k}</span>)}</div>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">Calendar dates follow today in Asia/Kolkata. Meeting entries are labelled demo samples.</p>
      <div className="hidden grid-cols-7 gap-px overflow-hidden rounded-lg border bg-border text-xs min-[640px]:grid">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((x) => <div key={x} className="bg-secondary p-2 text-center font-medium">{x}</div>)}
        {cells.map((c, i) => <div key={i} className={cn("min-h-24 min-w-0 bg-card p-1", c === today() && "ring-2 ring-inset ring-new")}>{c && <><p className="text-xs text-muted-foreground">{Number(c.slice(8))}</p>{evs.filter((e) => e.date === c).slice(0, 4).map((e, j) => <p key={j} className={cn("mt-0.5 truncate rounded px-1 py-0.5 text-[11px]", color[e.kind])} title={`${e.demo ? "Demo sample · " : ""}${e.time ? `${e.time} · ` : ""}${e.label}`}>{e.demo ? "Demo · " : ""}{e.time ? `${e.time} ` : ""}{e.label}</p>)}{evs.filter((e) => e.date === c).length > 4 && <p className="text-[11px] text-muted-foreground">+{evs.filter((e) => e.date === c).length - 4} more</p>}</>}</div>)}
      </div>
      <section className="space-y-3 min-[640px]:hidden" aria-label="Calendar agenda">
        {agendaDays.length ? agendaDays.map((date) => <div key={date} className="rounded-lg border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold">{dayLabel(date)}{date === today() && <span className="ml-2 text-xs font-medium text-new">Today</span>}</h2>
          <ul className="space-y-3">{monthEvents.filter((e) => e.date === date).map((e, i) => <li key={`${e.kind}-${e.label}-${i}`} className="flex min-w-0 items-start gap-3">
            <span aria-hidden="true" className={cn("mt-1.5 size-2 shrink-0 rounded-full", e.kind === "task" ? "bg-new" : e.kind === "milestone" ? "bg-primary" : e.kind === "leave" ? "bg-amber-500" : "bg-muted-foreground")} />
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="break-words text-sm font-medium">{e.label}</p><span className={cn("rounded px-2 py-0.5 text-xs capitalize", color[e.kind])}>{e.kind}</span>{e.demo && <span className="rounded border px-2 py-0.5 text-xs text-muted-foreground">Demo sample</span>}</div>
              {e.time && <p className="mt-1 text-sm text-muted-foreground">{e.time}</p>}{e.details && <p className="mt-1 break-words text-sm text-muted-foreground">{e.details}</p>}
            </div>
          </li>)}</ul>
        </div>) : <Panel title="No events this month"><p className="text-sm text-muted-foreground">There are no scheduled tasks, milestones, leave or demo meetings in this month.</p></Panel>}
      </section>
      <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
        <Panel className="min-w-0" title="Availability today">{d.members.map((m) => { const l = away.find((x) => x.user_id === m.user_id); return <p key={m.user_id} className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-1 text-sm"><span className="min-w-0 break-words">{m.display_name}</span><span className={cn("break-words", l ? "text-amber-600" : "text-muted-foreground")}>{l ? `${l.kind} until ${l.end_date}` : "Available"}</span></p>; })}</Panel>
        <Panel className="min-w-0" title="Add leave / unavailability">
          <form className="grid grid-cols-1 gap-3 text-sm min-[24rem]:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); if (lv.end_date < lv.start_date) return void toast.error("End date is before start date"); const { error } = await supabase.from("team_leave").insert({ agency_id: d.agency.id, ...lv }); if (error) toast.error(error.message); else { toast.success("Saved"); setLv({ start_date: "", end_date: "", kind: "Leave", note: "" }); void team.reload(); } }}>
            <label>From<Input type="date" required value={lv.start_date} onChange={(e) => setLv({ ...lv, start_date: e.target.value })} /></label>
            <label>To<Input type="date" required value={lv.end_date} onChange={(e) => setLv({ ...lv, end_date: e.target.value })} /></label>
            <label>Type<select className="mt-1 h-10 w-full rounded-md border bg-background px-3" value={lv.kind} onChange={(e) => setLv({ ...lv, kind: e.target.value })}>{["Leave", "Sick leave", "Holiday", "Out of office", "Half day"].map((k) => <option key={k}>{k}</option>)}</select></label>
            <label>Note<Input value={lv.note} onChange={(e) => setLv({ ...lv, note: e.target.value })} /></label>
            <Button className="min-h-10 min-[24rem]:col-span-2" size="sm">Save</Button>
          </form>
        </Panel>
      </div>
    </TeamGate>
  );
}
