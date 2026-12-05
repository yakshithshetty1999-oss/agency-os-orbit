import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireNonDemoAccount } from '@/lib/demo-access/safety';

export const indexKnowledgeDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ documentId: z.string().uuid(), pages: z.array(z.object({ page: z.number().int().nullable(), text: z.string().max(400_000) })).max(3000), pdfBase64: z.string().max(42_000_000).optional() }))
  .handler(async ({ data, context }) => {
    await requireNonDemoAccount(context.supabase);
    const { requireAiQuota, recordAiUsage } = await import("@/lib/ai-quota.server");
    await requireAiQuota(context.supabase, "knowledge-index");
    const { indexDocument } = await import("./rag.server");
    const res = await indexDocument(context.supabase, data.documentId, data.pages, data.pdfBase64);
    if (res.ok) await recordAiUsage(context.supabase, "knowledge-index", "embeddings");
    return res;
  });

export const searchKnowledge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ query: z.string().min(2).max(2000) }))
  .handler(async ({ data, context }) => {
    await requireNonDemoAccount(context.supabase);
    const { retrieve } = await import("./rag.server");
    try { return { ok: true as const, hits: await retrieve(context.supabase, data.query, 10) }; } catch (e) { return { ok: false as const, error: (e as Error).message }; }
  });
