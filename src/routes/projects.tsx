import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSessionState } from "@/hooks/useSessionState";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Repeat, ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader, StatusBadge, Avatar, Panel, Kpi, EmptyState } from "@/components/app/ui-bits";
import { TaskDialog } from "@/components/app/forms";
import { SortHead } from "@/components/app/SortHead";
import { useSort } from "@/components/app/sort";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDemo } from "@/lib/demo/store";
import { TASK_STATUSES, TODAY, type Task, type TaskStatus } from "@/lib/demo/data";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";
import { activeDemoProjectNames, filterDemoTasks } from "@/lib/demo/dashboardFilters";

export const Route = createFileRoute("/projects")({
  validateSearch: z.object({ view: z.string().optional(), project: z.string().optional(), task: z.string().optional(), client: z.string().optional(), tab: z.string().optional() }),
  head: () => seo("Projects & Tasks", "Kanban, list and calendar views for agency projects and recurring tasks."),
  component: Projects,
});

function Projects() {
  const s = useDemo();
  const nav = useNavigate();
  const search = Route.useSearch();
  const client = search.client ?? "all", project = search.project ?? "", tab = search.tab ?? "kanban";
  const [open, setOpen] = useSessionState("task-open", false);
  const [edit, setEdit] = useSessionState<Task | undefined>("task-edit", undefined);
  const [drag, setDrag] = useState<string | null>(null);
  const [month, setMonth] = useSessionState("month", 10);
  const base = useMemo(() => s.tasks.filter((t) => client === "all" || t.clientId === client), [s.tasks, client]);
  const tasks = useMemo(() => filterDemoTasks(base, search.view, TODAY).filter((t) => !project || t.project === project), [base, search.view, project]);
  const sort = useSort<Task>(tasks, "due", "asc");
  const cn2 = (id: string) => s.clients.find((c) => c.id === id)?.name ?? "";
  const move = (id: string, status: TaskStatus) => { s.update("tasks", (l) => l.map((t) => (t.id === id ? { ...t, status } : t))); toast(`Moved to ${status}`); };
  const projects = search.view === "active-projects" ? activeDemoProjectNames(base) : Array.from(new Set(base.map((t) => t.project))).filter((p) => !project || p === project);
  const openEdit = (t: Task) => { setEdit(t); setOpen(true); };
  const changeOpen = (o: boolean) => {
    setOpen(o);
    if (!o && search["task"]) void nav({ to: "/projects", search: (prev) => { const next = { ...prev }; delete next["task"]; return next; }, replace: true });
  };
  useEffect(() => {
    if (!search.task) return;
    const selected = s.tasks.find((t) => t.id === search.task);
    if (selected) { setEdit(selected); setOpen(true); }
  }, [search.task, s.tasks]);

  const Card = ({ t }: { t: Task }) => (
    <div draggable onDragStart={() => setDrag(t.id)} onClick={() => openEdit(t)} className="cursor-pointer rounded-md border bg-card p-3 shadow-xs transition hover:border-primary/40">
      <div className="flex items-start justify-between gap-2"><p className="text-sm font-medium leading-snug">{t.title}</p><StatusBadge status={t.priority} /></div>
      <p className="mt-1 text-xs text-muted-foreground">{cn2(t.clientId)} · {t.project}</p>
      <div className="mt-3 flex items-center justify-between text-xs"><span className="flex items-center gap-1.5"><Avatar name={t.assignee} className="size-5 text-[9px]" />{t.assignee.split(" ")[0]}</span>
        <span className={cn("flex items-center gap-1", t.due < TODAY && t.status !== "Completed" ? "font-medium text-destructive" : "text-muted-foreground")}>{t.recurring && <Repeat className="size-3" />}{fmtDate(t.due).slice(0, 6)}</span></div>
      <Select value={t.status} onValueChange={(v) => move(t.id, v as TaskStatus)}>
        <SelectTrigger className="mt-2 h-7 text-xs md:hidden" onClick={(e) => e.stopPropagation()}><SelectValue /></SelectTrigger>
        <SelectContent>{TASK_STATUSES.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );

  const first = new Date(2026, month, 1);
  const startDay = (first.getDay() + 6) % 7;
  const days = new Date(2026, month + 1, 0).getDate();

  return (
    <>
      <PageHeader title="Projects & Tasks" description="Plan and track client work. Drag cards between columns to update status." actions={<>
        <Select value={client} onValueChange={(client) => void nav({ to: "/projects", search: (prev) => ({ ...prev, client }), replace: true })}><SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All clients</SelectItem>{s.clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select>
        <Button size="sm" onClick={() => { setEdit(undefined); setOpen(true); }}><Plus className="size-3.5" />New task</Button></>} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {TASK_STATUSES.map((st) => <Kpi key={st} label={st} value={String(tasks.filter((t) => t.status === st).length)} />)}
      </div>
      <Panel title="Project overview" className="mb-4" bodyClass="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {projects.slice(0, 8).map((p) => { const pt = s.tasks.filter((t) => t.project === p); const done = pt.filter((t) => t.status === "Completed").length; return (
          <Link key={p} to="/projects" search={{ project: p }} aria-label={`Open project ${p}`} className="block rounded-md border p-3 transition hover:border-primary/40 hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><p className="truncate text-sm font-medium">{p}</p><p className="text-xs text-muted-foreground">{done}/{pt.length} tasks done</p><div className="mt-2 h-1.5 rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${(done / pt.length) * 100}%` }} /></div></Link>
        ); })}
      </Panel>
      <Tabs value={tab} onValueChange={(tab) => void nav({ to: "/projects", search: (prev) => ({ ...prev, tab }), replace: true })}>
        <TabsList><TabsTrigger value="kanban">Kanban</TabsTrigger><TabsTrigger value="list">List</TabsTrigger><TabsTrigger value="calendar">Calendar</TabsTrigger></TabsList>
        <TabsContent value="kanban" className="mt-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {TASK_STATUSES.map((st) => (
              <div key={st} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag) move(drag, st); setDrag(null); }} className="rounded-lg border bg-secondary/40 p-2">
                <div className="flex items-center justify-between px-1 pb-2"><p className="text-xs font-semibold">{st}</p><span className="text-xs text-muted-foreground">{tasks.filter((t) => t.status === st).length}</span></div>
                <div className="space-y-2">{tasks.filter((t) => t.status === st).map((t) => <Card key={t.id} t={t} />)}
                  {!tasks.some((t) => t.status === st) && <p className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">Drop tasks here</p>}</div>
              </div>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="list" className="mt-4">
          {tasks.length ? <div className="overflow-x-auto rounded-lg border bg-card"><Table><TableHeader><TableRow>
            <SortHead k="title" label="Task" s={sort} /><SortHead k="clientId" label="Client" s={sort} /><SortHead k="assignee" label="Assignee" s={sort} /><SortHead k="priority" label="Priority" s={sort} /><SortHead k="due" label="Due" s={sort} /><SortHead k="status" label="Status" s={sort} />
          </TableRow></TableHeader><TableBody>{sort.sorted.map((t) => (
            <TableRow key={t.id} className="cursor-pointer" onClick={() => openEdit(t)}><TableCell className="font-medium">{t.title}{t.recurring && <span className="ml-2 inline-flex items-center gap-0.5 text-[11px] text-muted-foreground"><Repeat className="size-3" />{t.recurring}</span>}</TableCell><TableCell>{cn2(t.clientId)}</TableCell><TableCell>{t.assignee}</TableCell><TableCell><StatusBadge status={t.priority} /></TableCell><TableCell className={cn("whitespace-nowrap", t.due < TODAY && t.status !== "Completed" && "text-destructive")}>{fmtDate(t.due)}</TableCell><TableCell><StatusBadge status={t.status} /></TableCell></TableRow>
          ))}</TableBody></Table></div> : <EmptyState title="No tasks" hint="Create a task to get started." />}
        </TabsContent>
        <TabsContent value="calendar" className="mt-4">
          <Panel title={first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })} action={<div className="flex gap-1"><Button size="icon" variant="outline" className="size-7" aria-label="Previous month" onClick={() => setMonth(month - 1)}><ChevronLeft className="size-3.5" /></Button><Button size="icon" variant="outline" className="size-7" aria-label="Next month" onClick={() => setMonth(month + 1)}><ChevronRight className="size-3.5" /></Button></div>} bodyClass="p-0">
            <div className="grid grid-cols-7 border-b text-center text-[11px] text-muted-foreground">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-1.5">{d}</div>)}</div>
            <div className="grid grid-cols-7">{Array.from({ length: startDay + days }, (_, i) => { const d = i - startDay + 1; const iso = d > 0 ? `2026-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` : ""; const dt = tasks.filter((t) => t.due === iso); return (
              <div key={i} className={cn("min-h-20 border-b border-r p-1", iso === TODAY && "bg-accent/50")}>{d > 0 && <><p className="text-[11px] text-muted-foreground">{d}</p>{dt.map((t) => <button key={t.id} onClick={() => openEdit(t)} className="mt-0.5 block w-full truncate rounded bg-primary/10 px-1 text-left text-[10px] text-accent-foreground">{t.title}</button>)}</>}</div>
            ); })}</div>
          </Panel>
        </TabsContent>
      </Tabs>
      <TaskDialog open={open} onOpenChange={changeOpen} {...(edit ? { task: edit } : {})} />
    </>
  );
}
