import { Link } from '@tanstack/react-router';
import { Kpi, Panel } from '@/components/app/ui-bits';
import { DemoTeamWorkloadPanel } from '@/components/app/DemoTeamWorkloadPanel';
import { Button } from '@/components/ui/button';
import { useTeam } from '@/components/team/useTeam';
import { TeamGate } from '@/components/team/TeamGate';
import { useDemo } from '@/lib/demo/store';
import { inr,roas,fmtRoas } from '@/lib/format';
export function DemoAgencyDashboard(){
 const team=useTeam(), clients=useDemo(s=>s.clients),campaigns=useDemo(s=>s.campaigns);
 if(!team.data) return <TeamGate team={team} title="Demo Agency Dashboard">{null}</TeamGate>;
 const d=team.data,spend=campaigns.reduce((sum,c)=>sum+c.spend,0),revenue=campaigns.reduce((sum,c)=>sum+c.revenue,0);
 return <section className="min-w-0"><h1 className="break-words text-2xl font-semibold">Orbit Demo Agency</h1><p className="mt-1 text-sm text-muted-foreground">{d.me.display_name} · {d.role.name} · fictional sample data</p>
 <div className="my-5 flex flex-wrap gap-2"><Button asChild><Link to="/team-projects">Projects</Link></Button><Button asChild variant="outline"><Link to="/team-tasks">Tasks & approvals</Link></Button><Button asChild variant="outline"><Link to="/team-members">Members & roles</Link></Button><Button asChild variant="outline"><Link to="/my-marketing/reports">Marketing reports</Link></Button></div>
 <div className="grid min-w-0 grid-cols-1 gap-3 min-[24rem]:grid-cols-2 lg:grid-cols-4"><Kpi className="dashboard-kpi" label="Demo clients" value={String(clients.length)} to="/clients"/><Kpi className="dashboard-kpi" label="Active projects" value={String(d.projects.length)} to="/team-projects"/><Kpi className="dashboard-kpi" label="Open tasks" value={String(d.tasks.filter(t=>!['Completed','Cancelled'].includes(t.status)).length)} to="/team-tasks"/><Kpi className="dashboard-kpi" label="Pending reviews" value={String(d.tasks.filter(t=>t.status==='Review').length)} to="/team-tasks"/></div>
 <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 min-[24rem]:grid-cols-2"><Kpi className="dashboard-kpi" label="Sample ad spend" value={inr(spend)} to="/performance"/><Kpi className="dashboard-kpi" label="Sample ROAS" value={fmtRoas(roas(revenue,spend))} to="/performance"/></div>
 <section aria-labelledby="demo-operations-heading" className="mt-5"><h2 id="demo-operations-heading" className="ds-section-title font-semibold">Operations &amp; Delivery</h2><div className="mt-3"><DemoTeamWorkloadPanel /></div></section>
 <div className="mt-5 grid min-w-0 gap-4 lg:grid-cols-2"><Panel className="min-w-0" title="Demo client performance">{clients.map(c=><div key={c.id} className="flex flex-wrap justify-between gap-2 border-b py-3 text-sm last:border-0"><span className="min-w-0 break-words">{c.name}</span><span className="break-words">{inr(c.spend)} spend · {fmtRoas(roas(c.revenue,c.spend))}</span></div>)}</Panel><Panel className="min-w-0" title="Current team work">{d.tasks.slice(0,6).map(t=><Link key={t.id} to="/team-tasks" search={{task:t.id}} className="flex flex-wrap justify-between gap-2 border-b py-3 text-sm last:border-0"><span className="min-w-0 break-words">{t.title}</span><span className="text-muted-foreground">{t.status}</span></Link>)}</Panel></div>
 </section>;
}
