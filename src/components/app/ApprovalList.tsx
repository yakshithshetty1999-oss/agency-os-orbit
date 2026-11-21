import { useState } from "react";
import { toast } from "sonner";
import { Paperclip, Check, X, RotateCcw, MessageSquare } from "lucide-react";
import { StatusBadge, EmptyState } from "./ui-bits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useDemo } from "@/lib/demo/store";
import { TODAY, type Approval, type ApprovalStatus } from "@/lib/demo/data";
import { fmtDate } from "@/lib/format";

export function ApprovalList({ items, actor, canDecide = true }: { items: Approval[]; actor: string; canDecide?: boolean }) {
  const { update, clients } = useDemo();
  const [text, setText] = useState<Record<string, string>>({});
  const decide = (a: Approval, status: ApprovalStatus) => {
    const note = text[a.id]?.trim();
    if (status === "Changes requested" && !note) { toast.error("Add a comment describing the changes needed"); return; }
    update("approvals", (l) => l.map((x) => (x.id === a.id ? { ...x, status, comments: note ? [...x.comments, { by: actor, text: note, at: TODAY }] : x.comments } : x)));
    setText({ ...text, [a.id]: "" });
    toast.success(`${a.title}: ${status}`);
  };
  const comment = (a: Approval) => {
    const note = text[a.id]?.trim(); if (!note) return;
    update("approvals", (l) => l.map((x) => (x.id === a.id ? { ...x, comments: [...x.comments, { by: actor, text: note, at: TODAY }] } : x)));
    setText({ ...text, [a.id]: "" }); toast("Comment added");
  };
  if (!items.length) return <EmptyState title="Nothing to review" hint="New approval requests will appear here as soon as they are submitted." />;
  return (
    <div className="space-y-3">
      {items.map((a) => (
        <div key={a.id} className="rounded-lg border bg-card p-4">
          <div className="flex flex-wrap items-center gap-2"><Badge variant="outline" className="font-normal">{a.type}</Badge><span className="text-xs text-muted-foreground">{clients.find((c) => c.id === a.clientId)?.name}</span><StatusBadge status={a.status} className="ml-auto" /></div>
          <p className="mt-2 font-medium">{a.title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>Requested by {a.requestedBy}</span><span>Submitted {fmtDate(a.submitted)}</span><span className={a.deadline < TODAY && a.status === "Pending" ? "font-medium text-destructive" : ""}>Deadline {fmtDate(a.deadline)}</span></div>
          <button onClick={() => toast("Demo attachment — preview not available", { description: a.attachment })} className="mt-3 inline-flex items-center gap-1.5 rounded-md border bg-secondary px-2.5 py-1.5 text-xs hover:bg-accent"><Paperclip className="size-3" />{a.attachment}</button>
          {a.comments.length > 0 && <div className="mt-3 space-y-1.5 border-l-2 pl-3">{a.comments.map((c, i) => <p key={i} className="text-xs"><span className="font-medium">{c.by}</span> <span className="text-muted-foreground">· {fmtDate(c.at)}</span><br />{c.text}</p>)}</div>}
          <Textarea className="mt-3 min-h-14 text-sm" placeholder="Add a comment…" value={text[a.id] ?? ""} onChange={(e) => setText({ ...text, [a.id]: e.target.value })} />
          <div className="mt-2 flex flex-wrap gap-2">
            {canDecide && a.status !== "Approved" && <Button size="sm" onClick={() => decide(a, "Approved")}><Check className="size-3.5" />Approve</Button>}
            {canDecide && a.status !== "Rejected" && <Button size="sm" variant="outline" onClick={() => decide(a, "Rejected")}><X className="size-3.5" />Reject</Button>}
            {canDecide && <Button size="sm" variant="outline" onClick={() => decide(a, "Changes requested")}><RotateCcw className="size-3.5" />Request changes</Button>}
            <Button size="sm" variant="ghost" onClick={() => comment(a)} disabled={!text[a.id]?.trim()}><MessageSquare className="size-3.5" />Add comment</Button>
          </div>
        </div>
      ))}
    </div>
  );
}
