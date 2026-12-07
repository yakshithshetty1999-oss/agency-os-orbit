import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { LogIn, Hexagon, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useSessionUser } from '@/components/agency-assistant/useAgencyAI';
import { provisionDemoIdentities } from '@/lib/demo-access/accounts.functions';

export function AgencyLoginPage() {
  const [email,setEmail] = useState(''), [password,setPassword] = useState('');
  const [busy,setBusy] = useState(false), [error,setError] = useState('');
  const [identities,setIdentities] = useState<unknown>(null);
  const {user} = useSessionUser();
  const navigate = useNavigate(), queries = useQueryClient();
  const provision = useServerFn(provisionDemoIdentities);
  return <section className="mx-auto max-w-xl py-6">
    <div className="mb-5 flex items-center gap-2 text-lg font-semibold"><Hexagon className="size-5 text-primary"/>Agency OS</div>
    <h1 className="text-2xl font-semibold">Sign in to your agency</h1>
    {user && <div className="mt-4 flex flex-wrap items-center gap-3 text-sm"><span>Signed in as {user.email}</span><Button variant="outline" size="sm" onClick={async()=>{await queries.cancelQueries();queries.clear();await supabase.auth.signOut();void navigate({to:'/agency-login',replace:true});}}><LogOut/>Sign out</Button></div>}
    <form className="mt-6 space-y-4" onSubmit={async event=>{
      event.preventDefault();setBusy(true);setError('');
      try {
        await queries.cancelQueries();queries.clear();
        const {error: failure} = await supabase.auth.signInWithPassword({email:email.trim(),password});
        if (failure) throw failure;
        void navigate({to:'/workspace'});
      } catch(failure) {setError(failure instanceof Error ? failure.message : 'Sign-in failed.');}
      finally {setBusy(false);}
    }}>
      <label className="block space-y-1 text-sm">Email<Input type="email" required value={email} onChange={event=>setEmail(event.target.value)} autoComplete="username"/></label>
      <label className="block space-y-1 text-sm">Password<Input type="password" required value={password} onChange={event=>setPassword(event.target.value)} autoComplete="current-password"/></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button className="w-full" disabled={busy}><LogIn/>{busy ? 'Signing in…' : 'Login'}</Button>
    </form>
    {user && <details className="mt-6 text-xs text-muted-foreground"><summary>Demo account setup · environment provisioner only</summary><Button type="button" variant="outline" size="sm" className="mt-3" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{setIdentities(await provision());}catch(failure){setError(failure instanceof Error ? failure.message : 'Setup failed.');}finally{setBusy(false);}}}>Create demo identities</Button>{identities !== null && <output data-demo-identities={JSON.stringify(identities)} className="mt-2 block">Demo identities created. Workspace activation is pending.</output>}</details>}
  </section>;
}
