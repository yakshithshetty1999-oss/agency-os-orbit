import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, FileText, X, RotateCcw, Download, Plus, Loader2, Trash2, Eye, History, CheckCircle2, AlertTriangle } from "lucide-react";
import { PageHeader, Kpi, Panel, StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useDemo } from "@/lib/demo/store";
import { useSessionUser } from "@/components/agency-assistant/useAgencyAI";
import { CLASSIFICATIONS, ENTITIES, ENTITY_LABEL, FIELDS, MAX_FILE_MB, checkFile, suggestMapping, type Entity } from "@/lib/imports/engine";
import { commitFile, errorReportCsv, fmtSize, groupsFromExtraction, groupsFromSheets, loadPools, matchClientId, openImportFile, parseFile, planGroup, refreshSessionTotals, type Action, type FileRow, type Group, type Pools, type SessionRow } from "@/lib/imports/client";
import { extractImportFile } from "@/lib/imports/imports.functions";
import { cn } from "@/lib/utils";

const when = (s: string) => new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const SIGNIN = <EmptyState title="Sign in to import data" hint="Imports and their files are stored privately in your account." action={<Button asChild size="sm"><Link to="/brand/login">Sign in</Link></Button>} />;
const Sel = ({ value, onChange, children, label, className }: { value: string; onChange: (v: string) => void; children: React.ReactNode; label: string; className?: string }) => <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={cn("h-8 rounded-md border bg-background px-2 text-xs", className)}>{children}</select>;

// ---------------- Dashboard ----------------
export function ImportDashboard({ initialTab = "overview" }: { initialTab?: "overview" | "history" }) {
  const { user, loading } = useSessionUser();
  const [files, setFiles] = useState<FileRow[] | null>(null), [sessions, setSessions] = useState<SessionRow[]>([]);
  useEffect(() => { if (!user) return; Promise.all([supabase.from("import_files").select("*").order("created_at", { ascending: false }), supabase.from("import_sessions").select("*").order("created_at", { ascending: false })]).then(([f, s]) => { setFiles((f.data ?? []) as unknown as FileRow[]); setSessions((s.data ?? []) as SessionRow[]); }); }, [user]);
  const sum = (k: keyof FileRow) => (files ?? []).reduce((a, f) => a + (f[k] as number), 0);
  const review = (files ?? []).filter((f) => f.status === "ready" || f.status === "in review").length;
  return (
    <>
      <PageHeader title="Import Data" description="Bring historical clients, contacts, leads, notes, tasks and reports into Agency OS — once or continuously." demo={false} actions={<Button asChild><Link to="/imports/new"><Plus />Import New Data</Link></Button>} />
      <Tabs defaultValue={initialTab} remember={false}>
        <TabsList className="mb-4"><TabsTrigger value="overview"><Upload className="size-3.5" />Overview</TabsTrigger><TabsTrigger value="history"><History className="size-3.5" />Import History</TabsTrigger></TabsList>
        <TabsContent value="overview">
      {!loading && !user ? SIGNIN : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi label="Files imported" value={String(files?.length ?? "–")} /><Kpi label="Import sessions" value={String(sessions.length)} />
            <Kpi label="Records created" value={String(sum("created_count"))} /><Kpi label="Records updated" value={String(sum("updated_count"))} />
            <Kpi label="Records skipped" value={String(sum("skipped_count"))} /><Kpi label="Files needing review" value={String(review)} />
            <Kpi label="Failed files" value={String((files ?? []).filter((f) => f.status === "failed").length)} /><Kpi label="Most recent import" value={files?.[0] ? new Date(files[0].created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"} />
          </div>
          <Panel title="Recent imports" className="mt-4" bodyClass="p-0">
            {files && files.length === 0 ? <div className="p-4"><EmptyState title="No imports yet" hint="Upload spreadsheets, PDFs or Word documents to start building your CRM from existing data." action={<Button size="sm" asChild><Link to="/imports/new"><Plus />Import New Data</Link></Button>} /></div> : (
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="p-3">File name</th><th>Format</th><th>Records</th><th>Imported on</th><th>Status</th><th /></tr></thead>
                <tbody>{(files ?? []).slice(0, 10).map((f) => <tr key={f.id} className="border-b last:border-0"><td className="p-3 font-medium">{f.file_name}</td><td>{f.format.toUpperCase()}</td><td>{f.records_found}</td><td className="text-xs">{when(f.created_at)}</td><td><FileStatus s={f.status} /></td><td className="pr-3 text-right"><Button size="sm" variant="ghost" asChild><Link to="/imports/history/$sessionId" params={{ sessionId: f.session_id }}>Open</Link></Button></td></tr>)}</tbody></table></div>)}
          </Panel>
        </>)}
        </TabsContent>
        <TabsContent value="history"><ImportHistory embedded /></TabsContent>
      </Tabs>
    </>
  );
}
const LABEL: Record<string, string> = { uploading: "Uploading", extracting: "Processing", ready: "Ready for review", completed: "Completed", failed: "Failed", cancelled: "Cancelled", reference: "Stored (reference)", "in review": "In review" };
function FileStatus({ s }: { s: string }) { return <StatusBadge status={LABEL[s] ?? s} />; }

// ---------------- New import wizard ----------------
type Q = { id: string; file: File; state: "queued" | "uploading" | "extracting" | "ready" | "failed" | "cancelled"; error?: string; row?: FileRow };
export function NewImport({ sessionId: existingSession, clientId }: { sessionId?: string | undefined; clientId?: string | undefined }) {
  const { user, loading } = useSessionUser();
  const demo = useDemo();
  const navigate = useNavigate();
  const [queue, setQueue] = useState<Q[]>([]), [drag, setDrag] = useState(false), [running, setRunning] = useState(false);
  const [session, setSession] = useState<string | undefined>(existingSession);
  const [groups, setGroups] = useState<Record<string, Group[]>>({}), [actions, setActions] = useState<Record<string, Record<string, Action>>>({});
  const [pools, setPools] = useState<Pools | null>(null), [committing, setCommitting] = useState(false), [cancelReq, setCancelReq] = useState(false);
  const cancelRef = useRef(false); const inputRef = useRef<HTMLInputElement>(null);
  const patch = (id: string, p: Partial<Q>) => setQueue((l) => l.map((q) => (q.id === id ? { ...q, ...p } : q)));

  const add = (list: FileList | File[]) => {
    for (const f of Array.from(list)) { const err = checkFile(f.name, f.size); if (err) { toast.error(err); continue; } setQueue((l) => [...l, { id: Math.random().toString(36).slice(2), file: f, state: "queued" }]); }
  };
  const ensureSession = async () => {
    if (session) return session;
    const { data, error } = await supabase.from("import_sessions").insert({ name: `Import ${new Date().toLocaleDateString("en-IN")}`, uploaded_by: user?.email ?? "" }).select("id").single();
    if (error) throw error; setSession(data.id); return data.id;
  };
  const processOne = useCallback(async (q: Q, sid: string) => {
    const ext = q.file.name.split(".").pop()!.toLowerCase();
    let row = q.row;
    try {
      if (!row) {
        patch(q.id, { state: "uploading" });
        const { data: ins, error } = await supabase.from("import_files").insert({ session_id: sid, file_name: q.file.name, format: ext, size_bytes: q.file.size, client_id: clientId ?? null, status: "uploading" }).select("*").single();
        if (error) throw error; row = ins as unknown as FileRow;
        const path = `${user!.id}/${sid}/${row.id}/${q.file.name.replace(/[^\w.-]+/g, "_")}`; // unique per file id: same names never overwrite
        const up = await supabase.storage.from("crm-imports").upload(path, q.file, { contentType: q.file.type || "application/octet-stream" });
        if (up.error) { await supabase.from("import_files").update({ status: "failed", error: `Upload failed: ${up.error.message}` }).eq("id", row.id); throw new Error(`Upload failed: ${up.error.message}`); }
        await supabase.from("import_files").update({ storage_path: path, status: "extracting", extraction_status: "processing" }).eq("id", row.id);
        row = { ...row, storage_path: path };
      }
      patch(q.id, { state: "extracting", row });
      const parsed = await parseFile(q.file);
      let g: Group[] = [], upd: Record<string, unknown>;
      if (parsed.kind === "table") {
        g = groupsFromSheets(parsed.sheets);
        upd = { classification: "Structured CRM data", confidence: 1, records_found: g.reduce((a, x) => a + x.rows.length, 0), summary: `${parsed.sheets.length} sheet(s): ${parsed.sheets.map((s) => `${s.name} (${s.rows.length} rows)`).join(", ")}`, extraction: { groups: g, sheets: parsed.sheets.map((s) => s.name) } };
      } else {
        const res = await extractImportFile({ data: { fileName: q.file.name, ...(parsed.text ? { text: parsed.text } : {}), ...(parsed.pdfBase64 ? { pdfBase64: parsed.pdfBase64 } : {}) } });
        if (!res.ok) throw new Error(res.error);
        const x = res.value; g = groupsFromExtraction(x);
        upd = { classification: x.classification, confidence: x.confidence, reporting_period: x.reportingPeriod, summary: x.summary, records_found: x.records.length, client_id: clientId ?? matchClientId(x.clientName), extraction: { groups: g, doc: x, ...(parsed.note ? { note: parsed.note } : {}) } };
      }
      const status = g.length ? "ready" : "reference";
      const { data: done, error } = await supabase.from("import_files").update({ ...upd, status, extraction_status: "completed", error: null } as never).eq("id", row.id).select("*").single();
      if (error) throw error;
      setGroups((m) => ({ ...m, [row!.id]: g }));
      patch(q.id, { state: "ready", row: done as unknown as FileRow });
    } catch (e) {
      const msg = (e as Error).message;
      if (row) await supabase.from("import_files").update({ status: "failed", extraction_status: "failed", error: msg }).eq("id", row.id);
      patch(q.id, { state: "failed", error: msg, ...(row ? { row } : {}) });
    }
  }, [user, clientId]);
  const start = async () => {
    setRunning(true); cancelRef.current = false; setCancelReq(false);
    try {
      const sid = await ensureSession();
      for (const q of queue.filter((x) => x.state === "queued")) { if (cancelRef.current) { patch(q.id, { state: "cancelled" }); continue; } await processOne(q, sid); }
      setPools(await loadPools());
    } catch (e) { toast.error((e as Error).message); } finally { setRunning(false); }
  };
  const retry = async (q: Q) => { setRunning(true); await processOne(q, session!); setPools(await loadPools()); setRunning(false); };

  const ready = queue.filter((q) => q.state === "ready" && q.row && (groups[q.row.id]?.length ?? 0) > 0);
  const plans = useMemo(() => pools ? Object.fromEntries(ready.map((q) => [q.row!.id, (groups[q.row!.id] ?? []).map((g) => planGroup(g, pools, actions[q.row!.id], q.row!.client_id))])) : {}, [pools, ready, groups, actions]);
  const totals = useMemo(() => { const all = Object.values(plans).flat(2); return { rows: all.length, create: all.filter((p) => p.action === "create").length, update: all.filter((p) => p.action === "update").length, skip: all.filter((p) => p.action === "skip" || p.action === "review").length, invalid: all.filter((p) => p.errors.length).length, dup: all.filter((p) => p.dup.status !== "new").length, warn: all.filter((p) => p.warnings.length).length }; }, [plans]);

  const setGroup = (fid: string, gid: string, fn: (g: Group) => Group) => setGroups((m) => ({ ...m, [fid]: (m[fid] ?? []).map((g) => (g.id === gid ? fn(g) : g)) }));
  const setRowMeta = async (fid: string, p: Partial<FileRow>) => { setQueue((l) => l.map((q) => (q.row?.id === fid ? { ...q, row: { ...q.row!, ...p } } : q))); await supabase.from("import_files").update(p as never).eq("id", fid); };

  const confirm = async () => {
    if (!pools) return; setCommitting(true);
    try {
      let t = { created: 0, updated: 0, skipped: 0, errors: 0 };
      for (const q of ready) { const r = await commitFile(q.row!, groups[q.row!.id] ?? [], actions[q.row!.id] ?? {}, pools, "personal", null); t = { created: t.created + r.created, updated: t.updated + r.updated, skipped: t.skipped + r.skipped, errors: t.errors + r.errors }; }
      for (const q of queue.filter((x) => x.state === "ready" && x.row && !(groups[x.row.id]?.length))) await supabase.from("import_files").update({ status: "reference", imported_at: new Date().toISOString() }).eq("id", q.row!.id);
      await refreshSessionTotals(session!);
      toast.success(`Import complete: ${t.created} created, ${t.updated} updated, ${t.skipped} skipped, ${t.errors} errors`);
      void navigate({ to: "/imports/history/$sessionId", params: { sessionId: session! } });
    } catch (e) { toast.error(`Import stopped: ${(e as Error).message}. Already-written rows are recorded; retrying will not duplicate them.`); } finally { setCommitting(false); }
  };
  const cancelImport = async () => {
    if (session) { await supabase.from("import_files").update({ status: "cancelled" }).eq("session_id", session).in("status", ["ready", "uploading", "extracting"]); await refreshSessionTotals(session, "cancelled"); }
    toast("Import cancelled — nothing was written to the CRM."); void navigate({ to: "/imports" });
  };
  const errorReport = () => errorReportCsv(ready.flatMap((q) => (plans[q.row!.id] ?? []).flat().filter((p) => p.errors.length || p.warnings.length).map((p) => ({ file: q.file.name, row: p.key, entity: "", problem: [...p.errors, ...p.warnings].join("; ") }))));

  if (!loading && !user) return <><PageHeader title="Import New Data" description="Upload files to bring existing data into your CRM." demo={false} />{SIGNIN}</>;
  return (
    <>
      <PageHeader title="Import New Data" description={`Upload DOC, DOCX, PDF, XLS, XLSX or CSV files (up to ${MAX_FILE_MB} MB each). Nothing is written to the CRM until you confirm.`} demo={false} actions={<Button variant="outline" asChild><Link to="/imports">Back</Link></Button>} />
      {(existingSession || clientId) && <p className="mb-3 text-xs text-muted-foreground">{existingSession ? "Adding files to an earlier import session. " : ""}{clientId ? `Files will be filed under ${demo.clients.find((c) => c.id === clientId)?.name ?? "this client"}.` : ""}</p>}
      <Panel title="1 · Upload files">
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
          className={cn("flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-8 text-center transition", drag && "border-primary bg-primary/5")}>
          <Upload className="size-6 text-muted-foreground" /><p className="mt-2 text-sm font-medium">Drag and drop files here</p><p className="text-xs text-muted-foreground">Multiple files and formats together · DOC, DOCX, PDF, XLS, XLSX, CSV</p>
          <input ref={inputRef} type="file" multiple hidden accept=".doc,.docx,.pdf,.xls,.xlsx,.csv" onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ""; }} />
          <Button size="sm" variant="outline" className="mt-3" onClick={() => inputRef.current?.click()}>Choose files</Button>
        </div>
        {queue.length > 0 && <ul className="mt-3 divide-y rounded-md border">{queue.map((q) => (
          <li key={q.id} className="flex flex-wrap items-center gap-3 p-2.5 text-sm">
            {/\.(csv|xlsx?)$/i.test(q.file.name) ? <FileSpreadsheet className="size-4 text-muted-foreground" /> : <FileText className="size-4 text-muted-foreground" />}
            <span className="min-w-0 flex-1 truncate font-medium">{q.file.name}</span><span className="text-xs text-muted-foreground">{fmtSize(q.file.size)}</span>
            <span className={cn("flex items-center gap-1 text-xs", q.state === "failed" && "text-destructive")}>{(q.state === "uploading" || q.state === "extracting") && <Loader2 className="size-3 animate-spin" />}{q.state === "ready" && <CheckCircle2 className="size-3 text-primary" />}{{ queued: "Waiting", uploading: "Uploading…", extracting: "Extracting…", ready: q.row?.status === "reference" ? "Stored — no CRM records found" : `Extracted ${q.row?.records_found ?? 0} records`, failed: q.error ?? "Failed", cancelled: "Cancelled" }[q.state]}</span>
            {q.state === "failed" && <Button size="sm" variant="ghost" disabled={running} onClick={() => void retry(q)}><RotateCcw />Retry</Button>}
            {(q.state === "queued" || q.state === "cancelled") && <Button size="icon" variant="ghost" aria-label={`Remove ${q.file.name}`} onClick={() => setQueue((l) => l.filter((x) => x.id !== q.id))}><X /></Button>}
          </li>))}</ul>}
        <div className="mt-3 flex gap-2">
          <Button onClick={() => void start()} disabled={running || !queue.some((q) => q.state === "queued")}>{running ? <Loader2 className="animate-spin" /> : <Upload />}Upload & extract</Button>
          {running && <Button variant="outline" disabled={cancelReq} onClick={() => { cancelRef.current = true; setCancelReq(true); }}>Cancel pending uploads</Button>}
        </div>
      </Panel>

      {queue.some((q) => q.state === "ready") && pools && (
        <Panel title="2 · Review, map and check duplicates" className="mt-4">
          <div className="space-y-6">{queue.filter((q) => q.state === "ready" && q.row).map((q) => { const f = q.row!; const gs = groups[f.id] ?? []; return (
            <div key={f.id} className="rounded-lg border p-3">
              <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{f.file_name}</span><Badge variant="outline">{f.format.toUpperCase()}</Badge>{f.confidence != null && <span className="text-xs text-muted-foreground">confidence {Math.round(Number(f.confidence) * 100)}%</span>}</div>
              {f.summary && <p className="mt-1 text-xs text-muted-foreground">{f.summary}</p>}
              {f.extraction.note && <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">{f.extraction.note}</p>}
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <Sel label="Classification" value={f.classification ?? "Unknown"} onChange={(v) => void setRowMeta(f.id, { classification: v })}>{CLASSIFICATIONS.map((c) => <option key={c}>{c}</option>)}</Sel>
                <Sel label="Client" value={f.client_id ?? ""} onChange={(v) => void setRowMeta(f.id, { client_id: v || null })}><option value="">No client</option>{demo.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Sel>
                <Input aria-label="Reporting period" className="h-8 w-44 text-xs" placeholder="Reporting period" defaultValue={f.reporting_period ?? ""} onBlur={(e) => void setRowMeta(f.id, { reporting_period: e.target.value || null })} />
              </div>
              {gs.map((g, gi) => { const plan = plans[f.id]?.[gi] ?? []; return (
                <div key={g.id} className="mt-3 rounded-md bg-secondary/40 p-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-medium">{g.label}</span>· {g.rows.length} rows → import into
                    <Sel label="Destination module" value={g.entity} onChange={(v) => setGroup(f.id, g.id, (x) => ({ ...x, entity: v as Entity, mapping: g.id.startsWith("x") ? Object.fromEntries(x.headers.map((h) => [h, FIELDS[v as Entity].some((k) => k.key === h) ? { field: h, confidence: "high" as const } : { field: null, confidence: "none" as const }])) : suggestMapping(v as Entity, x.headers, x.rows) }))}>{ENTITIES.map((e) => <option key={e} value={e}>{ENTITY_LABEL[e]}</option>)}</Sel>
                    <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setGroup(f.id, g.id, (x) => ({ ...x, mapping: Object.fromEntries(x.headers.map((h) => [h, { field: null, confidence: "none" as const }])) }))}>Ignore all</Button>
                  </div>
                  <div className="mt-2 overflow-x-auto"><table className="text-xs"><thead className="text-left text-muted-foreground"><tr><th className="pr-3">Imported field</th><th className="pr-3">Sample</th><th className="pr-3">Agency OS field</th><th /></tr></thead><tbody>{g.headers.map((h) => { const m = g.mapping[h] ?? { field: null, confidence: "none" as const }; return (
                    <tr key={h}><td className="py-0.5 pr-3 font-medium">{h}</td><td className="max-w-40 truncate pr-3 text-muted-foreground">{g.rows.find((r) => r[h])?.[h] ?? ""}</td>
                      <td className="pr-3"><Sel label={`Map ${h}`} value={m.field ?? ""} onChange={(v) => setGroup(f.id, g.id, (x) => ({ ...x, mapping: { ...x.mapping, [h]: { field: v || null, confidence: "high" } } }))}><option value="">Ignore</option>{FIELDS[g.entity].map((k) => <option key={k.key} value={k.key}>{k.label}{k.required ? " *" : ""}</option>)}</Sel></td>
                      <td>{m.field && m.confidence === "high" ? <span className="text-muted-foreground">mapped</span> : m.hint ? <button className="text-primary underline" onClick={() => setGroup(f.id, g.id, (x) => ({ ...x, mapping: { ...x.mapping, [h]: { field: m.hint!, confidence: "high" } } }))}>Suggest: {FIELDS[g.entity].find((k) => k.key === m.hint)?.label} (uncertain — accept?)</button> : null}</td></tr>); })}</tbody></table></div>
                  <div className="mt-2 max-h-72 overflow-auto rounded border bg-background"><table className="w-full text-xs"><thead className="sticky top-0 bg-background text-left text-muted-foreground"><tr><th className="p-1.5">#</th>{FIELDS[g.entity].filter((k) => Object.values(g.mapping).some((m) => m.field === k.key)).map((k) => <th key={k.key} className="p-1.5">{k.label}</th>)}<th className="p-1.5">Check</th><th className="p-1.5">Action</th></tr></thead>
                    <tbody>{plan.map((p, i) => (
                      <tr key={p.key} className={cn("border-t", p.errors.length && "bg-destructive/5")}><td className="p-1.5 text-muted-foreground">{i + 1}</td>
                        {FIELDS[g.entity].filter((k) => Object.values(g.mapping).some((m) => m.field === k.key)).map((k) => <td key={k.key} className="max-w-48 truncate p-1.5">{p.data[k.key] ?? <span className="text-muted-foreground">—</span>}</td>)}
                        <td className="p-1.5">{p.errors.length ? <span className="text-destructive">{p.errors.join("; ")}</span> : <span className={cn(p.dup.status === "new" ? "text-primary" : p.dup.status === "existing" ? "text-muted-foreground" : "text-amber-600 dark:text-amber-400")}>{{ new: "New", existing: "Existing", potential: "Potential duplicate", conflict: "Conflict" }[p.dup.status]}{p.dup.reason ? ` · ${p.dup.reason}` : ""}{p.dup.conflicts ? ` (${p.dup.conflicts.join(", ")} differ)` : ""}{p.lowConfidence ? " · low confidence" : ""}{p.warnings.length ? ` · ${p.warnings.join("; ")}` : ""}</span>}</td>
                        <td className="p-1.5">{p.errors.length ? <span className="text-muted-foreground">Skipped</span> : <Sel label={`Action row ${i + 1}`} value={p.action} onChange={(v) => setActions((m) => ({ ...m, [f.id]: { ...(m[f.id] ?? {}), [p.key]: v as Action } }))}><option value="create">Create new</option>{p.dup.matchId && <option value="update">Update existing (fill blanks)</option>}<option value="skip">Skip</option><option value="review">Review manually</option></Sel>}</td></tr>))}</tbody></table></div>
                </div>); })}
              {!gs.length && <p className="mt-2 text-xs text-muted-foreground">No CRM records found. The file is stored as a {f.classification?.toLowerCase() ?? "document"}{f.client_id ? " in the client's historical records" : ""}.</p>}
            </div>); })}</div>
        </Panel>)}

      {queue.some((q) => q.state === "ready") && pools && (
        <Panel title="3 · Preview & confirm" className="mt-4">
          <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-7">{[["Rows found", totals.rows], ["Will create", totals.create], ["Will update", totals.update], ["Skip / review", totals.skip], ["Duplicates", totals.dup], ["Invalid", totals.invalid], ["Warnings", totals.warn]].map(([l, v]) => <div key={l} className="rounded-md border p-2"><p className="text-xs text-muted-foreground">{l}</p><p className="text-lg font-semibold">{v}</p></div>)}</div>
          <p className="mt-2 text-xs text-muted-foreground">Updates only fill empty fields — existing CRM values are never overwritten. Every write is logged with its source file. Clients and tasks go to the demo workspace; contacts, leads and activities are saved to your account.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => void confirm()} disabled={committing || running}>{committing ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}Confirm import</Button>
            <Button variant="outline" onClick={errorReport} disabled={!totals.invalid && !totals.warn}><Download />Download error report</Button>
            <Button variant="ghost" onClick={() => void cancelImport()} disabled={committing}>Cancel import</Button>
          </div>
        </Panel>)}
    </>
  );
}

// ---------------- History ----------------
export function ImportHistory({ embedded = false }: { embedded?: boolean }) {
  const { user, loading } = useSessionUser();
  const [files, setFiles] = useState<FileRow[]>([]), [sessions, setSessions] = useState<SessionRow[]>([]);
  const [from, setFrom] = useState(""), [to, setTo] = useState(""), [fmt, setFmt] = useState(""), [st, setSt] = useState(""), [by, setBy] = useState(""), [ses, setSes] = useState("");
  useEffect(() => { if (!user) return; Promise.all([supabase.from("import_files").select("*").order("created_at", { ascending: false }), supabase.from("import_sessions").select("*").order("created_at", { ascending: false })]).then(([f, s]) => { setFiles((f.data ?? []) as unknown as FileRow[]); setSessions((s.data ?? []) as SessionRow[]); }); }, [user]);
  const sMap = Object.fromEntries(sessions.map((s) => [s.id, s]));
  const rows = files.filter((f) => (!from || f.created_at >= from) && (!to || f.created_at.slice(0, 10) <= to) && (!fmt || f.format === fmt) && (!st || f.status === st) && (!by || sMap[f.session_id]?.uploaded_by === by) && (!ses || f.session_id.startsWith(ses)));
  return (
    <>
      {!embedded && <PageHeader title="Import History" description="Every upload and import session, kept permanently with its source file and results." demo={false} actions={<Button asChild><Link to="/imports/new"><Plus />Import New Data</Link></Button>} />}
      {!loading && !user ? SIGNIN : (
        <Panel title={`${rows.length} files`} bodyClass="p-0">
          <div className="flex flex-wrap gap-2 border-b p-3 text-xs">
            <label className="flex items-center gap-1">From<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-36" /></label>
            <label className="flex items-center gap-1">To<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-36" /></label>
            <Sel label="Format" value={fmt} onChange={setFmt}><option value="">All formats</option>{["doc", "docx", "pdf", "xls", "xlsx", "csv"].map((x) => <option key={x} value={x}>{x.toUpperCase()}</option>)}</Sel>
            <Sel label="Status" value={st} onChange={setSt}><option value="">All statuses</option>{Object.entries(LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Sel>
            <Sel label="Uploaded by" value={by} onChange={setBy}><option value="">Anyone</option>{Array.from(new Set(sessions.map((s) => s.uploaded_by))).map((u) => <option key={u} value={u}>{u || "Unknown"}</option>)}</Sel>
            <Input placeholder="Session ID" value={ses} onChange={(e) => setSes(e.target.value.trim())} className="h-8 w-36" aria-label="Session ID" />
          </div>
          {rows.length === 0 ? <div className="p-4"><EmptyState title="No imports match" hint="Change filters or start a new import." /></div> : (
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="p-3">File name</th><th>Format</th><th>Session</th><th>Uploaded by</th><th>Upload date</th><th>Status</th><th>Found</th><th>Created</th><th>Updated</th><th>Skipped</th><th>Errors</th><th /></tr></thead>
              <tbody>{rows.map((f) => <tr key={f.id} className="border-b last:border-0"><td className="p-3 font-medium">{f.file_name}</td><td>{f.format.toUpperCase()}</td><td className="font-mono text-xs">{f.session_id.slice(0, 8)}</td><td className="text-xs">{sMap[f.session_id]?.uploaded_by}</td><td className="text-xs">{when(f.created_at)}</td><td><FileStatus s={f.status} /></td><td>{f.records_found}</td><td>{f.created_count}</td><td>{f.updated_count}</td><td>{f.skipped_count}</td><td>{f.error_count}</td><td className="pr-3"><Button size="sm" variant="ghost" asChild><Link to="/imports/history/$sessionId" params={{ sessionId: f.session_id }}><Eye />Open</Link></Button></td></tr>)}</tbody></table></div>)}
        </Panel>)}
    </>
  );
}

// ---------------- Session detail ----------------
type Rec = { id: string; file_id: string; entity: string; row_key: string; target_id: string | null; action: string; data: Record<string, string>; message: string | null };
export function ImportSessionDetail({ sessionId }: { sessionId: string }) {
  const { user } = useSessionUser();
  const demo = useDemo();
  const [s, setS] = useState<SessionRow | null>(null), [files, setFiles] = useState<FileRow[]>([]), [recs, setRecs] = useState<Rec[]>([]), [open, setOpen] = useState<string | null>(null);
  const load = useCallback(() => Promise.all([supabase.from("import_sessions").select("*").eq("id", sessionId).maybeSingle(), supabase.from("import_files").select("*").eq("session_id", sessionId).order("created_at"), supabase.from("import_records").select("id,file_id,entity,row_key,target_id,action,data,message").eq("session_id", sessionId).order("created_at")]).then(([a, b, c]) => { setS(a.data as SessionRow | null); setFiles((b.data ?? []) as unknown as FileRow[]); setRecs((c.data ?? []) as Rec[]); }), [sessionId]);
  useEffect(() => { if (user) void load(); }, [user, load]);
  const del = async (f: FileRow) => {
    if (!confirm(`Delete ${f.file_name}? The stored file and its extracted data are removed. CRM records already imported stay, with their history.`)) return;
    if (f.storage_path) { const { error } = await supabase.storage.from("crm-imports").remove([f.storage_path]); if (error) { toast.error(error.message); return; } }
    const { error } = await supabase.from("import_files").update({ storage_path: null, extraction: {}, status: "cancelled", error: "File deleted by user" } as never).eq("id", f.id);
    if (error) toast.error(error.message); else { toast.success("File deleted"); void load(); }
  };
  const link = (r: Rec) => r.target_id && (r.entity === "client" ? <Link className="text-primary underline" to="/clients/$clientId" params={{ clientId: r.target_id }}>open</Link> : r.entity === "task" ? <Link className="text-primary underline" to="/projects">open</Link> : <Link className="text-primary underline" to={r.entity === "contact" ? "/contacts" : r.entity === "lead" ? "/leads" : "/activities"}>open</Link>);
  if (!s) return <><PageHeader title="Import session" description="Loading…" demo={false} /></>;
  return (
    <>
      <PageHeader title={`Import session ${s.id.slice(0, 8)}`} description={`${when(s.created_at)} · ${s.uploaded_by || "Unknown uploader"} · ${s.status}`} demo={false} actions={<><Button variant="outline" asChild><Link to="/imports/history">All imports</Link></Button><Button asChild><Link to="/imports/new" search={{ session: s.id }}><Plus />Add files to this session</Link></Button></>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Kpi label="Records created" value={String(s.created_count)} /><Kpi label="Records updated" value={String(s.updated_count)} /><Kpi label="Records skipped" value={String(s.skipped_count)} /><Kpi label="Errors" value={String(s.error_count)} /></div>
      <div className="mt-4 space-y-3">{files.map((f) => { const r = recs.filter((x) => x.file_id === f.id); return (
        <Panel key={f.id} title={f.file_name} action={<div className="flex gap-1">
          {f.storage_path && <><Button size="sm" variant="ghost" onClick={() => void openImportFile(f.storage_path!).catch((e: Error) => toast.error(e.message))}><Eye />Preview</Button><Button size="sm" variant="ghost" onClick={() => void openImportFile(f.storage_path!, true).catch((e: Error) => toast.error(e.message))}><Download />Download</Button></>}
          {(f.status === "ready" || f.status === "failed") && <Button size="sm" variant="ghost" asChild><Link to="/imports/new" search={{ session: s.id }}><RotateCcw />Re-upload</Link></Button>}
          <Button size="sm" variant="ghost" aria-label={`Delete ${f.file_name}`} onClick={() => void del(f)}><Trash2 /></Button></div>}>
          <div className="grid gap-x-6 gap-y-1 text-xs md:grid-cols-3">
            <p><span className="text-muted-foreground">Format:</span> {f.format.toUpperCase()} · {fmtSize(Number(f.size_bytes))}</p><p><span className="text-muted-foreground">Uploaded:</span> {when(f.created_at)}</p><p><span className="text-muted-foreground">Imported:</span> {f.imported_at ? when(f.imported_at) : "—"}</p>
            <p><span className="text-muted-foreground">Status:</span> {LABEL[f.status] ?? f.status}</p><p><span className="text-muted-foreground">Classification:</span> {f.classification ?? "—"}{f.confidence != null ? ` (${Math.round(Number(f.confidence) * 100)}%)` : ""}</p><p><span className="text-muted-foreground">Reporting period:</span> {f.reporting_period ?? "—"}</p>
            <p><span className="text-muted-foreground">Client:</span> {demo.clients.find((c) => c.id === f.client_id)?.name ?? "—"}</p><p><span className="text-muted-foreground">Destination:</span> {Array.from(new Set(r.map((x) => ENTITY_LABEL[x.entity as Entity]))).join(", ") || "—"}</p>
            <p><span className="text-muted-foreground">Results:</span> {f.records_found} found · {f.created_count} created · {f.updated_count} updated · {f.skipped_count} skipped · {f.error_count} errors</p>
          </div>
          {f.summary && <p className="mt-2 text-xs">{f.summary}</p>}
          {f.error && <p className="mt-2 flex items-center gap-1 text-xs text-destructive"><AlertTriangle className="size-3" />{f.error}</p>}
          {(f.mapping as { groups?: { id: string; entity: string; mapping: Record<string, { field: string | null }> }[] }).groups?.map((g) => <p key={g.id} className="mt-1 text-xs text-muted-foreground">Mapping → {ENTITY_LABEL[g.entity as Entity]}: {Object.entries(g.mapping).map(([k, v]) => `${k} → ${v.field ? FIELDS[g.entity as Entity].find((x) => x.key === v.field)?.label ?? v.field : "ignored"}`).join(" · ")}</p>)}
          {r.length > 0 && <><Button size="sm" variant="link" className="px-0" onClick={() => setOpen(open === f.id ? null : f.id)}>{open === f.id ? "Hide" : "Show"} {r.length} record results</Button>
            {open === f.id && <div className="max-h-80 overflow-auto rounded border"><table className="w-full text-xs"><thead className="sticky top-0 bg-background text-left text-muted-foreground"><tr><th className="p-1.5">Row</th><th>Module</th><th>Result</th><th>Data</th><th>Note</th><th /></tr></thead><tbody>{r.map((x) => <tr key={x.id} className="border-t"><td className="p-1.5 font-mono">{x.row_key}</td><td>{ENTITY_LABEL[x.entity as Entity]}</td><td className={cn(x.action === "error" && "text-destructive")}>{x.action}</td><td className="max-w-72 truncate">{Object.values(x.data).join(" · ")}</td><td>{x.message}</td><td className="pr-2">{link(x)}</td></tr>)}</tbody></table></div>}
            {r.some((x) => x.action === "error") && <Button size="sm" variant="outline" className="mt-2" onClick={() => errorReportCsv(r.filter((x) => x.action === "error").map((x) => ({ file: f.file_name, row: x.row_key, entity: x.entity, problem: x.message ?? "" })))}><Download />Error report</Button>}</>}
        </Panel>); })}</div>
    </>
  );
}

// ---------------- Client documents section ----------------
export function ClientImportedDocs({ clientId }: { clientId: string }) {
  const { user } = useSessionUser();
  const [files, setFiles] = useState<FileRow[] | null>(null), [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => { if (!user) return; supabase.from("import_files").select("*").eq("client_id", clientId).order("created_at", { ascending: false }).then(async ({ data }) => { const f = (data ?? []) as unknown as FileRow[]; setFiles(f); if (f.length) { const { data: r } = await supabase.from("import_records").select("file_id").in("file_id", f.map((x) => x.id)).in("action", ["created", "updated"]); setCounts((r ?? []).reduce<Record<string, number>>((a, x) => ({ ...a, [x.file_id]: (a[x.file_id] ?? 0) + 1 }), {})); } }); }, [user, clientId]);
  return (
    <Panel title="Imported Documents & Historical Records" className="mt-4" bodyClass="p-0" action={<Button size="sm" asChild><Link to="/imports/new" search={{ client: clientId }}><Upload />Upload documents</Link></Button>}>
      {!user ? <p className="p-4 text-xs text-muted-foreground">Sign in to see documents imported for this client.</p> : !files?.length ? <p className="p-4 text-xs text-muted-foreground">No imported documents yet. Upload audits, reports, meeting notes or strategy files at any time.</p> : (
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="p-3">File name</th><th>Category</th><th>Reporting period</th><th>Uploaded</th><th>Source</th><th>Status</th><th>Related CRM records</th><th /></tr></thead>
          <tbody>{files.map((f) => <tr key={f.id} className="border-b last:border-0"><td className="p-3 font-medium">{f.file_name}</td><td className="text-xs">{f.classification ?? "—"}</td><td className="text-xs">{f.reporting_period ?? "—"}</td><td className="text-xs">{new Date(f.created_at).toLocaleDateString("en-IN")}</td><td className="text-xs">Import {f.session_id.slice(0, 8)}</td><td><FileStatus s={f.status} /></td><td>{counts[f.id] ?? 0}</td><td className="pr-3 text-right">{f.storage_path && <Button size="sm" variant="ghost" onClick={() => void openImportFile(f.storage_path!).catch((e: Error) => toast.error(e.message))}><Eye />View</Button>}<Button size="sm" variant="ghost" asChild><Link to="/imports/history/$sessionId" params={{ sessionId: f.session_id }}>Details</Link></Button></td></tr>)}</tbody></table></div>)}
    </Panel>
  );
}
