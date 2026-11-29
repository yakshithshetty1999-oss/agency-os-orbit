import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

/** Shared demo identities must never spend the project's live AI credits. */
export async function requireNonDemoAccount(client: SupabaseClient<Database>) {
  const { data, error } = await client.rpc('demo_agency_for_user');
  if (error) throw new Error('Account access could not be verified.');
  if (data) throw new Error('Live AI, voice and document processing are disabled for shared demo accounts.');
}