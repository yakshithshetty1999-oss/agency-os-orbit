import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { AI_MONTHLY_CAPS, type QuotaFeature } from "./ai-quota";

/** Server-side monthly cap per user, counted from append-only usage records. */
export async function requireAiQuota(client: SupabaseClient<Database>, feature: QuotaFeature) {
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  const { count, error } = await client.from("ai_usage").select("id", { count: "exact", head: true }).eq("feature", feature).gte("created_at", start.toISOString());
  if (error) throw new Error("Usage could not be verified.");
  if ((count ?? 0) >= AI_MONTHLY_CAPS[feature]) throw new Error("Monthly AI limit reached for this account.");
}

export async function recordAiUsage(client: SupabaseClient<Database>, feature: QuotaFeature, model: string, input = 0, output = 0) {
  await client.from("ai_usage").insert({ feature, model, input_tokens: input, output_tokens: output, workspace_id: feature === "brand-assistant" ? "brand-os" : "agency-os" });
}
