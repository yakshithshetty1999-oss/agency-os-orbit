import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { DEMO_AGENCY_ID, DEMO_ROLES, demoEmail, isDemoSlug, isActiveDemoSlug, isPublicDemoSlug, type DemoSlug } from './model';

async function passwordFor(slug: DemoSlug) {
  const secret = process.env['AGENCY_DEMO_LOGIN_SECRET'];
  if (!secret) throw new Error('Demo access is not configured.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), {name:'HMAC',hash:'SHA-256'}, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`agency-demo-v1:${slug}`));
  return `D!a9${Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('')}`;
}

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
      const {data,error} = await supabaseAdmin.auth.admin.createUser({email:demoEmail(role.slug), password:await passwordFor(role.slug), email_confirm:true, user_metadata:{display_name:`Demo ${role.label}`}});
      if (error || !data.user) throw new Error(`Could not create ${role.label}. Existing identities are never overwritten; ask the environment provisioner to check setup.`);
      identities.push({slug:role.slug,user_id:data.user.id});
    }
    return identities;
  });

// Deliberately public shared-demo entry point. No caller-supplied email, password, user id or role grants.
export const signInDemo = createServerFn({method:'POST'})
  .inputValidator((input: {slug: unknown}) => {
    if (!isPublicDemoSlug(input.slug)) throw new Error('Choose a listed demo account.');
    return {slug:input.slug};
  })
  .handler(async ({data}) => {
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {data: environment} = await supabaseAdmin.from('demo_environments').select('enabled').eq('agency_id',DEMO_AGENCY_ID).maybeSingle();
    if (!environment?.enabled) throw new Error('Demo accounts are being prepared.');
    const {data: account} = await supabaseAdmin.from('demo_accounts').select('user_id').eq('agency_id',DEMO_AGENCY_ID).eq('slug',data.slug).maybeSingle();
    if (!account) throw new Error('This demo account is not ready.');
    const url = process.env['SUPABASE_URL'], key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    if (!url || !key) throw new Error('Sign-in is not configured.');
    const client = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey',key);
      return fetch(input,{...init,headers});
    }}});
    const {data: auth,error} = await client.auth.signInWithPassword({email:demoEmail(data.slug),password:await passwordFor(data.slug)});
    if (error || !auth.session || auth.user.id !== account.user_id) throw new Error('Demo sign-in is unavailable.');
    return {access_token:auth.session.access_token,refresh_token:auth.session.refresh_token};
  });
