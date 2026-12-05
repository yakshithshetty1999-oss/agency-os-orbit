import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRouterState, Link } from '@tanstack/react-router';
import { createJSONStorage } from 'zustand/middleware';
import { supabase } from '@/integrations/supabase/client';
import { useSessionUser } from '@/components/agency-assistant/useAgencyAI';
import { initialDemoState, loadAgencySeed, useDemo } from '@/lib/demo/store';
import { getAgencySeed } from '@/lib/demo/seed.functions';
import { orbitDemoState } from '@/lib/demo-access/fixtures';
import { demoHome, demoPageAllowed, isDemoSlug, type DemoSlug } from '@/lib/demo-access/model';
import { Button } from '@/components/ui/button';
const DemoContext=createContext<{slug:DemoSlug|null;loading:boolean}>({slug:null,loading:true});
export const useDemoAccess=()=>useContext(DemoContext);
export function DemoAccessProvider({children}:{children:ReactNode}) {
  const {user,loading:authLoading}=useSessionUser();
  const [state,setState]=useState<{userId:string|null;slug:DemoSlug|null;loading:boolean;error:boolean}>({userId:null,slug:null,loading:true,error:false});
  const path=useRouterState({select:r=>r.location.pathname});
  useEffect(()=>{
    if(authLoading) return;
    let active=true;
    setState(previous=>({...previous,loading:true,error:false}));
    void (async()=>{
      const registration=user ? await supabase.from('demo_accounts').select('slug').eq('user_id',user.id).maybeSingle() : {data:null,error:null};
      if(!active) return;
      if(registration.error){setState({userId:user?.id ?? null,slug:null,loading:false,error:true});return;}
      const slug=isDemoSlug(registration.data?.slug) ? registration.data.slug : null;
      const seed=slug ? orbitDemoState(slug,(await getAgencySeed().catch(()=>({clients:[]}))).clients) : initialDemoState();
      if(!active) return;
      // Suspend writes before replacing in-memory data; never overwrite the preceding account's saved workspace.
      useDemo.persist.setOptions({storage:undefined});
      useDemo.setState({...seed,reset:()=>useDemo.setState(seed)});
      const storageName=slug ? `agency-os-orbit-demo-${user?.id}` : `agency-os-demo-v1-${user?.id}`;
      if(!slug){
        const legacy=localStorage.getItem('agency-os-demo-v1');
        if(legacy && !localStorage.getItem(storageName)) localStorage.setItem(storageName,legacy);
        if(legacy) localStorage.removeItem('agency-os-demo-v1');
      }
      useDemo.persist.setOptions({name:storageName,storage:createJSONStorage(()=>localStorage)});
      await useDemo.persist.rehydrate();
      if(!slug && user) await loadAgencySeed();
      if(active) setState({userId:user?.id ?? null,slug,loading:false,error:false});
    })();
    return ()=>{active=false;};
  },[user?.id,authLoading]);
  const loading=authLoading || state.loading || state.userId !== (user?.id ?? null);
  if(loading) return <div className="p-8 text-sm text-muted-foreground">Loading agency access…</div>;
  if(state.error) return <div role="alert" className="p-8 text-sm">Agency access could not be verified. Please reload.</div>;
  const slug=state.slug;
  const denied=slug !== null && !demoPageAllowed(path,slug);
  return <DemoContext.Provider value={{slug,loading:false}}>{denied && slug ? <section className="mx-auto max-w-lg p-8"><h1 className="text-xl font-semibold">Unavailable for this demo role</h1><p className="mt-2 text-sm text-muted-foreground">Payments, live integrations, private Brand OS data and unassigned modules are unavailable in Orbit Demo Agency.</p><Button asChild className="mt-5"><Link to={demoHome(slug)}>Open my workspace</Link></Button><Button asChild variant="outline" className="ml-2 mt-5"><Link to="/agency-login">Change demo account</Link></Button></section> : children}</DemoContext.Provider>;
}
