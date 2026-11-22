import { useEffect, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import { Plus, Send } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Bar, Panel, StatusBadge } from "@/components/app/ui-bits";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useDemo } from "@/lib/demo/store";
import { PROJECT_STATUSES, parseMentions, projectProgress } from "@/lib/team/model";
import { useTeam, today, type TProject } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";
import { NewTaskButton } from "./TaskForm";
import { TaskCard } from "./TeamTasksPage";
import { TaskDrawer } from "./TaskDrawer";

function ProjectForm({ team }: { team: ReturnType<typeof useTeam> }) {
  const d = team.data!; const clients = useDemo((s) => s.clients);
  const blank = { name: "", description: "", client_id: "", owner_id: d.me.user_id, deadline: "", deliverables: "", member_ids: [] as string[] };
  const [f, setF] = useState(blank), [open, setOpen] = useState(false);
  const sel = "mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm";
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setF(blank); }}>
      <DialogTrigger asChild><Button size="sm" className="bg-new text-destructive-foreground hover:bg-new/90"><Plus />New project</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>New project</DialogTitle></DialogHeader>
        <form className="grid grid-cols-2 gap-3 text-xs" onSubmit={async (e) => { e.preventDefault(); const { error } = await supabase.from("team_projects").insert({ agency_id: d.agency.id, name: f.name.trim(), description: f.description, client_id: f.client_id || null, owner_id: f.owner_id, deadline: f.deadline || null, deliverables: f.deliverables, member_ids: f.member_ids, status: "Planning" }); if (error) return void toast.error(error.message); toast.success("Project created"); setOpen(false); void team.reload(); }}>
          <label className="col-span-2">Name<Input className="mt-1" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label className="col-span-2">Description<Textarea className="mt-1" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
          <label>Client<select className={sel} value={f.client_id} onChange={(e) => setF({ ...f, client_id: e.target.value })}><option value="">Internal</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label>Owner<select className={sel} value={f.owner_id} onChange={(e) => setF({ ...f, owner_id: e.target.value })}>{d.members.map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label>
          <label>Deadline<Input className="mt-1" type="date" required value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></label>
          <label className="col-span-2">Deliverables<Textarea className="mt-1" rows={2} required placeholder="e.g. 12 static ads, 4 reels, landing page" value={f.deliverables} onChange={(e) => setF({ ...f, deliverables: e.target.value })} /></label>
          <fieldset className="col-span-2"><legend>Team members</legend><div className="mt-1 flex flex-wrap gap-2">{d.members.map((m) => <label key={m.user_id} className="flex items-center gap-1 rounded border px-2 py-1"><input type="checkbox" checked={f.member_ids.includes(m.user_id)} onChange={(e) => setF({ ...f, member_ids: e.target.checked ? [...f.member_ids, m.user_id] : f.member_ids.filter((x) => x !== m.user_id) })} />{m.display_name}</label>)}</div></fieldset>
          <Button className="col-span-2">Create project</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ProjectDetail({ team, p }: { team: ReturnType<typeof useTeam>; p: TProject }) {
  const d = team.data!; const manage = team.can("projects.manage") || p.owner_id === d.me.user_id;
  const [ms, setMs] = useState({ title: "", due: "" }), [msgs, setMsgs] = useState<Tables<"team_messages">[]>([]), [body, setBody] = useState(""), [openId, setOpenId] = useState<string | null>(null);
  const loadMsgs = async () => { const { data } = await supabase.from("team_messages").select("*").eq("project_id", p.id).is("task_id", null).order("created_at"); setMsgs(data ?? []); };
  useEffect(() => { void loadMsgs(); }, [p.id]);
  const tasks = d.tasks.filter((t) => t.project_id === p.id); const mils = d.milestones.filter((m) => m.project_id === p.id);
  const late = p.deadline && p.deadline < today() && !["Delivered", "Cancelled"].includes(p.status);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 text-sm md:grid-cols-4">
        <p>Owner<br /><b>{team.nameOf(p.owner_id)}</b></p><p>Deadline<br /><b className={late ? "text-destructive" : ""}>{p.deadline ?? "—"}{late && " (delayed)"}</b></p>
        <label>Status<br /><select disabled={!manage} className="h-8 rounded-md border bg-background px-2 text-xs" value={p.status} onChange={async (e) => { const { error } = await supabase.from("team_projects").update({ status: e.target.value }).eq("id", p.id); if (error) toast.error(error.message); void team.reload(); }}>{PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <div>Progress {projectProgress(tasks, p.id)}%<Bar value={projectProgress(tasks, p.id)} /></div>
      </div>
      <p className="text-sm"><b>Deliverables:</b> {p.deliverables || "—"}</p>
      <p className="text-xs text-muted-foreground">Team: {p.member_ids.map((id) => team.nameOf(id)).join(", ") || "—"}</p>
      <Panel title="Milestones">
        {mils.map((m) => <label key={m.id} className="flex items-center gap-2 py-0.5 text-sm"><input type="checkbox" disabled={!manage} checked={m.done} onChange={async () => { await supabase.from("team_milestones").update({ done: !m.done }).eq("id", m.id); void team.reload(); }} /><span className={m.done ? "line-through text-muted-foreground" : ""}>{m.title}</span><span className={`ml-auto text-xs ${!m.done && m.due && m.due < today() ? "text-destructive" : "text-muted-foreground"}`}>{m.due}</span></label>)}
        {!mils.length && <p className="text-xs text-muted-foreground">No milestones yet.</p>}
        {manage && <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const { error } = await supabase.from("team_milestones").insert({ project_id: p.id, agency_id: d.agency.id, title: ms.title, due: ms.due || null }); if (error) toast.error(error.message); setMs({ title: "", due: "" }); void team.reload(); }}><Input className="h-8" required placeholder="Milestone" value={ms.title} onChange={(e) => setMs({ ...ms, title: e.target.value })} /><Input className="h-8 w-40" type="date" value={ms.due} onChange={(e) => setMs({ ...ms, due: e.target.value })} /><Button size="sm" variant="outline">Add</Button></form>}
      </Panel>
      <Panel title={`Tasks (${tasks.length})`} action={<NewTaskButton team={team} projectId={p.id} label="Add task" />}>
        <div className="grid gap-2 md:grid-cols-3">{tasks.map((t) => <div key={t.id}><TaskCard t={t} team={team} onOpen={() => setOpenId(t.id)} /><p className="mt-0.5 text-[10px] text-muted-foreground">{t.status}</p></div>)}</div>
      </Panel>
      <Panel title="Project discussion">
        {msgs.map((m) => <div key={m.id} className="border-b py-1.5 text-xs last:border-0"><b>{team.nameOf(m.author_id)}</b> <span className="text-muted-foreground">{new Date(m.created_at).toLocaleString("en-IN")}</span><p className="whitespace-pre-wrap">{m.body}</p></div>)}
        <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!body.trim()) return; const { error } = await supabase.from("team_messages").insert({ agency_id: d.agency.id, project_id: p.id, kind: "discussion", body: body.trim(), mentions: parseMentions(body, d.members) }); if (error) toast.error(error.message); setBody(""); void loadMsgs(); }}><Input className="h-8" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message the project team… @Name to mention" /><Button size="sm"><Send /></Button></form>
      </Panel>
      <TaskDrawer team={team} task={d.tasks.find((t) => t.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </div>
  );
}

export function TeamProjectsPage() {
  const team = useTeam(); const d = team.data; const clients = useDemo((s) => s.clients);
  const nav = useNavigate(); const search = useSearch({ from: "/team-projects" });
  const projects = (d?.projects ?? []).filter((p) => search.status === "active" ? ["Active", "Planning"].includes(p.status) : search.status === "open" ? !["Delivered", "Cancelled"].includes(p.status) : true);
  const p = projects.find((x) => x.id === search.project) ?? projects[0];
  const setSel = (project: string) => void nav({ to: "/team-projects", search: (prev) => ({ ...prev, project }), replace: true });
  return (
    <TeamGate team={team} title="Team Projects">
      {d && <>
        <NewHeader title="Team Projects" description="Projects with an owner, deadline, deliverables, milestones, tasks and discussion." actions={team.can("projects.manage") && <ProjectForm team={team} />} />
        {!d.projects.length ? <p className="text-sm text-muted-foreground">No projects you can see yet.{team.can("projects.manage") ? " Create the first one." : " A manager will add you to projects."}</p> : !projects.length ? <p className="text-sm text-muted-foreground">No projects match this filter.</p> : (
          <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
            <div className="space-y-2">{projects.map((x) => <button key={x.id} onClick={() => setSel(x.id)} className={`w-full rounded-md border p-3 text-left text-sm ${p?.id === x.id ? "border-new bg-new/5" : "bg-card"}`}><p className="font-medium">{x.name}</p><p className="text-xs text-muted-foreground">{clients.find((c) => c.id === x.client_id)?.name ?? "Internal"} · due {x.deadline ?? "—"}</p><div className="mt-1 flex items-center gap-2"><StatusBadge status={x.status} /><span className="text-xs">{projectProgress(d.tasks, x.id)}%</span></div></button>)}</div>
            {p && <Panel title={p.name} description={p.description}><ProjectDetail team={team} p={p} /></Panel>}
          </div>)}
      </>}
    </TeamGate>
  );
}
