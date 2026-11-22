import { createOpenAI } from "@ai-sdk/openai";
import { Output, streamText } from "ai";
import { z } from "zod/v4";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { chunkPages, type Page } from "./chunk";

type DB = SupabaseClient<Database>;
export const EMBED_MODEL = "google/gemini-embedding-2";
const BASE = "https://ai.gateway.lovable.dev";
export const MIN_SIMILARITY = 0.5;

export async function embed(texts: string[]): Promise<number[][]> {
  const key = process.env["LOVABLE_API_KEY"]; if (!key) throw new Error("AI is not configured.");
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 32) {
    const batch = texts.slice(i, i + 32);
    let res: Response | undefined;
    for (let attempt = 1; attempt <= 4; attempt++) {
      res = await fetch(`${BASE}/v1/embeddings`, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: EMBED_MODEL, input: batch }) });
      if (res.ok || !(res.status === 429 || res.status >= 500) || attempt === 4) break;
      await res.body?.cancel(); const ra = Number(res.headers.get("Retry-After"));
      await new Promise((r) => setTimeout(r, (ra > 0 ? ra * 1000 : 1000 * 2 ** attempt) + Math.random() * 500));
    }
    if (!res!.ok) { const t = await res!.text(); console.error("embeddings", res!.status, t); throw new Error(res!.status === 402 ? "AI credits have run out." : res!.status === 429 ? "AI service is busy — reprocess later." : `Embedding service error (${res!.status}).`); }
    const j = (await res!.json()) as { data: { index: number; embedding: number[] }[] };
    const ordered: number[][] = []; for (const d of j.data) ordered[d.index] = d.embedding;
    if (ordered.length !== batch.length || ordered.some((v) => !v)) throw new Error("Embedding service returned incomplete results.");
    out.push(...ordered);
  }
  return out;
}

const ocrSchema = z.object({ pages: z.array(z.object({ page: z.number(), text: z.string() })) });
/** OCR for scanned PDFs: the model reads page images and transcribes text per page. */
export async function ocrPdf(fileName: string, pdfBase64: string): Promise<Page[]> {
  const key = process.env["LOVABLE_API_KEY"]!;
  const provider = createOpenAI({ baseURL: `${BASE}/v1`, apiKey: key, headers: { "Lovable-API-Key": key, "X-Lovable-AIG-SDK": "vercel-ai-sdk" } });
  const r = streamText({
    model: provider.responses("openai/gpt-6-astra"),
    system: "Transcribe the text of this scanned PDF exactly, page by page, preserving headings and table rows (cells separated by ' | '). Do not summarise, translate or add anything. Empty pages get empty text.",
    messages: [{ role: "user", content: [{ type: "text", text: `File: ${fileName}` }, { type: "file", data: pdfBase64, mediaType: "application/pdf", filename: fileName }] }],
    output: Output.object({ schema: ocrSchema }),
    providerOptions: { openai: { store: false, forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", include: ["reasoning.encrypted_content"] } },
  });
  return ((await r.output) as z.infer<typeof ocrSchema>).pages;
}

export async function indexDocument(db: DB, documentId: string, pages: Page[], pdfBase64?: string) {
  const { data: doc, error } = await db.from("kb_documents").select("id,file_name,user_id").eq("id", documentId).single();
  if (error || !doc) return { ok: false as const, error: "Document not found or not yours." }; // RLS = server-side access validation
  await db.from("kb_documents").update({ status: "processing", error: null }).eq("id", documentId);
  try {
    let ocr = false;
    const textLen = pages.reduce((a, p) => a + p.text.trim().length, 0);
    if (pdfBase64 && textLen < 50 * Math.max(1, pages.length)) { pages = await ocrPdf(doc.file_name, pdfBase64); ocr = true; }
    const chunks = chunkPages(pages);
    if (!chunks.length) throw new Error("No readable text was found in this document.");
    if (chunks.length > 1500) throw new Error(`Document too large (${chunks.length} sections; limit 1500).`);
    const vectors = await embed(chunks.map((c) => (c.section ? `${c.section}\n${c.content}` : c.content)));
    const del = await db.from("kb_chunks").delete().eq("document_id", documentId); if (del.error) throw del.error;
    for (let i = 0; i < chunks.length; i += 25) {
      const rows = chunks.slice(i, i + 25).map((c, j) => ({ document_id: documentId, chunk_index: c.index, page: c.page, section: c.section, content: c.content, embedding: JSON.stringify(vectors[i + j]) }));
      const ins = await db.from("kb_chunks").insert(rows); if (ins.error) throw ins.error;
    }
    const pageCount = pages.some((p) => p.page != null) ? Math.max(...pages.map((p) => p.page ?? 0)) : null;
    await db.from("kb_documents").update({ status: "indexed", chunk_count: chunks.length, page_count: pageCount, ocr, indexed_at: new Date().toISOString(), error: null }).eq("id", documentId);
    return { ok: true as const, chunks: chunks.length, ocr };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String((e as { message?: string }).message ?? e);
    console.error("kb index", documentId, msg);
    await db.from("kb_documents").update({ status: "failed", error: msg }).eq("id", documentId);
    return { ok: false as const, error: msg };
  }
}

export type Hit = { n: number; id: string; document_id: string; file_name: string; category: string; page: number | null; section: string | null; content: string; similarity: number };
export async function retrieve(db: DB, query: string, k = 6): Promise<Hit[]> {
  const [v] = await embed([query.slice(0, 4000)]);
  const { data, error } = await db.rpc("match_kb_chunks", { query_embedding: JSON.stringify(v), match_count: k });
  if (error) { console.error("kb retrieve", error); throw new Error("Knowledge search failed."); }
  return (data ?? []).filter((h) => h.similarity >= MIN_SIMILARITY).map((h, i) => ({ ...h, n: i + 1 }));
}
export function knowledgeContext(hits: Hit[]) {
  if (!hits.length) return "AGENCY KNOWLEDGE LIBRARY: no relevant sections found for this question.";
  return `AGENCY KNOWLEDGE LIBRARY (private; cite as [K1], [K2]…):\n${hits.map((h) => `[K${h.n}] ${h.file_name}${h.page ? ` p.${h.page}` : ""}${h.section ? ` — ${h.section}` : ""}\n${h.content}`).join("\n\n")}`;
}
