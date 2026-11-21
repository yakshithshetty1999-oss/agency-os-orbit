import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const extractImportFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ fileName: z.string().max(300), text: z.string().max(200_000).optional(), pdfBase64: z.string().max(28_000_000).optional() }))
  .handler(async ({ data }) => {
    const { extractDocument } = await import("./extract.server");
    return extractDocument(data);
  });
