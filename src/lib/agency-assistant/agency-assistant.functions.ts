import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Signed-in users only. Demo: client sends a role/client-scoped snapshot; production must
// rebuild context server-side after verifying agency membership and client assignments.
export const askAgencyAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(12000) })).min(1).max(40), context: z.string().max(120000), mode: z.string().max(20), attachments: z.array(z.object({ name: z.string().max(200), mime: z.string().max(100), kind: z.enum(["image", "pdf", "text"]), data: z.string().max(9_000_000) })).max(5).optional() }))
  .handler(async ({ data }) => {
    const { runAgencyAssistant } = await import("./agency-assistant.server");
    return runAgencyAssistant(data);
  });

export const transcribeVoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ wavBase64: z.string().min(100).max(30_000_000), language: z.string().regex(/^[a-z]{2}$/).optional() }))
  .handler(async ({ data }) => {
    const { transcribeWav } = await import("./voice.server");
    return transcribeWav(data.wavBase64, data.language);
  });
export const speakText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ text: z.string().min(1).max(4000), voice: z.enum(["Kore", "Puck", "Charon", "Aoede", "Fenrir", "Leda"]).optional() }))
  .handler(async ({ data }) => {
    const { synthesize } = await import("./voice.server");
    return synthesize(data.text, data.voice);
  });
