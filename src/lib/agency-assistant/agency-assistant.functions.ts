import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Signed-in users only. Demo: client sends a role/client-scoped snapshot; production must
// rebuild context server-side after verifying agency membership and client assignments.
export const askAgencyAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(12000) })).min(1).max(40), context: z.string().max(120000), mode: z.string().max(20) }))
  .handler(async ({ data }) => {
    const { runAgencyAssistant } = await import("./agency-assistant.server");
    return runAgencyAssistant(data);
  });
