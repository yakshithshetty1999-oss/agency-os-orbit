import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireNonDemoAccount } from '@/lib/demo-access/safety';

// Signed-in users only. Demo: client sends a role/client-scoped snapshot; production must
// rebuild context server-side after verifying agency membership and client assignments.
export const askAgencyAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(12000) })).min(1).max(40), context: z.string().max(120000), mode: z.string().max(20), attachments: z.array(z.object({ name: z.string().max(200), mime: z.string().max(100), kind: z.enum(["image", "pdf", "text"]), data: z.string().max(9_000_000) })).max(5).optional() }))
  .handler(async ({ data, context }) => {
    await requireNonDemoAccount(context.supabase);
    const { requireAiQuota, recordAiUsage } = await import("@/lib/ai-quota.server");
    await requireAiQuota(context.supabase, "agency-assistant");
    const { runAgencyAssistant } = await import("./agency-assistant.server");
    const { retrieve, knowledgeContext } = await import("@/lib/knowledge/rag.server");
    // Retrieval runs as the signed-in user (RLS + auth.uid() in match_kb_chunks): only this agency's own documents.
    const lastUser = [...data.messages].reverse().find((m) => m.role === "user")?.text ?? "";
    let hits: Awaited<ReturnType<typeof retrieve>> = [], kbError: string | null = null;
    try { hits = await retrieve(context.supabase, lastUser, 6); } catch (e) { kbError = (e as Error).message; }
    const knowledge = kbError ? `AGENCY KNOWLEDGE LIBRARY: search unavailable (${kbError}). Say so if the user asks about their documents.` : knowledgeContext(hits);
    const { teamContext } = await import("@/lib/team/context.server");
    let team = ""; try { team = await teamContext(context.supabase, context.userId); } catch (e) { team = `TEAM WORKSPACE: unavailable (${(e as Error).message}).`; }
    const res = await runAgencyAssistant({ ...data, knowledge: `${knowledge}\n\n${team}` });
    if (res.ok) await recordAiUsage(context.supabase, "agency-assistant", "openai/gpt-6-astra", res.usage?.input ?? 0, res.usage?.output ?? 0);
    const cited = res.ok ? new Set(res.reply.sources.map((x) => x.replace(/[^\d]/g, ""))) : new Set<string>();
    const citations = hits.filter((h) => cited.has(String(h.n))).map((h) => ({ n: h.n, documentId: h.document_id, fileName: h.file_name, page: h.page, section: h.section, excerpt: h.content.slice(0, 400), similarity: Math.round(h.similarity * 100) / 100 }));
    return { ...res, citations, retrieved: hits.length, kbError };
  });

export const transcribeVoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ wavBase64: z.string().min(100).max(30_000_000), language: z.string().regex(/^[a-z]{2}$/).optional() }))
  .handler(async ({ data, context }) => {
    await requireNonDemoAccount(context.supabase);
    const { transcribeWav } = await import("./voice.server");
    return transcribeWav(data.wavBase64, data.language);
  });
export const speakText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ text: z.string().min(1).max(4000), voice: z.enum(["Kore", "Puck", "Charon", "Aoede", "Fenrir", "Leda"]).optional() }))
  .handler(async ({ data, context }) => {
    await requireNonDemoAccount(context.supabase);
    const { synthesize } = await import("./voice.server");
    return synthesize(data.text, data.voice);
  });
