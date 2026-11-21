import { useState } from "react";
import { toast } from "sonner";
import { Check, X, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/app/ui-bits";
import { uid } from "@/lib/demo/store";
import type { Priority } from "@/lib/demo/data";
import { AGENCY_ACTION_MODE, AGENCY_ACTION_RISK, canApprove, type AgencyAction } from "@/lib/agency-assistant/engine";
import { aaid } from "@/lib/agency-assistant/store";
import { useAgencyAI } from "./useAgencyAI";

export type AgencyActionState = AgencyAction & { status?: "Proposed" | "Succeeded" | "Failed" | "Cancelled"; result?: string };
const LABEL: Record<AgencyAction["type"], string> = { create_task: "Create team task", schedule_meeting: "Schedule meeting", draft_client_message: "Client message draft", approve_item: "Approve item", change_budget: "Change campaign budget", pause_campaign: "Pause campaign" };
const PRIORITIES: Priority[] = ["Low", "Medium", "High", "Urgent"];

export function AgencyActionCard({ action, onChange }: { action: AgencyActionState; onChange: (n: AgencyActionState) => void }) {
  const a = useAgencyAI();
  const { demo } = a;
  const [body, setBody] = useState(action.body ?? "");
  const [confirm, setConfirm] = useState("");
  const risk = AGENCY_ACTION_RISK[action.type];
  const client = demo.clients.find((c) => c.id === action.clientId);
  const campaign = demo.campaigns.find((c) => c.id === action.targetId);
  const approval = demo.approvals.find((p) => p.id === action.targetId);
  const done = action.status && action.status !== "Proposed";
  const finish = (ok: boolean, result: string, logAction = LABEL[action.type]) => {
    a.log(logAction, risk, ok ? "Succeeded" : "Failed", `${action.title}: ${result}`, action.clientId ?? "");
    onChange({ ...action, body, status: ok ? "Succeeded" : "Failed", result });
    ok ? toast.success(result) : toast.error(result);
  };
  const run = () => {
    if (!a.ai.settings.modes[AGENCY_ACTION_MODE[action.type]]) return finish(false, `${AGENCY_ACTION_MODE[action.type]} mode is turned off.`);
    if (action.clientId && !a.allowed.includes(action.clientId)) return finish(false, `${a.actor.name} is not assigned to this client.`);
    if (action.type === "create_task") {
      if (!a.features.tasks) return finish(false, "Task workflows need the Growth plan or higher.");
      const person = demo.employees.find((e) => e.name === action.assignee);
      if (!person) return finish(false, `${action.assignee ?? "No one"} is not on the team.`);
      if (action.clientId && !["Agency Owner", "Admin"].includes(person.role) && !person.clients.includes(action.clientId)) return finish(false, `${person.name} is not assigned to ${client?.name}; assign the client to them first.`);
      demo.update("tasks", (t) => [{ id: uid("t"), title: action.title, clientId: action.clientId ?? "", assignee: person.name, status: "Not Started", priority: (PRIORITIES.includes(action.priority as Priority) ? action.priority : "Medium") as Priority, due: action.due ?? "", project: "AI assistant" }, ...t]);
      return finish(true, `Task added to Projects & Tasks for ${person.name}${action.due ? `, due ${action.due}` : ""}.`);
    }
    if (action.type === "schedule_meeting") {
      demo.update("meetings", (m) => [{ id: uid("m"), title: action.title, ...(action.clientId ? { clientId: action.clientId } : {}), type: action.clientId ? "Client" : "Internal", date: action.due ?? "", time: "11:00", participants: [a.actor.name], notes: action.detail, followUps: [] }, ...m]);
      return finish(true, `Meeting added to Meetings & Calendar${action.due ? ` on ${action.due}` : ""}. No calendar invite sent (Google Calendar not connected).`);
    }
    if (action.type === "approve_item") {
      if (!canApprove(a.actor.role)) return finish(false, `${a.actor.role} cannot approve items.`);
      if (!approval || approval.status !== "Pending") return finish(false, "That approval is no longer pending.");
      demo.update("approvals", (l) => l.map((p) => (p.id === approval.id ? { ...p, status: "Approved", comments: [...p.comments, { by: a.actor.name, text: "Approved via AI assistant after explicit confirmation", at: new Date().toISOString().slice(0, 10) }] } : p)));
      return finish(true, `"${approval.title}" approved in Agency OS.`);
    }
    // change_budget / pause_campaign: ad platforms are not connected → never pretend.
    return finish(false, "Meta Ads / Google Ads is not connected, so nothing was changed on the ad account.");
  };
  const asTask = () => {
    const owner = demo.employees.find((e) => e.role === "Performance Marketer" && (!action.clientId || e.clients.includes(action.clientId)));
    if (!owner) return finish(false, "No performance marketer is assigned to this client.");
    demo.update("tasks", (t) => [{ id: uid("t"), title: `Review: ${action.title}`, clientId: action.clientId ?? "", assignee: owner.name, status: "Not Started", priority: "High", due: action.due ?? "", project: "AI assistant" }, ...t]);
    finish(true, `Recorded as a review task for ${owner.name}. No campaign setting was changed.`, "Campaign change → task");
  };
  const post = (channel: "Portal") => {
    if (!client) return finish(false, "Choose a client for this message.");
    demo.update("messages", (m) => [{ id: uid("msg"), clientId: client.id, channel, from: a.actor.name, text: body, at: new Date().toISOString().slice(0, 16), status: "Awaiting reply" }, ...m]);
    a.ai.set((s) => ({ drafts: [{ id: aaid("d"), clientId: client.id, title: action.title, body, at: new Date().toISOString(), status: "Posted" }, ...s.drafts] }));
    finish(true, `Posted to ${client.name}'s Brand Portal messages.`, "Client message posted");
  };
  return (
    <div className="rounded-lg border bg-background p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold">{LABEL[action.type]}</span><StatusBadge status={`${risk} risk`} />{done && <StatusBadge status={action.status!} />}</div>
      <p className="mt-1.5 font-medium">{action.title}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{action.detail}</p>
      <dl className="mt-2 grid gap-x-4 gap-y-0.5 text-xs text-muted-foreground sm:grid-cols-2">
        {client && <div>Client: <span className="text-foreground">{client.name}</span></div>}
        {action.assignee && <div>Assignee: <span className="text-foreground">{action.assignee}</span></div>}
        {action.due && <div>Date: <span className="text-foreground">{action.due}</span></div>}
        {action.priority && <div>Priority: <span className="text-foreground">{action.priority}</span></div>}
        {campaign && <div>Campaign: <span className="text-foreground">{campaign.name} ({campaign.platform})</span></div>}
        {approval && <div>Item: <span className="text-foreground">{approval.title}</span></div>}
        {action.currentSetting && <div>Current: <span className="text-foreground">{action.currentSetting}</span></div>}
        {action.proposedSetting && <div>Proposed: <span className="text-foreground">{action.proposedSetting}</span></div>}
      </dl>
      {done ? <p className={`mt-2 text-xs ${action.status === "Succeeded" ? "text-success" : "text-muted-foreground"}`}>{action.result}</p>
        : action.type === "draft_client_message" ? (
          <div className="mt-2 space-y-2">
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} aria-label="Edit client message" />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={!body.trim() || !a.features.communication} onClick={() => post("Portal")}><Check />Post to Brand Portal</Button>
              <Button size="sm" variant="outline" disabled>Email · connection required</Button>
              <Button size="sm" variant="outline" disabled>WhatsApp · connection required</Button>
              <Button size="sm" variant="ghost" onClick={() => { a.ai.set((s) => ({ drafts: [{ id: aaid("d"), clientId: action.clientId ?? "", title: action.title, body, at: new Date().toISOString(), status: "Draft" }, ...s.drafts] })); toast.success("Saved to Client Communication drafts"); }}>Save draft</Button>
              <Button size="sm" variant="ghost" onClick={() => { a.log("Client message draft", "Low", "Cancelled", action.title, action.clientId ?? ""); onChange({ ...action, status: "Cancelled", result: "Draft discarded." }); }}><X />Discard</Button>
            </div>
          </div>
        ) : (
          <div className="mt-2 space-y-2">
            {(action.type === "change_budget" || action.type === "pause_campaign") && <p className="rounded-md border border-dashed p-2 text-xs text-muted-foreground">Campaign changes need a connected ad account. Meta Ads and Google Ads are not connected, so this can't be applied — you can record it as a review task for the media buyer instead.</p>}
            {risk === "High" && action.type === "approve_item" && (
              <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-2 text-xs"><ShieldAlert className="mt-0.5 size-3.5" /><div className="flex-1">High-risk action. Type <b>APPROVE</b> to confirm.<Input value={confirm} onChange={(e) => setConfirm(e.target.value)} className="mt-1.5 h-8" aria-label="Type APPROVE to confirm" /></div></div>
            )}
            <div className="flex flex-wrap gap-2">
              {action.type === "change_budget" || action.type === "pause_campaign"
                ? <><Button size="sm" variant="outline" disabled>Apply · ad account not connected</Button><Button size="sm" onClick={asTask}><Check />Create review task instead</Button></>
                : <Button size="sm" disabled={action.type === "approve_item" && confirm !== "APPROVE"} onClick={run}><Check />Confirm</Button>}
              <Button size="sm" variant="ghost" onClick={() => { a.log(LABEL[action.type], risk, "Cancelled", action.title, action.clientId ?? ""); onChange({ ...action, status: "Cancelled", result: "Cancelled — nothing was changed." }); }}><X />Cancel</Button>
            </div>
          </div>
        )}
    </div>
  );
}
