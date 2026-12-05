import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireNonDemoAccount } from '@/lib/demo-access/safety';

// Signed-in users only. Demo: the client sends its role-scoped workspace snapshot as context.
// Production must build context server-side after verifying workspace membership.
export const askAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(12000) })).min(1).max(40),
      context: z.string().max(80000),
      mode: z.string().max(20),
    }),
  )
  .handler(async ({ data, context }) => {
    await requireNonDemoAccount(context.supabase);
    const { requireAiQuota, recordAiUsage } = await import("@/lib/ai-quota.server");
    await requireAiQuota(context.supabase, "brand-assistant");
    const { runAssistant } = await import("./assistant.server");
    const res = await runAssistant(data);
    if (res.ok) await recordAiUsage(context.supabase, "brand-assistant", "assistant");
    return res;
  });
