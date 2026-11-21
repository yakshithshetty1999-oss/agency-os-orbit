import { useState } from "react";
import { toast } from "sonner";
import { Check, X, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/app/ui-bits";
import { can } from "@/lib/brand/model";
import { brandId } from "@/lib/brand/store";
import { ACTION_MODE, ACTION_RISK, type ProposedAction } from "@/lib/assistant/engine";
import { aid } from "@/lib/assistant/store";
import { useAssistant } from "./useAssistant";

export type ActionState = ProposedAction & { status?: "Proposed" | "Succeeded" | "Failed" | "Cancelled"; result?: string };
const LABEL: Record<ProposedAction["type"], string> = { create_task: "Create task", create_reminder: "Create reminder", schedule_meeting: "Schedule meeting", draft_message: "Agency message draft", approve_item: "Approve item" };

export function useExecutor() {
  const a = useAssistant();
  const { b } = a;
  return (x: ProposedAction): { ok: boolean; result: string } => {
    const risk = ACTION_RISK[x.type];
    const fail = (why: string) => { a.log(LABEL[x.type], risk, "Failed", `${x.title}: ${why}`); return { ok: false, result: why }; };
    if (!a.space.settings.modes[ACTION_MODE[x.type]]) return fail(`${ACTION_MODE[x.type]} mode is turned off in assistant settings.`);
    if (x.type === "create_task" || x.type === "create_reminder") {
      if (!a.features.tasks) return fail("Task management needs the Growth plan or the Personal AI Assistant add-on.");
      const person = b.workspace.team.find((p) => p.name === x.assignee && p.status === "Active");
      if (!person) return fail(`${x.assignee ?? "No one"} is not an active member of this workspace, so the task was not assigned.`);
      a.mutate((s) => ({ ...s, tasks: [{ id: aid("task"), title: x.title, assignee: person.name, due: x.due ?? "", status: "Open", recurring: "None", reminder: x.type === "create_reminder", source: "AI assistant", createdAt: new Date().toISOString() }, ...s.tasks] }));
      a.log(LABEL[x.type], risk, "Succeeded", `${x.title} → ${person.name}${x.due ? ` by ${x.due}` : ""}`);
      return { ok: true, result: `Task created for ${person.name}${x.due ? `, due ${x.due}` : ""}.` };
    }
    if (x.type === "schedule_meeting") {
      if (!can(b.role, "collaboration")) return fail("Your role cannot schedule agency meetings.");
      const agency = b.workspace.agencies.find((g) => g.id === x.agencyId);
      b.update((w) => ({ ...w, meetings: [{ id: brandId("meeting"), title: x.title, agencyId: agency?.id ?? "", status: "Scheduled", date: x.due ?? "", description: x.detail, category: "Meeting", priority: "Medium", assignee: a.actor, amount: 0, due: x.due ?? "", attachment: "", comments: [], saved: false }, ...w.meetings] }), "Meeting scheduled via AI assistant");
      a.log(LABEL[x.type], risk, "Succeeded", `${x.title}${agency ? ` with ${agency.name}` : ""} on ${x.due ?? "date to confirm"}`);
      return { ok: true, result: `Meeting added to Brand OS Meetings${x.due ? ` for ${x.due}` : ""}. No calendar invite was sent (Google Calendar not connected).` };
    }
    if (x.type === "approve_item") {
      if (!can(b.role, "approve")) return fail("Your role does not have approval permission.");
      const item = b.workspace.approvals.find((p) => p.id === x.targetId && p.status === "Pending");
      if (!item) return fail("That approval is no longer pending or does not exist.");
      b.decide(item.id, "Approved", "Approved via AI assistant after explicit confirmation");
      a.log(LABEL[x.type], risk, "Succeeded", `Approved "${item.title}"`);
      return { ok: true, result: `"${item.title}" approved and recorded in the Decision Log.` };
    }
    return fail("Use the draft controls to post this message.");
  };
}

export function ActionCard({ action, onChange }: { action: ActionState; onChange: (next: ActionState) => void }) {
  const a = useAssistant();
  const run = useExecutor();
  const [body, setBody] = useState(action.body ?? "");
  const [confirmText, setConfirmText] = useState("");
  const risk = ACTION_RISK[action.type];
  const agency = a.b.workspace.agencies.find((g) => g.id === action.agencyId);
  const target = a.b.workspace.approvals.find((p) => p.id === action.targetId);
  const done = action.status && action.status !== "Proposed";
  const postMessage = () => {
    if (!a.features.communication) return onChange({ ...action, status: "Failed", result: "Communication drafting needs Brand Pro or higher." });
    if (!agency || agency.status !== "Connected") return onChange({ ...action, status: "Failed", result: "Choose a connected agency for this message." });
    a.b.update((w) => ({ ...w, messages: [...w.messages, { id: brandId("msg"), agencyId: agency.id, author: a.actor, text: body, at: new Date().toISOString(), attachments: [], read: true }] }), `Message to ${agency.name} posted via AI assistant`);
    a.log("Send agency message", "Medium", "Succeeded", `Posted to ${agency.name} in Brand OS Messages`);
    onChange({ ...action, body, status: "Succeeded", result: `Posted to ${agency.name} in Brand OS Messages.` });
    toast.success("Message posted in Brand OS Messages");
  };
  return (
    <div className="rounded-lg border bg-background p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold">{LABEL[action.type]}</span>
        <StatusBadge status={`${risk} risk`} />
        {done && <StatusBadge status={action.status!} />}
      </div>
      <p className="mt-1.5 font-medium">{action.title}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{action.detail}</p>
      <dl className="mt-2 grid gap-x-4 gap-y-0.5 text-xs text-muted-foreground sm:grid-cols-2">
        {action.assignee && <div>Assignee: <span className="text-foreground">{action.assignee}</span></div>}
        {action.due && <div>Date: <span className="text-foreground">{action.due}</span></div>}
        {agency && <div>Recipient: <span className="text-foreground">{agency.name}</span></div>}
        {target && <div>Item: <span className="text-foreground">{target.title}</span></div>}
      </dl>
      {done ? (
        <p className={`mt-2 text-xs ${action.status === "Succeeded" ? "text-success" : "text-muted-foreground"}`}>{action.result}</p>
      ) : action.type === "draft_message" ? (
        <div className="mt-2 space-y-2">
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} aria-label="Edit message draft" />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={postMessage} disabled={!body.trim()}><Check />Post in Brand OS Messages</Button>
            <Button size="sm" variant="outline" disabled title="Connect Gmail in Integrations">Email · connection required</Button>
            <Button size="sm" variant="outline" disabled title="Connect WhatsApp Business in Integrations">WhatsApp · connection required</Button>
            <Button size="sm" variant="ghost" onClick={() => { void navigator.clipboard?.writeText(body); toast.success("Draft copied"); }}>Copy</Button>
            <Button size="sm" variant="ghost" onClick={() => { a.log("Agency message draft", "Low", "Cancelled", action.title); onChange({ ...action, status: "Cancelled", result: "Draft discarded." }); }}><X />Discard</Button>
          </div>
        </div>
      ) : (
        <div className="mt-2 space-y-2">
          {risk === "High" && (
            <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-2 text-xs">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
              <div className="flex-1">High-risk action. Type <b>APPROVE</b> to confirm you want to approve this exact item.
                <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} className="mt-1.5 h-8" aria-label="Type APPROVE to confirm" />
              </div>
            </div>
          )}
          <div className="flex gap-2">
            <Button size="sm" disabled={risk === "High" && confirmText !== "APPROVE"} onClick={() => { const r = run(action); onChange({ ...action, status: r.ok ? "Succeeded" : "Failed", result: r.result }); r.ok ? toast.success(r.result) : toast.error(r.result); }}><Check />Confirm</Button>
            <Button size="sm" variant="ghost" onClick={() => { a.log(LABEL[action.type], risk, "Cancelled", action.title); onChange({ ...action, status: "Cancelled", result: "Cancelled — nothing was changed." }); }}><X />Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}
