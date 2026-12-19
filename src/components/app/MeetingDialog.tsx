import { useState } from "react";
import { useSessionState } from "@/hooks/useSessionState";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, Pick } from "./forms";
import { useDemo, uid } from "@/lib/demo/store";
import type { Meeting } from "@/lib/demo/data";

export function MeetingDialog({ open, onOpenChange, clientId }: { open: boolean; onOpenChange: (o: boolean) => void; clientId?: string }) {
  const { update, clients, employees } = useDemo();
  const blank = { title: "", clientId: clientId ?? "internal", date: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), time: "11:00", participants: [] as string[] };
  const [f, setF] = useSessionState("meeting-form", blank);
  const [err, setErr] = useState<Record<string, string>>({});
  const submit = () => {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 3) e["title"] = "Enter a meeting title";
    if (!f.date) e["date"] = "Pick a date";
    if (!clientId && !f.participants.length) e["p"] = "Add at least one participant";
    setErr(e); if (Object.keys(e).length) return;
    const m: Meeting = { id: uid("m"), title: f.title, type: f.clientId === "internal" ? "Internal" : "Client", date: f.date, time: f.time, participants: f.participants, notes: "", followUps: [], ...(f.clientId !== "internal" ? { clientId: f.clientId } : {}) };
    update("meetings", (l) => [...l, m]); toast.success("Meeting scheduled (demo — no calendar invite sent)"); setF(blank); onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent><DialogHeader><DialogTitle>{clientId ? "Request a meeting" : "Schedule meeting"}</DialogTitle><DialogDescription>Google Calendar sync is not connected in this demo.</DialogDescription></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Title" htmlFor="mt" error={err["title"]}><Input id="mt" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field></div>
          {!clientId && <div className="sm:col-span-2"><Field label="Client"><Pick value={f.clientId} onChange={(v) => setF({ ...f, clientId: v })} options={[{ value: "internal", label: "Internal meeting" }, ...clients.map((c) => ({ value: c.id, label: c.name }))]} /></Field></div>}
          <Field label="Date" htmlFor="md" error={err["date"]}><Input id="md" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Time" htmlFor="mtm"><Input id="mtm" type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field>
          {!clientId && <div className="sm:col-span-2"><Field label="Participants" error={err["p"]}><div className="grid grid-cols-2 gap-1.5">{employees.map((p) => <label key={p.id} className="flex items-center gap-1.5 text-sm"><Checkbox checked={f.participants.includes(p.name)} onCheckedChange={(v) => setF({ ...f, participants: v ? [...f.participants, p.name] : f.participants.filter((x) => x !== p.name) })} />{p.name}</label>)}</div></Field></div>}
        </div>
        <DialogFooter><Button onClick={submit}>{clientId ? "Send request" : "Schedule"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
