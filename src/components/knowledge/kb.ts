import { supabase } from "@/integrations/supabase/client";
import { docText } from "@/lib/imports/client";
import { indexKnowledgeDocument } from "@/lib/knowledge/knowledge.functions";

export const KB_FORMATS = ["pdf", "doc", "docx", "txt", "md", "csv", "xls", "xlsx"] as const;
export const KB_MAX_MB = 30;
export const KB_CATEGORIES = ["SOP", "Creative framework", "Strategy", "Case study", "Training", "Ebook", "Marketing notes", "Reporting template", "General"];
export type KbDoc = { id: string; file_name: string; format: string; size_bytes: number; category: string; collection: string | null; version: number; family_id: string; is_current: boolean; uploaded_by: string; storage_path: string | null; status: string; page_count: number | null; chunk_count: number; ocr: boolean; error: string | null; created_at: string; indexed_at: string | null };

export function checkKbFile(f: File) {
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  if (!(KB_FORMATS as readonly string[]).includes(ext)) return `${f.name}: supported formats are PDF, DOC, DOCX, TXT, MD, CSV, XLS, XLSX.`;
  if (!f.size) return `${f.name} is empty.`;
  if (f.size > KB_MAX_MB * 1048576) return `${f.name} is larger than ${KB_MAX_MB} MB.`;
  return null;
}
const b64 = async (f: Blob) => { const b = new Uint8Array(await f.arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };

export async function extractPages(f: Blob, name: string): Promise<{ pages: { page: number | null; text: string }[]; pdfBase64?: string }> {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") {
    const pdfjs = await import("pdfjs-dist");
    const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
    pdfjs.GlobalWorkerOptions.workerSrc = worker;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const tc = await (await doc.getPage(i)).getTextContent();
      let text = ""; for (const it of tc.items as { str?: string; hasEOL?: boolean }[]) text += (it.str ?? "") + (it.hasEOL ? "\n" : " ");
      pages.push({ page: i, text: text.replace(/\n{3,}/g, "\n\n") });
    }
    const chars = pages.reduce((a, p) => a + p.text.trim().length, 0);
    return chars < 50 * pages.length ? { pages, pdfBase64: await b64(f) } : { pages }; // scanned → server OCR
  }
  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const html = (await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() })).value;
    const text = html.replace(/<h(\d)[^>]*>/g, (_m, d: string) => `\n\n${"#".repeat(Number(d))} `).replace(/<\/h\d>/g, "\n\n").replace(/<\/(p|li|tr)>/g, "\n\n").replace(/<\/t[dh]>/g, " | ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"');
    return { pages: [{ page: null, text }] };
  }
  if (ext === "doc") return { pages: [{ page: null, text: docText(await f.arrayBuffer()) }] };
  if (ext === "xls" || ext === "xlsx") { const XLSX = await import("xlsx"); const wb = XLSX.read(await f.arrayBuffer()); return { pages: wb.SheetNames.map((n) => ({ page: null, text: `# Sheet: ${n}\n\n${XLSX.utils.sheet_to_csv(wb.Sheets[n]!).split("\n").join("\n\n")}` })) }; }
  const t = await f.text();
  return { pages: [{ page: null, text: ext === "csv" ? t.split("\n").join("\n\n") : t }] };
}

export async function uploadAndIndex(userId: string, email: string, f: File, meta: { category: string; collection: string | null; familyId?: string; version?: number }) {
  const ext = f.name.split(".").pop()!.toLowerCase();
  const { data: doc, error } = await supabase.from("kb_documents").insert({ file_name: f.name, format: ext, size_bytes: f.size, category: meta.category, collection: meta.collection, uploaded_by: email, version: meta.version ?? 1, ...(meta.familyId ? { family_id: meta.familyId } : {}) }).select("*").single();
  if (error) throw error;
  const path = `${userId}/${doc.id}/${f.name.replace(/[^\w.-]+/g, "_")}`;
  const up = await supabase.storage.from("agency-knowledge").upload(path, f, { contentType: f.type || "application/octet-stream" });
  if (up.error) { await supabase.from("kb_documents").update({ status: "failed", error: `Upload failed: ${up.error.message}` }).eq("id", doc.id); throw new Error(up.error.message); }
  await supabase.from("kb_documents").update({ storage_path: path, status: "extracting" }).eq("id", doc.id);
  return indexFile(doc.id, f, f.name);
}
export async function indexFile(id: string, f: Blob, name: string) {
  try {
    const { pages, pdfBase64 } = await extractPages(f, name);
    const res = await indexKnowledgeDocument({ data: { documentId: id, pages, ...(pdfBase64 ? { pdfBase64 } : {}) } });
    return res;
  } catch (e) {
    const msg = (e as Error).message || "Text extraction failed.";
    await supabase.from("kb_documents").update({ status: "failed", error: msg }).eq("id", id);
    return { ok: false as const, error: msg };
  }
}
export async function reprocess(d: KbDoc) {
  if (!d.storage_path) return { ok: false as const, error: "Original file is missing." };
  const { data, error } = await supabase.storage.from("agency-knowledge").download(d.storage_path);
  if (error) return { ok: false as const, error: error.message };
  return indexFile(d.id, data, d.file_name);
}
export async function deleteDoc(d: KbDoc) {
  if (d.storage_path) { const r = await supabase.storage.from("agency-knowledge").remove([d.storage_path]); if (r.error) throw r.error; }
  const { error } = await supabase.from("kb_documents").delete().eq("id", d.id); // cascades to all searchable sections
  if (error) throw error;
}
export async function openKnowledgeDoc(id: string) {
  const { data } = await supabase.from("kb_documents").select("storage_path").eq("id", id).maybeSingle();
  if (!data?.storage_path) { alert("This document has been deleted."); return; }
  const s = await supabase.storage.from("agency-knowledge").createSignedUrl(data.storage_path, 300);
  if (s.error) { alert(s.error.message); return; }
  window.open(s.data.signedUrl, "_blank", "noopener");
}
