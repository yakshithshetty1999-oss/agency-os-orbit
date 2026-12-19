import { useCallback, useEffect, useState } from "react";
import { useSessionState } from "@/hooks/useSessionState";
import { toast } from "sonner";
import { Paperclip, Send, Check, X, RotateCcw, Share2, Trash2, Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/app/ui-bits";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useDemo, uid } from "@/lib/demo/store";
import { nextStatuses, parseMentions, PRIORITIES } from "@/lib/team/model";
import type { Team, TTask } from "./useTeam";
import { NewMark } from "./TeamGate";

type Check = { id: string; text: string; done: boolean };
const fmt = (s: string) => new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function TaskDrawer({ team, task, onClose }: { team: Team; task: TTask | null; onClose: () => void }) {
  const d = team.data!; const me = d.me.user_id;
  const [msgs, setMsgs] = useState<Tables<"team_messages">[]>([]), [files, setFiles] = useState<Tables<"team_task_files">[]>([]), [acts, setActs] = useState<Tables<"team_task_activity">[]>([]);
  const [comment, setComment] = useSessionState(`task-comment:${task?.id ?? ""}`, ""), [newItem, setNewItem] = useSessionState(`task-item:${task?.id ?? ""}`, ""), [feedback, setFeedback] = useSessionState(`task-feedback:${task?.id ?? ""}`, ""), [busy, setBusy] = useState(false);
  const clients = useDemo((s) => s.clients), updateDemo = useDemo((s) => s.update);
  const loadSide = useCallback(async (id: string) => {
    const [m, f, a] = await Promise.all([
      supabase.from("team_messages").select("*").eq("task_id", id).order("created_at"),
      supabase.from("team_task_files").select("*").eq("task_id", id).order("created_at", { ascending: false }),
      supabase.from("team_task_activity").select("*").eq("task_id", id).order("created_at", { ascending: false }),
    ]);

    setMsgs(m.data ?? []);
    setFiles(f.data ?? []);
    setActs(a.data ?? []);
  }, []);

  const taskId = task?.id;

  useEffect(() => {
    if (taskId) void loadSide(taskId);
  }, [taskId, loadSide]);
  if (!task) return null;
  const isAssignee = task.assignee_id === me, isReviewer = task.reviewer_id === me, isManager = team.can("tasks.create_any");
  const canEdit = isManager || task.created_by === me || isAssignee;
  const checklist = (Array.isArray(task.checklist) ? task.checklist : []) as Check[];
  const patch = async (p: Partial<TTask>, ok?: string) => {
    setBusy(true); const { error } = await supabase.from("team_tasks").update(p).eq("id", task.id); setBusy(false);
    if (error) { toast.error(error.message); return false; } if (ok) toast.success(ok); await team.reload(); await loadSide(task.id); return true;
  };
  const post = async (body: string, kind = "comment") => {
    const { error } = await supabase.from("team_messages").insert({ agency_id: d.agency.id, task_id: task.id, kind, body, mentions: parseMentions(body, d.members) });
    if (error) toast.error(error.message); else await loadSide(task.id);
  };
  const review = async (decision: "approve" | "revise" | "reject") => {
    if (decision !== "approve" && !feedback.trim()) return void toast.error(decision === "reject" ? "Give a reason for rejecting" : "Add feedback for the revision");
    const map = { approve: { status: "Approved", approval_status: "Approved" }, revise: { status: "Revision Required", approval_status: "Changes requested" }, reject: { status: "Revision Required", approval_status: "Rejected" } } as const;
    if (await patch(map[decision], decision === "approve" ? "Approved" : decision === "revise" ? "Revision requested" : "Rejected")) {
      if (feedback.trim()) await post(`${decision === "reject" ? "Rejected" : decision === "revise" ? "Revision requested" : "Approved"} (v${task.version}): ${feedback.trim()}`, "review");
      setFeedback("");
    }
  };
  const upload = async (f: File | undefined, kind: "deliverable" | "reference") => {
    if (!f) return; if (f.size > 25 * 1048576) return void toast.error("Max 25 MB");
    setBusy(true);
    const path = `${d.agency.id}/${task.id}/${Date.now()}-${f.name.replace(/[^\w.-]+/g, "_")}`;
    const up = await supabase.storage.from("team-files").upload(path, f);
    if (up.error) { setBusy(false); return void toast.error(up.error.message); }
    const { error } = await supabase.from("team_task_files").insert({ task_id: task.id, agency_id: d.agency.id, kind, file_name: f.name, storage_path: path, version: kind === "deliverable" ? task.version + (task.status === "Review" ? 0 : 1) : task.version });
    setBusy(false); if (error) toast.error(error.message); else { toast.success("File attached"); await loadSide(task.id); }
  };
  // Download through the signed-in client so access is re-checked on every open; no shareable link is issued.
  const open = async (path: string) => { const tab = window.open("", "_blank"); const s = await supabase.storage.from("team-files").download(path); if (s.error || !s.data) { tab?.close(); return void toast.error("You no longer have access to this file."); } const url = URL.createObjectURL(s.data); if (tab) tab.location.href = url; else window.location.assign(url); setTimeout(() => URL.revokeObjectURL(url), 60_000); };
  const share = async () => {
    if (!task.client_id) return void toast.error("Link a client first");
    if (!(await patch({ shared_with_brand: true }))) return;
    // Only the approved deliverable title/summary goes to the client portal — never internal comments or files.
    updateDemo("approvals", (a) => [{ id: uid("ap"), clientId: task.client_id!, type: "Creative", title: task.title, requestedBy: team.nameOf(task.assignee_id), submitted: new Date().toISOString().slice(0, 10), deadline: task.deadline ?? new Date().toISOString().slice(0, 10), description: `Approved deliverable v${task.version}, shared for your review.`, attachment: "", status: "Pending", comments: [] }, ...a] as typeof a);
    toast.success("Shared with the client for review in Brand OS");
  };
  const next = nextStatuses(task, { isAssignee, isReviewer, isManager }).filter((s) => !(task.status === "Review" && (s === "Approved" || s === "Revision Required")));
  const sel = "h-8 rounded-md border bg-background px-2 text-xs";
  return (
    <Sheet open={!!task} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader><SheetTitle className="flex items-center gap-2 pr-6 text-left">{task.title}<NewMark /></SheetTitle></SheetHeader>
        <div className="space-y-4 px-4 pb-8 text-sm">
          <div className="flex flex-wrap items-center gap-2"><StatusBadge status={task.status} /><span className="text-xs text-muted-foreground">Approval: {task.approval_status} · v{task.version}</span>{task.shared_with_brand && <span className="text-xs text-primary">Shared with client</span>}</div>
          {task.description && <p className="whitespace-pre-wrap text-muted-foreground">{task.description}</p>}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label>Assignee<select disabled={!(isManager || task.created_by === me)} className={`${sel} mt-1 w-full`} value={task.assignee_id ?? ""} onChange={(e) => void patch({ assignee_id: e.target.value || null })}><option value="">Unassigned</option>{d.members.map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label>
            <label>Reviewer<select disabled={!(isManager || task.created_by === me)} className={`${sel} mt-1 w-full`} value={task.reviewer_id ?? ""} onChange={(e) => void patch({ reviewer_id: e.target.value || null })}><option value="">No review</option>{d.members.map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label>
            <label>Priority<select disabled={!canEdit} className={`${sel} mt-1 w-full`} value={task.priority} onChange={(e) => void patch({ priority: e.target.value })}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
            <label>Deadline<input type="date" disabled={!canEdit} className={`${sel} mt-1 w-full`} value={task.deadline ?? ""} onChange={(e) => void patch({ deadline: e.target.value || null })} /></label>
            <p>Client: <b>{clients.find((c) => c.id === task.client_id)?.name ?? "Internal"}</b></p>
            <p>Project: <b>{d.projects.find((p) => p.id === task.project_id)?.name ?? "—"}</b></p>
            <p>Created by: <b>{team.nameOf(task.created_by)}</b></p><p>Start: <b>{task.start_date ?? "—"}</b> · Est. {String(task.estimate_hours)}h</p>
          </div>
          {next.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {next.map((s) => {
                const isResumeWork = task.status === "Revision Required" && s === "In Progress";
                const label = isResumeWork ? "Resume Work" : s === "Review" ? "Submit for review" : `Mark ${s}`;
                return (
                  <Button
                    key={s}
                    size="sm"
                    variant={s === "Review" || s === "Completed" ? "default" : "outline"}
                    disabled={busy}
                    onClick={() => void patch({ status: s }, `Moved to ${s}`)}
                  >
                    {label}
                  </Button>
                );
              })}
            </div>
          )}
          {task.status === "Review" && (isReviewer || team.can("tasks.review")) && (
            <div className="space-y-2 rounded-md border border-new/40 p-3">
              <p className="text-xs font-medium">Review v{task.version}</p>
              <Textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Feedback (required to request revision or reject)" rows={2} />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={busy} onClick={() => void review("approve")}><Check />Approve</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void review("revise")}><RotateCcw />Request revision</Button>
                <Button size="sm" variant="outline" className="text-destructive" disabled={busy} onClick={() => void review("reject")}><X />Reject</Button>
                <label className="inline-flex cursor-pointer items-center gap-1 text-xs text-primary"><Paperclip className="size-3" />Reference file<input type="file" hidden onChange={(e) => { void upload(e.target.files?.[0], "reference"); e.target.value = ""; }} /></label>
              </div>
            </div>)}
          {task.status === "Approved" || task.status === "Completed" ? (isManager && task.client_id && !task.shared_with_brand && <Button size="sm" variant="outline" onClick={() => void share()}><Share2 />Share approved deliverable with client</Button>) : null}

          <section><h3 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Checklist & subtasks</h3>
            {checklist.map((c) => <label key={c.id} className="flex items-center gap-2 py-0.5"><input type="checkbox" checked={c.done} disabled={!canEdit} onChange={() => void patch({ checklist: checklist.map((x) => x.id === c.id ? { ...x, done: !x.done } : x) })} /><span className={c.done ? "line-through text-muted-foreground" : ""}>{c.text}</span>{canEdit && <button aria-label="Remove item" className="ml-auto text-muted-foreground" onClick={() => void patch({ checklist: checklist.filter((x) => x.id !== c.id) })}><Trash2 className="size-3" /></button>}</label>)}
            {canEdit && <form className="mt-1 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!newItem.trim()) return; void patch({ checklist: [...checklist, { id: crypto.randomUUID(), text: newItem.trim(), done: false }] }); setNewItem(""); }}><Input className="h-8" value={newItem} onChange={(e) => setNewItem(e.target.value)} placeholder="Add checklist item" /><Button size="sm" variant="outline">Add</Button></form>}
          </section>

          <section><h3 className="mb-1 flex items-center justify-between text-xs font-semibold uppercase text-muted-foreground">Files & versions
            <label className="inline-flex cursor-pointer items-center gap-1 normal-case text-primary">{busy ? <Loader2 className="size-3 animate-spin" /> : <Paperclip className="size-3" />}Attach deliverable<input type="file" hidden onChange={(e) => { void upload(e.target.files?.[0], "deliverable"); e.target.value = ""; }} /></label></h3>
            {files.length ? files.map((f) => <button key={f.id} className="flex w-full items-center gap-2 py-0.5 text-left text-xs hover:underline" onClick={() => void open(f.storage_path)}><Paperclip className="size-3" />{f.file_name}<span className="ml-auto text-muted-foreground">{f.kind} · v{f.version} · {team.nameOf(f.uploaded_by)}</span></button>) : <p className="text-xs text-muted-foreground">No files yet.</p>}
          </section>

          <section><h3 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Comments</h3>
            {msgs.map((m) => <div key={m.id} className="border-b py-1.5 text-xs last:border-0"><b>{team.nameOf(m.author_id)}</b> <span className="text-muted-foreground">{m.kind === "review" ? "· review · " : "· "}{fmt(m.created_at)}</span><p className="whitespace-pre-wrap">{m.body}</p></div>)}
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!comment.trim()) return; void post(comment.trim()); setComment(""); }}><Input className="h-8" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Comment… use @Name to mention" aria-label="Comment" /><Button size="sm"><Send /></Button></form>
          </section>

          <section><h3 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Activity history</h3>
            {acts.map((a) => <p key={a.id} className="text-[11px] text-muted-foreground">{fmt(a.created_at)} · <b className="text-foreground">{team.nameOf(a.actor_id)}</b> {a.action}: {a.detail}</p>)}
          </section>
          {(isManager || task.created_by === me) && <Button size="sm" variant="ghost" className="text-destructive" onClick={async () => { if (!confirm("Delete this task and its comments and history?")) return; const { error } = await supabase.from("team_tasks").delete().eq("id", task.id); if (error) toast.error(error.message); else { onClose(); void team.reload(); } }}><Trash2 />Delete task</Button>}
        </div>
      </SheetContent>
    </Sheet>
  );
}
