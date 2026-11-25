import { supabase } from "@/integrations/supabase/client";
import { useDemo, uid } from "@/lib/demo/store";
import type { Client, Task } from "@/lib/demo/data";
import { applyMapping, defaultAction, detectDuplicate, mergeFields, normName, suggestEntity, suggestMapping, toISODate, validate, type DupStatus, type Entity, type Existing } from "./engine";
import type { Extraction } from "./extract.server";

export type Mapping = Record<string, { field: string | null; confidence: "high" | "low" | "none"; hint?: string | null }>;
export type Group = { id: string; label: string; entity: Entity; headers: string[]; rows: Record<string, string>[]; mapping: Mapping; rowConfidence?: number[] };
export type Action = "create" | "update" | "skip" | "review";
export type FileRow = { id: string; session_id: string; file_name: string; format: string; size_bytes: number; storage_path: string | null; status: string; extraction_status: string; classification: string | null; confidence: number | null; reporting_period: string | null; client_id: string | null; summary: string | null; extraction: { groups?: Group[]; doc?: Extraction | null; sheets?: string[]; note?: string }; mapping: { actions?: Record<string, Action> }; error: string | null; records_found: number; created_count: number; updated_count: number; skipped_count: number; error_count: number; created_at: string; imported_at: string | null };
export type SessionRow = { id: string; name: string; uploaded_by: string; status: string; created_count: number; updated_count: number; skipped_count: number; error_count: number; created_at: string; completed_at: string | null };

const b64 = async (f: Blob) => { const b = new Uint8Array(await f.arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const MAX_ROWS = 5000;

/** Legacy .doc: pull readable text runs (UTF-16LE and 8-bit) from the binary. */
export function docText(buf: ArrayBuffer) {
  const u = new Uint8Array(buf); const runs: string[] = []; let cur = "";
  for (let i = 0; i + 1 < u.length; i += 2) { const c = u[i]! | (u[i + 1]! << 8); if ((c >= 32 && c < 0xd800) || c === 10 || c === 13 || c === 9) cur += String.fromCharCode(c); else { if (cur.trim().length > 20) runs.push(cur); cur = ""; } }
  if (cur.trim().length > 20) runs.push(cur);
  let t = runs.join("\n");
  if (t.replace(/[^a-zA-Z]/g, "").length < 50) t = (new TextDecoder("latin1").decode(u).match(/[\x20-\x7E\r\n\t]{20,}/g) ?? []).join("\n");
  return t.replace(/\r/g, "\n").slice(0, 150000);
}

export type Parsed = { kind: "table"; sheets: { name: string; headers: string[]; rows: Record<string, string>[] }[] } | { kind: "doc"; text?: string; pdfBase64?: string; note?: string };
export async function parseFile(f: File): Promise<Parsed> {
  const ext = f.name.split(".").pop()?.toLowerCase();
  if (ext === "csv" || ext === "xls" || ext === "xlsx") {
    const XLSX = await import("xlsx");
    const wb = ext === "csv" ? XLSX.read(await f.text(), { type: "string", raw: true }) : XLSX.read(await f.arrayBuffer());
    const sheets = wb.SheetNames.map((name) => {
      const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[name]!, { defval: "", raw: false });
      const rows = raw.slice(0, MAX_ROWS).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k.trim(), String(v ?? "").trim()])));
      const headers = Array.from(new Set(rows.flatMap((r) => Object.keys(r)))).filter((h) => h && !h.startsWith("__EMPTY"));
      return { name, headers, rows: rows.filter((r) => headers.some((h) => r[h])) };
    }).filter((s) => s.headers.length && s.rows.length);
    if (!sheets.length) throw new Error("No rows with headers were found in this spreadsheet.");
    return { kind: "table", sheets };
  }
  if (ext === "docx") { const mammoth = await import("mammoth"); const html = (await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() })).value; const text = new DOMParser().parseFromString(html.replace(/<\/(p|tr|h\d|li)>/g, "\n").replace(/<\/t[dh]>/g, " | "), "text/html").body.textContent ?? ""; if (!text.trim()) throw new Error("No readable text in this Word document."); return { kind: "doc", text: text.slice(0, 150000) }; }
  if (ext === "doc") { const text = docText(await f.arrayBuffer()); if (text.trim().length < 30) throw new Error("Could not read this legacy .doc file. Save it as DOCX or PDF and upload again."); return { kind: "doc", text, note: "Legacy .doc read with basic text extraction; tables may lose structure." }; }
  if (ext === "pdf") return { kind: "doc", pdfBase64: await b64(f) };
  throw new Error("Unsupported file type.");
}

export function groupsFromSheets(sheets: { name: string; headers: string[]; rows: Record<string, string>[] }[]): Group[] {
  return sheets.map((s, i) => { const entity = suggestEntity(s.headers); return { id: `s${i}`, label: `Sheet: ${s.name}`, entity, headers: s.headers, rows: s.rows, mapping: suggestMapping(entity, s.headers, s.rows) }; });
}
export function groupsFromExtraction(x: Extraction): Group[] {
  const by = new Map<Entity, Extraction["records"]>();
  for (const r of x.records) by.set(r.entity, [...(by.get(r.entity) ?? []), r]);
  return Array.from(by.entries()).map(([entity, recs], i) => {
    const headers = Array.from(new Set(recs.flatMap((r) => r.fields.map((f) => f.key))));
    const mapping: Mapping = Object.fromEntries(headers.map((h) => [h, { field: h, confidence: "high" as const }]));
    return { id: `x${i}`, label: `Extracted ${entity} records`, entity, headers, rows: recs.map((r) => Object.fromEntries(r.fields.map((f) => [f.key, f.value]))), mapping, rowConfidence: recs.map((r) => r.confidence) };
  });
}

// ---------- existing records (duplicate pools) ----------
export type Pools = Record<Entity, Existing[]>;
export async function loadPools(): Promise<Pools> {
  const s = useDemo.getState();
  const [c, l, a] = await Promise.all([
    supabase.from("crm_contacts").select("id,name,email,phone"),
    supabase.from("crm_leads").select("id,name,company,email,phone,website"),
    supabase.from("crm_activities").select("id,summary,occurred_on"),
  ]);
  return {
    client: s.clients.map((x) => ({ id: x.id, name: x.name, website: x.website, email: x.contacts[0]?.email ?? null, phone: x.contacts[0]?.phone ?? null })),
    contact: (c.data ?? []).map((x) => ({ id: x.id, name: x.name, email: x.email, phone: x.phone })),
    lead: (l.data ?? []).map((x) => ({ id: x.id, name: x.company ? `${x.name} ${x.company}` : x.name, email: x.email, phone: x.phone, website: x.website })),
    activity: (a.data ?? []).map((x) => ({ id: x.id, name: x.summary, extra: x.occurred_on })),
    task: s.tasks.map((t) => ({ id: t.id, name: t.title, extra: t.clientId })),
  };
}
export const matchClientId = (name?: string | null) => { const n = normName(name); if (!n) return null; return useDemo.getState().clients.find((c) => { const m = normName(c.name); return m === n || (n.length > 4 && (m.includes(n) || n.includes(m))); })?.id ?? null; };

export type RowPlan = { key: string; data: Record<string, string>; errors: string[]; warnings: string[]; dup: { status: DupStatus; matchId?: string; reason?: string; conflicts?: string[] }; action: Action; lowConfidence: boolean };
export function planGroup(g: Group, pools: Pools, actions: Record<string, Action> = {}, fileClient?: string | null): RowPlan[] {
  return g.rows.map((row, i) => {
    const data = applyMapping(row, g.mapping);
    if (g.entity === "task" && !data["client"] && fileClient) data["client"] = fileClient;
    const { errors, warnings } = validate(g.entity, data);
    const probe = g.entity === "task" ? { ...data, name: data["title"] ?? "", extra: matchClientId(data["client"]) ?? fileClient ?? "" } : g.entity === "activity" ? { ...data, name: data["summary"] ?? "", extra: toISODate(data["date"] ?? "") ?? "" } : g.entity === "lead" ? { ...data, name: data["company"] ? `${data["name"]} ${data["company"]}` : data["name"] ?? "" } : data;
    const dup = detectDuplicate(probe as Record<string, string>, pools[g.entity]);
    const lowConfidence = (g.rowConfidence?.[i] ?? 1) < 0.6;
    const key = `${g.id}:${i}`;
    const action = actions[key] ?? (errors.length ? "skip" : lowConfidence ? "review" : defaultAction(dup.status));
    return { key, data, errors, warnings, dup, action, lowConfidence };
  });
}

// ---------- commit ----------
const STATUS: Record<string, Task["status"]> = { done: "Completed", completed: "Completed", complete: "Completed", "in progress": "In Progress", doing: "In Progress", review: "Review" };
const PRIO = ["Low", "Medium", "High", "Urgent"] as const;
export type CommitResult = { created: number; updated: number; skipped: number; errors: number };
export async function commitFile(
  file: FileRow,
  groups: Group[],
  actions: Record<string, Action>,
  pools: Pools,
  visibility: "personal" | "agency",
  agencyId: string | null
): Promise<CommitResult> {
  const done = new Set(((await supabase.from("import_records").select("row_key,action").eq("file_id", file.id)).data ?? []).filter((r) => r.action !== "error").map((r) => r.row_key));
  const res: CommitResult = { created: 0, updated: 0, skipped: 0, errors: 0 };
  const demo = useDemo.getState();
  const src = { source_file_id: file.id, source_session_id: file.session_id };
  const log: { file_id: string; session_id: string; entity: string; row_key: string; target_id: string | null; action: string; data: Record<string, string>; previous: unknown; message: string | null }[] = [];
  for (const g of groups) for (const p of planGroup(g, pools, actions, file.client_id)) {
    if (done.has(p.key)) continue; // safe retry: never write a row twice
    const base = { file_id: file.id, session_id: file.session_id, entity: g.entity, row_key: p.key, data: p.data };
    if (p.errors.length) { res.errors++; log.push({ ...base, target_id: null, action: "error", previous: null, message: p.errors.join("; ") }); continue; }
    if (p.action === "skip" || p.action === "review") { res.skipped++; log.push({ ...base, target_id: p.dup.matchId ?? null, action: "skipped", previous: null, message: p.action === "review" ? "Left for manual review" : p.dup.reason ?? "Skipped by user" }); continue; }
    const upd = p.action === "update" && p.dup.matchId;
    try {
      const d = p.data; let target: string | null = null; let previous: unknown = null;
      if (g.entity === "client") {
        if (upd) {
          const c = demo.clients.find((x) => x.id === p.dup.matchId)!; previous = { website: c.website, industry: c.industry, manager: c.manager, city: c.city };
          const m = mergeFields(previous as Record<string, unknown>, { website: d["website"] ?? "", industry: d["industry"] ?? "", manager: d["manager"] ?? "", city: d["city"] ?? "" });
          useDemo.getState().update("clients", (l) => l.map((x) => x.id === c.id ? { ...x, ...(m as Partial<Client>), notes: d["notes"] ? [...x.notes, `${d["notes"]} (imported from ${file.file_name})`] : x.notes, contacts: d["contactName"] && !x.contacts.some((k) => k.email && k.email === d["email"]) ? [...x.contacts, { name: d["contactName"], role: "", email: d["email"] ?? "", phone: d["phone"] ?? "" }] : x.contacts } : x));
          target = c.id;
        } else {
          target = uid("cl");
          const c: Client = { id: target, name: d["name"]!, industry: d["industry"] ?? "", status: /pause/i.test(d["status"] ?? "") ? "Paused" : /onboard/i.test(d["status"] ?? "") ? "Onboarding" : "Active", manager: d["manager"] ?? "", services: [], retainer: 0, adBudget: 0, spend: 0, revenue: 0, purchases: 0, impressions: 0, clicks: 0, contractStart: "", contractEnd: "", website: d["website"] ?? "", city: d["city"] ?? "", color: `hsl(${(target.length * 47) % 360} 45% 45%)`, contacts: d["contactName"] ? [{ name: d["contactName"], role: "", email: d["email"] ?? "", phone: d["phone"] ?? "" }] : [], costs: { employee: 0, software: 0, other: 0 }, notes: [`Imported from ${file.file_name}${d["notes"] ? ` — ${d["notes"]}` : ""}`] };
          useDemo.getState().update("clients", (l) => [...l, c]);
        }
      } else if (g.entity === "task") {
        const clientId = matchClientId(d["client"]) ?? file.client_id ?? "";
        const emp = demo.employees.find((e) => d["assignee"] && normName(e.name).includes(normName(d["assignee"])));
        const t: Partial<Task> = { title: d["title"]!, clientId, assignee: emp?.name ?? (d["assignee"] ? `${d["assignee"]} (unmatched)` : "Unassigned"), status: STATUS[(d["status"] ?? "").toLowerCase()] ?? "Not Started", priority: PRIO.find((x) => x.toLowerCase() === (d["priority"] ?? "").toLowerCase()) ?? "Medium", due: toISODate(d["due"] ?? "") ?? "", project: `Imported · ${file.file_name}` };
        if (upd) { const old = demo.tasks.find((x) => x.id === p.dup.matchId)!; previous = old; useDemo.getState().update("tasks", (l) => l.map((x) => x.id === old.id ? { ...x, ...(mergeFields(x as never, { due: t.due ?? "" }) as Partial<Task>) } : x)); target = old.id; }
        else { target = uid("t"); useDemo.getState().update("tasks", (l) => [{ ...(t as Task), id: target! }, ...l]); }
      } else {
        const table = g.entity === "contact" ? "crm_contacts" : g.entity === "lead" ? "crm_leads" : "crm_activities";
        const row: Record<string, unknown> = g.entity === "contact" ? { name: d["name"], email: d["email"] || null, phone: d["phone"] || null, role: d["role"] || null, company: d["company"] || null, notes: d["notes"] || null, client_id: matchClientId(d["company"]) ?? file.client_id }
          : g.entity === "lead" ? { name: d["name"], company: d["company"] || null, email: d["email"] || null, phone: d["phone"] || null, website: d["website"] || null, source: d["source"] || `Import: ${file.file_name}`, status: d["status"] || "New", follow_up: toISODate(d["followUp"] ?? ""), notes: d["notes"] || null }
          : { summary: d["summary"], kind: d["kind"] || "Note", occurred_on: toISODate(d["date"] ?? ""), company: d["company"] || null, client_id: matchClientId(d["company"]) ?? file.client_id };
        if (upd) {
          const { data: old, error: e1 } = await supabase.from(table).select("*").eq("id", p.dup.matchId!).single(); if (e1) throw e1;
          previous = old;

const oldRecord = old as Record<string, unknown>;
const nextFields = Object.fromEntries(
  Object.entries(row).filter(([, v]) => typeof v === "string")
) as Record<string, string>;

const previousFields = Object.fromEntries(
  Object.keys(nextFields).map((key) => [key, oldRecord[key]])
);

const merged = mergeFields(previousFields, nextFields);
          const { error } = await supabase.from(table).update({ ...merged, ...(g.entity !== "activity" ? { updated_at: new Date().toISOString() } : {}) } as never).eq("id", p.dup.matchId!); if (error) throw error; target = p.dup.matchId!;
        } else { const { data: ins, error } = await supabase.from(table).insert({ ...row, ...src } as never).select("id").single(); if (error) throw error; target = (ins as { id: string }).id; }
      }
      if (upd) res.updated++; else res.created++;
      log.push({ ...base, target_id: target, action: upd ? "updated" : "created", previous, message: null });
    } catch (e) { res.errors++; log.push({ ...base, target_id: null, action: "error", previous: null, message: (e as Error).message }); }
  }
  for (let i = 0; i < log.length; i += 200) { const { error } = await supabase.from("import_records").upsert(log.slice(i, i + 200) as never, { onConflict: "file_id,row_key" }); if (error) throw error; }
  const prev = file;
  const tot = { created_count: prev.created_count + res.created, updated_count: prev.updated_count + res.updated, skipped_count: res.skipped, error_count: res.errors };
  const { error } = await supabase.from("import_files").update({ ...tot, status: res.errors && !res.created && !res.updated ? "failed" : "completed", imported_at: new Date().toISOString(), mapping: { actions, groups: groups.map((g) => ({ id: g.id, entity: g.entity, mapping: g.mapping })) } as never }).eq("id", file.id);
  if (error) throw error;
  return res;
}
export async function refreshSessionTotals(sessionId: string, status?: string) {
  const { data } = await supabase.from("import_files").select("created_count,updated_count,skipped_count,error_count,status").eq("session_id", sessionId);
  const f = data ?? []; const sum = (k: "created_count" | "updated_count" | "skipped_count" | "error_count") => f.reduce((a, x) => a + x[k], 0);
  await supabase.from("import_sessions").update({ created_count: sum("created_count"), updated_count: sum("updated_count"), skipped_count: sum("skipped_count"), error_count: sum("error_count"), status: status ?? (f.every((x) => ["completed", "failed", "cancelled", "reference"].includes(x.status)) ? "completed" : "in review"), completed_at: new Date().toISOString() }).eq("id", sessionId);
}
export async function openImportFile(path: string, download = false) {
  const { data, error } = await supabase.storage.from("crm-imports").createSignedUrl(path, 300, download ? { download: true } : undefined);
  if (error) throw error; window.open(data.signedUrl, "_blank", "noopener");
}
export function errorReportCsv(rows: { file: string; row: string; entity: string; problem: string }[]) {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const csv = ["File,Row,Entity,Problem", ...rows.map((r) => [r.file, r.row, r.entity, r.problem].map(esc).join(","))].join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "import-error-report.csv"; a.click();
}
export const fmtSize = (b: number) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
