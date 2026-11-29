import { Link } from '@tanstack/react-router';
import { Kpi, Panel } from '@/components/app/ui-bits';
import { Button } from '@/components/ui/button';
import { useTeam } from '@/components/team/useTeam';
import { TeamGate } from '@/components/team/TeamGate';
import { useDemo } from '@/lib/demo/store';
import { inr,roas,fmtRoas } from '@/lib/format';
export function DemoAgencyDashboard(){
 const team=useTeam(), clients=useDemo(s=>s.clients),campaigns=useDemo(s=>s.campaigns);
 if(!team.data) return <TeamGate team={team} title="Demo Agency Dashboard">{null}</TeamGate>;
 const d=team.data,spend=campaigns.reduce((sum,c)=>sum+c.spend,0),revenue=campaigns.reduce((sum,c)=>sum+c.revenue,0);
 return <section><h1 className="text-2xl font-semibold">Orbit Demo Agency</h1><p className="mt-1 text-sm text-muted-foreground">{d.me.display_name} · {d.role.name} · fictional sample data</p>
 <div className="my-5 flex flex-wrap gap-2"><Button asChild><Link to="/team-projects">Projects</Link></Button><Button asChild variant="outline"><Link to="/team-tasks">Tasks & approvals</Link></Button><Button asChild variant="outline"><Link to="/team-members">Members & roles</Link></Button><Button asChild variant="outline"><Link to="/my-marketing/reports">Marketing reports</Link></Button></div>
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Kpi label="Demo clients" value={String(clients.length)} to="/clients"/><Kpi label="Active projects" value={String(d.projects.length)} to="/team-projects"/><Kpi label="Open tasks" value={String(d.tasks.filter(t=>!['Completed','Cancelled'].includes(t.status)).length)} to="/team-tasks"/><Kpi label="Pending reviews" value={String(d.tasks.filter(t=>t.status==='Review').length)} to="/team-tasks"/></div>
 <div className="mt-4 grid grid-cols-2 gap-3"><Kpi label="Sample ad spend" value={inr(spend)} to="/performance"/><Kpi label="Sample ROAS" value={fmtRoas(roas(revenue,spend))} to="/performance"/></div>
 <div className="mt-5 grid gap-4 lg:grid-cols-2"><Panel title="Demo client performance">{clients.map(c=><div key={c.id} className="flex flex-wrap justify-between gap-2 border-b py-3 text-sm last:border-0"><span>{c.name}</span><span>{inr(c.spend)} spend · {fmtRoas(roas(c.revenue,c.spend))}</span></div>)}</Panel><Panel title="Current team work">{d.tasks.slice(0,6).map(t=><Link key={t.id} to="/team-tasks" search={{task:t.id}} className="flex flex-wrap justify-between gap-2 border-b py-3 text-sm last:border-0"><span>{t.title}</span><span className="text-muted-foreground">{t.status}</span></Link>)}</Panel></div>
 </section>;
}
