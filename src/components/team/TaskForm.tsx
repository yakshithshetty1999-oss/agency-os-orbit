import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useDemo } from "@/lib/demo/store";
import { PRIORITIES } from "@/lib/team/model";
import type { Team } from "./useTeam";

export function NewTaskButton({ team, projectId, label = "New task" }: { team: Team; projectId?: string; label?: string }) {
  const d = team.data!; const clients = useDemo((s) => s.clients);
  const manager = team.can("tasks.create_any");
  const blank = { title: "", description: "", client_id: d.projects.find((p) => p.id === projectId)?.client_id ?? "", project_id: projectId ?? "", assignee_id: d.me.user_id, reviewer_id: "", priority: "Medium", start_date: "", deadline: "", estimate_hours: "" };
  const [f, setF] = useState(blank), [open, setOpen] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const sel = "mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm";
  const myClients = team.can("clients.all") || manager ? clients : clients.filter((c) => d.me.client_ids.includes(c.id));
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setF(blank); }}>
      <DialogTrigger asChild><Button size="sm" className="bg-new text-destructive-foreground hover:bg-new/90"><Plus />{label}</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>New task</DialogTitle></DialogHeader>
        <form className="grid grid-cols-2 gap-3 text-xs" onSubmit={async (e) => {
          e.preventDefault();
          if (f.deadline && f.start_date && f.deadline < f.start_date) return void toast.error("Deadline is before the start date");
          const { error } = await supabase.from("team_tasks").insert({ agency_id: d.agency.id, title: f.title.trim(), description: f.description, client_id: f.client_id || null, project_id: f.project_id || null, assignee_id: f.assignee_id || null, reviewer_id: f.reviewer_id || null, priority: f.priority, start_date: f.start_date || null, deadline: f.deadline || null, estimate_hours: Number(f.estimate_hours) || 0 });
          if (error) return void toast.error(error.message);
          toast.success("Task created"); setOpen(false); void team.reload();
        }}>
          <label className="col-span-2">Title<Input className="mt-1" required value={f.title} onChange={set("title")} /></label>
          <label className="col-span-2">Description<Textarea className="mt-1" rows={3} value={f.description} onChange={set("description")} /></label>
          <label>Client / brand<select className={sel} value={f.client_id} onChange={set("client_id")}><option value="">Internal</option>{myClients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label>Project<select className={sel} value={f.project_id} onChange={set("project_id")}><option value="">None</option>{d.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label>Assignee<select className={sel} value={f.assignee_id} onChange={set("assignee_id")} disabled={!manager}>{(manager ? d.members : [d.me]).map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label>
          <label>Reviewer<select className={sel} value={f.reviewer_id} onChange={set("reviewer_id")}><option value="">No review needed</option>{d.members.map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label>
          <label>Priority<select className={sel} value={f.priority} onChange={set("priority")}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label>Estimate (hours)<Input className="mt-1" type="number" min="0" step="0.5" value={f.estimate_hours} onChange={set("estimate_hours")} /></label>
          <label>Start date<Input className="mt-1" type="date" value={f.start_date} onChange={set("start_date")} /></label>
          <label>Deadline<Input className="mt-1" type="date" value={f.deadline} onChange={set("deadline")} /></label>
          <Button className="col-span-2">Create task</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
