import { createServerFn } from '@tanstack/react-start';

import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { DEMO_AGENCY_ID, DEMO_ROLES, demoEmail, type DemoSlug } from './model';

// Privileged identity creation only. Workspace seed rows are added through SQL, never here.
export const provisionDemoIdentities = createServerFn({method:'POST'})
  .middleware([requireSupabaseAuth])
  .handler(async ({context}) => {
    const {data: environment} = await context.supabase.from('demo_environments').select('provisioned_by').eq('agency_id',DEMO_AGENCY_ID).maybeSingle();
    if (!environment || environment.provisioned_by !== context.userId) throw new Error('Only the demo environment provisioner can create these identities.');
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {data: existing} = await supabaseAdmin.from('demo_accounts').select('slug,user_id').eq('agency_id',DEMO_AGENCY_ID);
    if (existing?.length) return existing;
    const identities: {slug: DemoSlug; user_id: string}[] = [];
    for (const role of DEMO_ROLES) {
      // The retired demo sign-in derived a shared password from AGENCY_DEMO_LOGIN_SECRET.
      // Provisioned identities now get an unguessable random password that is never returned,
      // logged or shared, so no automatic sign-in path and no shared credential remain.
      const {data,error} = await supabaseAdmin.auth.admin.createUser({email:demoEmail(role.slug), password:`${crypto.randomUUID()}-${crypto.randomUUID()}`, email_confirm:true, user_metadata:{display_name:`Demo ${role.label}`}});
      if (error || !data.user) throw new Error(`Could not create ${role.label}. Existing identities are never overwritten; ask the environment provisioner to check setup.`);
      identities.push({slug:role.slug,user_id:data.user.id});
    }
    return identities;
  });
