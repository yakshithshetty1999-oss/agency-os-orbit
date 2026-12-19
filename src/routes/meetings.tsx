import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSessionState } from "@/hooks/useSessionState";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, ChevronLeft, ChevronRight, Clock, Users, Bell } from "lucide-react";
import { PageHeader, Panel, Avatar, EmptyState } from "@/components/app/ui-bits";
import { MeetingDialog } from "@/components/app/MeetingDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDemo, uid } from "@/lib/demo/store";
import { TODAY } from "@/lib/demo/data";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/meetings")({
  validateSearch: z.object({ meeting: z.string().optional() }),
  head: () => seo("Meetings & Calendar", "Client and internal meetings, notes, participants, reminders and follow-up tasks."),
  component: Meetings,
});

function Meetings() {
  const s = useDemo();
  const nav = useNavigate();
  const search = Route.useSearch();
  const [open, setOpen] = useSessionState("meeting-open", false);
  const [month, setMonth] = useState(10);
  const [filter, setFilter] = useSessionState("filter", "all");
  const sel = search.meeting ?? "m1";
  const setSel = (meeting: string) => void nav({ to: "/meetings", search: { meeting }, replace: true });
  const [fu, setFu] = useSessionState(`follow-up:${search.meeting ?? "m1"}`, "");
  const list = s.meetings.filter((m) => filter === "all" || m.type === filter).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const m = s.meetings.find((x) => x.id === sel);
  const first = new Date(2026, month, 1); const start = (first.getDay() + 6) % 7; const days = new Date(2026, month + 1, 0).getDate();
  const cn2 = (id?: string) => s.clients.find((c) => c.id === id)?.name;
  const upd = (patch: Partial<NonNullable<typeof m>>) => m && s.update("meetings", (l) => l.map((x) => (x.id === m.id ? { ...x, ...patch } : x)));
  useEffect(() => { if (m) setMonth(new Date(m.date).getMonth()); }, [m?.date]);

  return (
    <>
      <PageHeader title="Meetings & Calendar" description="Plan client and internal meetings, capture notes and turn follow-ups into tasks." actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="size-3.5" />Schedule meeting</Button>} />
      <Tabs value={filter} onValueChange={setFilter} className="mb-4"><TabsList><TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="Client">Client</TabsTrigger><TabsTrigger value="Internal">Internal</TabsTrigger></TabsList></Tabs>
      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <Panel title={first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })} action={<div className="flex gap-1"><Button size="icon" variant="outline" className="size-7" aria-label="Previous month" onClick={() => setMonth(month - 1)}><ChevronLeft className="size-3.5" /></Button><Button size="icon" variant="outline" className="size-7" aria-label="Next month" onClick={() => setMonth(month + 1)}><ChevronRight className="size-3.5" /></Button></div>} bodyClass="p-0">
          <div className="grid grid-cols-7 border-b text-center text-[11px] text-muted-foreground">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-1.5">{d}</div>)}</div>
          <div className="grid grid-cols-7">{Array.from({ length: start + days }, (_, i) => { const d = i - start + 1; const iso = d > 0 ? `2026-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` : ""; return (
            <div key={i} className={cn("min-h-20 border-b border-r p-1", iso === TODAY && "bg-accent/50")}>{d > 0 && <><p className="text-[11px] text-muted-foreground">{d}</p>{list.filter((x) => x.date === iso).map((x) => <button key={x.id} onClick={() => setSel(x.id)} className={cn("mt-0.5 block w-full truncate rounded px-1 text-left text-[10px]", x.type === "Client" ? "bg-primary/15 text-accent-foreground" : "bg-secondary text-foreground", sel === x.id && "ring-1 ring-primary")}>{x.time} {x.title}</button>)}</>}</div>
          ); })}</div>
        </Panel>
        <div className="space-y-4">
          {m ? <Panel title={m.title} description={`${m.type} meeting${cn2(m.clientId) ? ` · ${cn2(m.clientId)}` : ""}`}>
            <div className="space-y-2 text-sm"><p className="flex items-center gap-2"><Clock className="size-3.5 text-muted-foreground" />{fmtDate(m.date)} at {m.time}</p>
              <div className="flex items-center gap-2"><Users className="size-3.5 text-muted-foreground" /><div className="flex flex-wrap gap-1">{m.participants.map((p) => <Badge key={p} variant="secondary" className="gap-1 font-normal"><Avatar name={p} className="size-4 text-[8px]" />{p}</Badge>)}</div></div></div>
            <p className="mt-4 mb-1 text-xs font-medium">Meeting notes</p>
            <Textarea value={m.notes} onChange={(e) => upd({ notes: e.target.value })} placeholder="Type notes — saved automatically" className="min-h-24" />
            <p className="mt-4 mb-1 text-xs font-medium">Follow-up tasks</p>
            <ul className="space-y-1">{m.followUps.map((f) => <li key={f} className="rounded bg-secondary px-2 py-1 text-xs">{f}</li>)}</ul>
            <div className="mt-2 flex gap-2"><Input value={fu} onChange={(e) => setFu(e.target.value)} placeholder="Add follow-up" className="h-8 text-sm" />
              <Button size="sm" disabled={!fu.trim()} onClick={() => { upd({ followUps: [...m.followUps, fu.trim()] }); s.update("tasks", (l) => [{ id: uid("t"), title: fu.trim(), clientId: m.clientId ?? s.clients[0]?.id ?? "", assignee: m.participants[0] ?? "Yakshith Shetty", status: "Not Started", priority: "Medium", due: "2026-11-28", project: "Meeting follow-ups" }, ...l]); setFu(""); toast.success("Follow-up added and created as a task"); }}>Add</Button></div>
            <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => toast.success("Reminder set for 30 minutes before (demo)")}><Bell className="size-3.5" />Remind me</Button>
          </Panel> : <EmptyState title="Select a meeting" hint="Click a meeting on the calendar to see details and notes." />}
          <Panel title="Upcoming" bodyClass="p-0">{list.filter((x) => x.date >= TODAY).map((x) => <button key={x.id} onClick={() => setSel(x.id)} className="flex w-full items-center gap-3 border-b px-4 py-2.5 text-left text-sm last:border-0 hover:bg-secondary"><span className="w-14 text-xs text-muted-foreground">{fmtDate(x.date).slice(0, 6)}</span><span className="flex-1 truncate">{x.title}</span><Badge variant="outline" className="font-normal">{x.type}</Badge></button>)}</Panel>
        </div>
      </div>
      <MeetingDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
