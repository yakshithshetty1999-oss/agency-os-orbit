import { supabase } from "@/integrations/supabase/client";

type Registration = { slug: string | null; error: boolean };
const lookups = new Map<string, Promise<Registration>>();

/**
 * Shared-demo registration for one signed-in person, looked up once per session.
 * The auth provider starts it alongside the membership checks so the workspace
 * does not wait for a separate round trip after they finish. Failed lookups are
 * not kept, so a reload asks again.
 */
export function demoRegistration(userId: string): Promise<Registration> {
  const existing = lookups.get(userId);
  if (existing) return existing;
  const lookup = (async (): Promise<Registration> => {
    const { data, error } = await supabase.from("demo_accounts").select("slug").eq("user_id", userId).maybeSingle();
    if (error) {
      lookups.delete(userId);
      return { slug: null, error: true };
    }
    return { slug: data?.slug ?? null, error: false };
  })();
  lookups.set(userId, lookup);
  return lookup;
}

export function clearDemoRegistrations() {
  lookups.clear();
}
