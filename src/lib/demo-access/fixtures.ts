import type { DemoState } from '@/lib/demo/store';
import { initialDemoState } from '@/lib/demo/store';
import type { Client, Role } from '@/lib/demo/data';
import { demoEmail, type DemoSlug } from './model';
const labels = ['Lumen Goods','Mint Studio','Trail Supply'];
const ids = ['orbit-demo-lumen','orbit-demo-mint','orbit-demo-trail'];
const allowed: Record<DemoSlug,string[]> = {owner:ids,admin:ids,manager:ids,marketer:[ids[0] ?? ''],designer:[ids[1] ?? ''],seo:[ids[2] ?? '']};
export function orbitDemoState(slug: DemoSlug, sampleClients: Client[]): DemoState {
  const base = initialDemoState();
  const clients: Client[] = sampleClients.slice(0,3).map((client,index)=>({...client,id:ids[index] ?? '',name:`DEMO · ${labels[index] ?? 'Client'}`,manager:'Demo Manager',website:`${ids[index] ?? 'sample'}.example`,contacts:[{name:'Demo Brand Contact',role:'Brand Lead',email:'contact@example.test',phone:''}],notes:['Fictional Orbit Demo Agency record.'],retainer:20000,spend:10000,revenue:25000,purchases:25,impressions:4000,clicks:320,costs:{employee:6000,software:2000,other:1000}})).filter(client=>allowed[slug].includes(client.id));
  const role: Role = slug==='owner' ? 'Agency Owner' : slug==='admin' ? 'Admin' : slug==='manager' ? 'Marketing Manager' : slug==='designer' ? 'Creative Strategist' : 'Performance Marketer';
  return {...base,seeded:true,clients,employees:[{id:`demo-${slug}`,name:`Demo ${slug}`,role,email:demoEmail(slug),clients:clients.map(c=>c.id),capacity:40,score:0,monthlyCost:0}],
    tasks:[],campaigns:clients.map((client,index)=>({id:`orbit-demo-campaign-${index}`,clientId:client.id,name:`DEMO · ${client.name.replace('DEMO · ','')} sample campaign`,objective:'Sales',status:'Active',platform:'Meta',budget:12000,spend:10000,impressions:4000,clicks:320,atc:80,checkout:40,purchases:25,revenue:25000})),approvals:[],invoices:[],alerts:[],meetings:[],reports:[],messages:[],automations:[],documents:[],findings:[],integrations:base.integrations.map(i=>({...i,status:'Not connected'})),brandClientId:clients[0]?.id ?? '',profile:{...base.profile,name:'Orbit Demo Agency',website:'orbit.example',email:'hello@example.test',phone:'',address:'Fictional demo workspace'}};
}
