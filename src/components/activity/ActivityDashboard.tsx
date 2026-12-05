import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, ExternalLink, RotateCcw, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  activityCategories,
  chronologicalGroup,
  emptyActivityFilters,
  filterActivity,
  summaryCategories,
  uniqueValues,
  type ActivityEntry,
  type ActivityFilters,
} from "@/lib/activity/model";

const PAGE_SIZE = 25;
const categoryName = (value: string) => activityCategories.find(([id]) => id === value)?.[1] ?? value.replaceAll("_", " ");
const eventName = (value: string) => value.replaceAll("_", " ").replaceAll(".", " · ");

function csvCell(value: unknown) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`; // stop spreadsheets running formulas
  return `"${text.replaceAll('"', '""')}"`;
}

type Props = {
  eyebrow: string;
  description: string;
  entries: ActivityEntry[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
  onRefresh: () => void;
  onExport?: (() => void) | undefined;
};

export function ActivityDashboard({ eyebrow, description, entries, loading, loaded, error, onRefresh, onExport }: Props) {
  const [filters, setFilters] = useState<ActivityFilters>(emptyActivityFilters);
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ActivityEntry | null>(null);
  const real = useMemo(() => entries.filter((entry) => !entry.demo), [entries]);
  const demos = useMemo(() => entries.filter((entry) => entry.demo), [entries]);
  const set = <K extends keyof ActivityFilters>(key: K, value: ActivityFilters[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };
  const filtered = useMemo(() => {
    const rows = filterActivity(real, filters);
    return rows.sort((a, b) => (Date.parse(b.occurred_at) - Date.parse(a.occurred_at)) * (sort === "newest" ? 1 : -1));
  }, [real, filters, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const grouped = useMemo(() => {
    const groups = new Map<string, ActivityEntry[]>();
    for (const row of pageRows) {
      const group = chronologicalGroup(row.occurred_at);
      groups.set(group, [...(groups.get(group) ?? []), row]);
    }
    return Array.from(groups.entries());
  }, [pageRows]);
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);

  const people = uniqueValues(real, (entry) => entry.actor_id);
  const personName = (id: string) => real.find((entry) => entry.actor_id === id)?.actor_name ?? "Former member";
  const roles = uniqueValues(real, (entry) => entry.actor_role);
  const clients = uniqueValues(real, (entry) => entry.client_id);
  const clientName = (id: string) => real.find((entry) => entry.client_id === id)?.client_name ?? id;
  const projects = uniqueValues(real, (entry) => entry.project_id);
  const projectName = (id: string) => real.find((entry) => entry.project_id === id)?.project_name ?? "Linked project";
  const tasks = uniqueValues(real, (entry) => entry.task_id);
  const taskName = (id: string) => real.find((entry) => entry.task_id === id)?.task_name ?? "Linked task";
  const modules = uniqueValues(real, (entry) => entry.source_module);
  const eventTypes = uniqueValues(real, (entry) => entry.event_type);
  const statuses = uniqueValues(real, (entry) => entry.status);

  const exportRows = () => {
    const keys = ["occurred_at", "product_scope", "actor_name", "actor_role", "category", "event_type", "title", "description", "client_name", "project_name", "task_name", "source_module", "status", "path"];
    const csv = [keys.join(","), ...filtered.map((row) => keys.map((key) => csvCell(row[key as keyof ActivityEntry])).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${eyebrow.toLowerCase().replaceAll(" ", "-")}-${filters.view}-logs.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    onExport?.();
  };
  const reset = () => { setFilters(emptyActivityFilters); setSort("newest"); setPage(1); };
  const select = (value: string, current: string, onChange: (value: string) => void, options: [string, string][], className = "w-44") => (
    <Select value={current} onValueChange={onChange}><SelectTrigger className={className}><SelectValue /></SelectTrigger><SelectContent>
      {options.map(([id, label]) => <SelectItem key={id} value={id}>{label}</SelectItem>)}
    </SelectContent></Select>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div><p className="mb-1 text-xs font-medium text-muted-foreground">{eyebrow}</p><h1 className="text-2xl font-semibold">All Logs</h1><p className="mt-1.5 max-w-3xl text-sm text-muted-foreground">{description}</p></div>
        <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-muted-foreground">Realtime updates</span><Button size="sm" variant="outline" onClick={onRefresh}>{loading ? "Refreshing…" : "Refresh"}</Button><Button size="sm" variant="outline" onClick={exportRows} disabled={!filtered.length}><Download className="size-3.5" />Export CSV</Button></div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        {summaryCategories.map(([id, label]) => {
          const count = real.filter((entry) => !entry.is_audit && (id === "all" || (id === "system" ? ["system", "automation", "security", "finance"].includes(entry.category) : entry.category === id))).length;
          return <button key={id} onClick={() => { set("category", id); set("view", "activity"); }} className={`rounded-lg border bg-card p-3 text-left transition hover:border-primary/50 hover:bg-accent/40 ${filters.category === id ? "border-primary bg-accent/40" : ""}`}><span className="block text-xs text-muted-foreground">{label}</span><span className="mt-1 block text-2xl font-semibold tabular-nums">{count}</span></button>;
        })}
      </div>

      <Tabs value={filters.view} onValueChange={(value) => set("view", value as ActivityFilters["view"])}><TabsList><TabsTrigger value="activity">Activity Timeline</TabsTrigger><TabsTrigger value="audit">Audit Logs</TabsTrigger></TabsList></Tabs>

      <Card className="space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1"><Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" /><Input aria-label="Global activity search" value={filters.search} onChange={(event) => set("search", event.target.value)} placeholder="Search activity, actor, client or record…" className="pl-8 pr-8" />{filters.search && <button aria-label="Clear search" onClick={() => set("search", "")} className="absolute right-2.5 top-2.5 text-muted-foreground"><X className="size-4" /></button>}</div>
          {select("category", filters.category, (value) => set("category", value), activityCategories.map(([id, label]) => [id, label]), "w-48")}
          {select("actor", filters.actor, (value) => set("actor", value), [["all", "All people"], ...people.map((id): [string, string] => [id, personName(id)])])}
          {select("sort", sort, (value) => setSort(value as "newest" | "oldest"), [["newest", "Newest first"], ["oldest", "Oldest first"]], "w-40")}
          <Button size="sm" variant="ghost" onClick={reset}><RotateCcw className="size-3.5" />Reset filters</Button>
        </div>
        <details className="rounded-md border p-3">
          <summary className="cursor-pointer text-xs font-medium">Advanced filters</summary>
          <div className="mt-3 flex flex-wrap gap-2">
            {select("role", filters.role, (value) => set("role", value), [["all", "All roles"], ...roles.map((id): [string, string] => [id, id || "Unknown role"])])}
            {select("client", filters.client, (value) => set("client", value), [["all", "All clients / brands"], ...clients.map((id): [string, string] => [id, clientName(id)])])}
            {select("project", filters.project, (value) => set("project", value), [["all", "All projects"], ...projects.map((id): [string, string] => [id, projectName(id)])])}
            {select("task", filters.task, (value) => set("task", value), [["all", "All tasks"], ...tasks.map((id): [string, string] => [id, taskName(id)])])}
            {select("module", filters.module, (value) => set("module", value), [["all", "All modules"], ...modules.map((id): [string, string] => [id, id])])}
            {select("event", filters.eventType, (value) => set("eventType", value), [["all", "All event types"], ...eventTypes.map((id): [string, string] => [id, eventName(id)])], "w-56")}
            {select("status", filters.status, (value) => set("status", value), [["all", "All statuses"], ...statuses.map((id): [string, string] => [id, id])])}
            <Input aria-label="From date" type="date" value={filters.from} onChange={(event) => set("from", event.target.value)} className="w-40" />
            <Input aria-label="To date" type="date" value={filters.to} onChange={(event) => set("to", event.target.value)} className="w-40" />
          </div>
        </details>
      </Card>

      {error && <p className="rounded-md border border-destructive/40 p-4 text-sm text-destructive">Couldn’t load activity: {error}</p>}
      {!error && !loaded && <Card className="p-6 text-sm text-muted-foreground">Loading activity…</Card>}
      {!error && loaded && <div className="space-y-5">
        {grouped.map(([group, rows]) => <section key={group}>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group}</h2>
          <Card className="divide-y">{rows.map((entry) => <button key={entry.id} onClick={() => setSelected(entry)} className="flex w-full flex-col gap-2 px-4 py-3 text-left transition hover:bg-accent/30 sm:flex-row sm:items-center">
            <span className="w-36 shrink-0 text-xs text-muted-foreground">{new Date(entry.occurred_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{entry.title}</span><span className="block truncate text-xs text-muted-foreground">{entry.actor_name} · {entry.actor_role || "Member"}{entry.client_name ? ` · ${entry.client_name}` : ""}{entry.task_name ? ` · ${entry.task_name}` : ""}</span></span>
            <Badge variant="secondary">{categoryName(entry.category)}</Badge><Badge variant="outline">{entry.status}</Badge>
          </button>)}</Card>
        </section>)}
        {!filtered.length && <Card className="p-8 text-center text-sm text-muted-foreground">No {filters.view === "audit" ? "audit" : "activity"} records match your filters.</Card>}
      </div>}

      {filtered.length > 0 && <div className="flex items-center justify-between text-xs text-muted-foreground"><span>{filtered.length} records · page {page} of {pageCount}</span><div className="flex gap-1"><Button size="icon" variant="outline" className="size-8" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft className="size-4" /></Button><Button size="icon" variant="outline" className="size-8" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}><ChevronRight className="size-4" /></Button></div></div>}

      {demos.length > 0 && filters.view === "activity" && <section><div className="mb-2"><h2 className="text-sm font-semibold">Demo browser records <Badge variant="outline" className="ml-2">Demo</Badge></h2><p className="text-xs text-muted-foreground">Labelled sample/local history is preserved separately and excluded from every real count and CSV export.</p></div><Card className="divide-y">{demos.slice(0, 30).map((entry) => <div key={entry.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-sm"><span className="w-36 text-xs text-muted-foreground">{new Date(entry.occurred_at).toLocaleDateString("en-IN")}</span><span className="min-w-0 flex-1 truncate">{entry.title} · <span className="text-muted-foreground">{entry.actor_name}</span></span><Badge variant="outline">Demo</Badge></div>)}</Card></section>}

      <Sheet open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}><SheetContent className="overflow-y-auto sm:max-w-lg">{selected && <><SheetHeader><SheetTitle>{selected.title}</SheetTitle><SheetDescription>{eventName(selected.event_type)}</SheetDescription></SheetHeader><div className="mt-6 space-y-4 text-sm">
        <div><p className="text-xs font-medium text-muted-foreground">Full description</p><p className="mt-1">{selected.description || "No additional description"}</p></div>
        <div className="grid grid-cols-2 gap-4"><div><p className="text-xs text-muted-foreground">User</p><p className="mt-1 font-medium">{selected.actor_name}</p></div><div><p className="text-xs text-muted-foreground">Role</p><p className="mt-1">{selected.actor_role || "Member"}</p></div><div><p className="text-xs text-muted-foreground">Date and time</p><p className="mt-1">{new Date(selected.occurred_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "full", timeStyle: "long" })}</p></div><div><p className="text-xs text-muted-foreground">Result</p><p className="mt-1">{selected.status}</p></div><div><p className="text-xs text-muted-foreground">Client / Brand</p><p className="mt-1">{selected.client_name ?? "—"}</p></div><div><p className="text-xs text-muted-foreground">Project</p><p className="mt-1">{selected.project_name ?? "—"}</p></div><div><p className="text-xs text-muted-foreground">Task</p><p className="mt-1">{selected.task_name ?? "—"}</p></div><div><p className="text-xs text-muted-foreground">Category</p><p className="mt-1">{categoryName(selected.category)}</p></div><div><p className="text-xs text-muted-foreground">Source module</p><p className="mt-1">{selected.source_module}</p></div><div><p className="text-xs text-muted-foreground">Product</p><p className="mt-1">{selected.product_scope === "agency_os" ? "Agency OS" : "Brand OS"}</p></div></div>
        <div><p className="text-xs font-medium text-muted-foreground">Relevant metadata</p><pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 text-xs">{JSON.stringify(selected.metadata, null, 2)}</pre></div>
        {(selected.previous_value || selected.new_value) && <div className="grid gap-3 sm:grid-cols-2"><div><p className="text-xs font-medium text-muted-foreground">Previous value</p><pre className="mt-1 whitespace-pre-wrap rounded-md bg-muted p-3 text-xs">{JSON.stringify(selected.previous_value, null, 2)}</pre></div><div><p className="text-xs font-medium text-muted-foreground">New value</p><pre className="mt-1 whitespace-pre-wrap rounded-md bg-muted p-3 text-xs">{JSON.stringify(selected.new_value, null, 2)}</pre></div></div>}
        <p className="text-xs text-muted-foreground">Correlation ID: {selected.correlation_id}</p>
        {/^\/(?![\/\\])/.test(selected.path) && <Button asChild><a href={selected.path}>Open original record <ExternalLink className="size-4" /></a></Button>}
      </div></>}</SheetContent></Sheet>
    </div>
  );
}
