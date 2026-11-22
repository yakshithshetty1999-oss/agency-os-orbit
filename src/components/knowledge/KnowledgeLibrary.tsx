import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Upload, Eye, RotateCcw, Trash2, Search, Loader2, FileText, Replace, AlertTriangle } from "lucide-react";
import { PageHeader, Panel, Kpi, StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useSessionUser } from "@/components/agency-assistant/useAgencyAI";
import { searchKnowledge } from "@/lib/knowledge/knowledge.functions";
import { KB_CATEGORIES, KB_MAX_MB, checkKbFile, deleteDoc, openKnowledgeDoc, reprocess, uploadAndIndex, type KbDoc } from "./kb";
import { cn } from "@/lib/utils";

const ST: Record<string, string> = { uploading: "Uploading", extracting: "Extracting", processing: "Indexing", indexed: "Indexed", failed: "Failed" };
type Hit = { n: number; document_id: string; file_name: string; page: number | null; section: string | null; content: string; similarity: number };

export function KnowledgeLibrary() {
  const { user, loading } = useSessionUser();
  const [docs, setDocs] = useState<KbDoc[] | null>(null);
  const [category, setCategory] = useState("Creative framework"), [collection, setCollection] = useState("");
  const [busy, setBusy] = useState<Record<string, string>>({}), [q, setQ] = useState(""), [fCat, setFCat] = useState(""), [fCol, setFCol] = useState(""), [fSt, setFSt] = useState(""), [showOld, setShowOld] = useState(false);
  const [sq, setSq] = useState(""), [hits, setHits] = useState<Hit[] | null>(null), [searching, setSearching] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null), replaceRef = useRef<HTMLInputElement>(null), replaceTarget = useRef<KbDoc | null>(null);
  const load = useCallback(async () => { const { data, error } = await supabase.from("kb_documents").select("*").order("created_at", { ascending: false }); if (error) toast.error(error.message); setDocs((data ?? []) as KbDoc[]); }, []);
  useEffect(() => { if (user) void load(); }, [user, load]);
  useEffect(() => { if (!docs?.some((d) => ["uploading", "extracting", "processing"].includes(d.status))) return; const t = setInterval(() => void load(), 3000); return () => clearInterval(t); }, [docs, load]);

  const upload = async (list: FileList | null) => {
    if (!list || !user) return;
    for (const f of Array.from(list)) {
      const err = checkKbFile(f); if (err) { toast.error(err); continue; }
      setBusy((b) => ({ ...b, [f.name]: "Uploading & indexing…" }));
      void uploadAndIndex(user.id, user.email ?? "", f, { category, collection: collection.trim() || null }).then((r) => {
        if (r.ok) toast.success(`${f.name}: indexed ${r.chunks} sections${r.ocr ? " (OCR)" : ""}`); else toast.error(`${f.name}: ${r.error}`);
      }).catch((e: Error) => toast.error(`${f.name}: ${e.message}`)).finally(() => { setBusy((b) => { const n = { ...b }; delete n[f.name]; return n; }); void load(); });
    }
    setTimeout(() => void load(), 800);
  };
  const replace = async (list: FileList | null) => {
    const old = replaceTarget.current; const f = list?.[0]; if (!old || !f || !user) return;
    const err = checkKbFile(f); if (err) return void toast.error(err);
    setBusy((b) => ({ ...b, [old.id]: "Replacing…" }));
    try {
      const r = await uploadAndIndex(user.id, user.email ?? "", f, { category: old.category, collection: old.collection, familyId: old.family_id, version: old.version + 1 });
      if (!r.ok) throw new Error(r.error);
      await supabase.from("kb_documents").update({ is_current: false }).eq("family_id", old.family_id).lt("version", old.version + 1);
      toast.success(`${f.name} is now version ${old.version + 1}; older versions are no longer searched.`);
    } catch (e) { toast.error(`New version failed: ${(e as Error).message}. The previous version stays active.`); }
    finally { setBusy((b) => { const n = { ...b }; delete n[old.id]; return n; }); void load(); }
  };
  const run = async (d: KbDoc, kind: "reprocess" | "delete") => {
    if (kind === "delete" && !confirm(`Delete ${d.file_name}? Its file and all searchable sections are removed permanently.`)) return;
    setBusy((b) => ({ ...b, [d.id]: kind === "delete" ? "Deleting…" : "Reprocessing…" }));
    try { if (kind === "delete") { await deleteDoc(d); toast.success("Deleted — no longer retrievable by the assistant"); } else { const r = await reprocess(d); r.ok ? toast.success(`Re-indexed ${r.chunks} sections`) : toast.error(r.error); } }
    catch (e) { toast.error((e as Error).message); } finally { setBusy((b) => { const n = { ...b }; delete n[d.id]; return n; }); void load(); }
  };
  const doSearch = async () => { if (sq.trim().length < 2) return; setSearching(true); const r = await searchKnowledge({ data: { query: sq } }); setSearching(false); if (!r.ok) return void toast.error(r.error); setHits(r.hits); };

  const all = docs ?? [];
  const cats = Array.from(new Set([...KB_CATEGORIES, ...all.map((d) => d.category)])), cols = Array.from(new Set(all.map((d) => d.collection).filter(Boolean))) as string[];
  const shown = all.filter((d) => (showOld || d.is_current) && (!q || d.file_name.toLowerCase().includes(q.toLowerCase())) && (!fCat || d.category === fCat) && (!fCol || d.collection === fCol) && (!fSt || d.status === fSt));
  const cur = all.filter((d) => d.is_current);
  if (!loading && !user) return <><PageHeader title="Agency Knowledge Library" description="Private SOPs, frameworks and case studies the assistant can search." demo={false} /><EmptyState title="Sign in to use the knowledge library" hint="Documents are stored and searched privately for your agency." action={<Button asChild size="sm"><Link to="/brand/login">Sign in</Link></Button>} /></>;
  return (
    <>
      <PageHeader title="Agency Knowledge Library" description="Upload SOPs, frameworks, case studies and training material. The AI Marketing Assistant searches them and cites the source page. Private to your agency — never shown in Brand OS." demo={false} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Kpi label="Documents" value={String(cur.length)} /><Kpi label="Indexed" value={String(cur.filter((d) => d.status === "indexed").length)} /><Kpi label="Searchable sections" value={String(cur.reduce((a, d) => a + (d.status === "indexed" ? d.chunk_count : 0), 0))} /><Kpi label="Failed" value={String(cur.filter((d) => d.status === "failed").length)} /></div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Upload documents" description={`PDF, DOC, DOCX, TXT, MD, CSV, XLS, XLSX · up to ${KB_MAX_MB} MB · multiple files`}>
          <div className="flex flex-wrap gap-2">
            <label className="text-xs">Category<input list="kb-cats" value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 block h-9 w-48 rounded-md border bg-background px-2 text-sm" /></label>
            <datalist id="kb-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
            <label className="text-xs">Collection (optional)<input list="kb-cols" value={collection} onChange={(e) => setCollection(e.target.value)} placeholder="e.g. Meta playbooks" className="mt-1 block h-9 w-48 rounded-md border bg-background px-2 text-sm" /></label>
            <datalist id="kb-cols">{cols.map((c) => <option key={c} value={c} />)}</datalist>
          </div>
          <input ref={fileRef} type="file" multiple hidden accept=".pdf,.doc,.docx,.txt,.md,.csv,.xls,.xlsx" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
          <input ref={replaceRef} type="file" hidden accept=".pdf,.doc,.docx,.txt,.md,.csv,.xls,.xlsx" onChange={(e) => { void replace(e.target.files); e.target.value = ""; }} />
          <Button className="mt-3" onClick={() => fileRef.current?.click()} disabled={!category.trim()}><Upload />Choose files</Button>
          {Object.entries(busy).filter(([k]) => !all.some((d) => d.id === k)).map(([k, v]) => <p key={k} className="mt-2 flex items-center gap-1 text-xs"><Loader2 className="size-3 animate-spin" />{k}: {v}</p>)}
        </Panel>
        <Panel title="Search your knowledge" description="Meaning-based search over every indexed section">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void doSearch(); }}><Input value={sq} onChange={(e) => setSq(e.target.value)} placeholder="e.g. how many hooks do we test per concept?" aria-label="Search knowledge" /><Button type="submit" disabled={searching}>{searching ? <Loader2 className="animate-spin" /> : <Search />}Search</Button></form>
          {hits && (hits.length ? <ul className="mt-3 max-h-72 space-y-2 overflow-auto">{hits.map((h) => <li key={h.n} className="rounded border p-2 text-xs"><div className="flex items-center gap-2"><b>{h.file_name}</b>{h.page && <span>p.{h.page}</span>}{h.section && <span className="text-muted-foreground">{h.section}</span>}<span className="ml-auto text-muted-foreground">match {Math.round(h.similarity * 100)}%</span><button className="text-primary underline" onClick={() => void openKnowledgeDoc(h.document_id)}>open</button></div><p className="mt-1 line-clamp-3 text-muted-foreground">{h.content}</p></li>)}</ul> : <p className="mt-3 text-xs text-muted-foreground">No relevant sections found in your knowledge library.</p>)}
        </Panel>
      </div>
      <Panel title="Documents" className="mt-4" bodyClass="p-0">
        <div className="flex flex-wrap items-center gap-2 border-b p-3 text-xs">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name" className="h-8 w-44" aria-label="Filter by name" />
          <select aria-label="Category filter" value={fCat} onChange={(e) => setFCat(e.target.value)} className="h-8 rounded-md border bg-background px-2"><option value="">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
          <select aria-label="Collection filter" value={fCol} onChange={(e) => setFCol(e.target.value)} className="h-8 rounded-md border bg-background px-2"><option value="">All collections</option>{cols.map((c) => <option key={c}>{c}</option>)}</select>
          <select aria-label="Status filter" value={fSt} onChange={(e) => setFSt(e.target.value)} className="h-8 rounded-md border bg-background px-2"><option value="">All statuses</option>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <label className="flex items-center gap-1"><input type="checkbox" checked={showOld} onChange={(e) => setShowOld(e.target.checked)} />Show old versions</label>
        </div>
        {docs && !shown.length ? <div className="p-4"><EmptyState title="No documents yet" hint="Upload your SOPs, creative frameworks and case studies so the assistant can apply them." /></div> : (
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="p-3">Document</th><th>Category</th><th>Collection</th><th>Version</th><th>Uploaded</th><th>Status</th><th>Pages</th><th>Sections</th><th /></tr></thead>
            <tbody>{shown.map((d) => <tr key={d.id} className={cn("border-b last:border-0", !d.is_current && "opacity-60")}>
              <td className="p-3"><div className="flex items-center gap-2 font-medium"><FileText className="size-4 text-muted-foreground" />{d.file_name}</div>{d.error && <p className="mt-1 flex items-center gap-1 text-xs text-destructive"><AlertTriangle className="size-3" />{d.error}</p>}{d.ocr && <p className="text-[11px] text-muted-foreground">Read with OCR</p>}</td>
              <td className="text-xs">{d.category}</td><td className="text-xs">{d.collection ?? "—"}</td><td className="text-xs">v{d.version}{!d.is_current && " (old)"}</td>
              <td className="text-xs">{new Date(d.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}<br /><span className="text-muted-foreground">{d.uploaded_by}</span></td>
              <td>{busy[d.id] ? <span className="flex items-center gap-1 text-xs"><Loader2 className="size-3 animate-spin" />{busy[d.id]}</span> : <StatusBadge status={d.status === "indexed" ? "Completed" : d.status === "failed" ? "Failed" : "In progress"} />}<span className="ml-1 text-[11px] text-muted-foreground">{ST[d.status]}</span></td>
              <td>{d.page_count ?? "—"}</td><td>{d.chunk_count}</td>
              <td className="whitespace-nowrap pr-2 text-right">
                <Button size="icon" variant="ghost" aria-label={`Preview ${d.file_name}`} disabled={!d.storage_path} onClick={() => void openKnowledgeDoc(d.id)}><Eye /></Button>
                <Button size="icon" variant="ghost" aria-label={`Reprocess ${d.file_name}`} disabled={!!busy[d.id]} onClick={() => void run(d, "reprocess")}><RotateCcw /></Button>
                {d.is_current && <Button size="icon" variant="ghost" aria-label={`Replace ${d.file_name} with a new version`} disabled={!!busy[d.id]} onClick={() => { replaceTarget.current = d; replaceRef.current?.click(); }}><Replace /></Button>}
                <Button size="icon" variant="ghost" aria-label={`Delete ${d.file_name}`} disabled={!!busy[d.id]} onClick={() => void run(d, "delete")}><Trash2 /></Button>
              </td></tr>)}</tbody></table></div>)}
      </Panel>
    </>
  );
}
