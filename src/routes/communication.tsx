import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Mail, MessageCircle, NotebookPen, Globe, Send, FileText, Bell } from "lucide-react";
import { PageHeader, Panel, StatusBadge, ClientDot, Avatar, EmptyState } from "@/components/app/ui-bits";
import { Pick } from "@/components/app/forms";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useDemo, uid } from "@/lib/demo/store";
import type { Message } from "@/lib/demo/data";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/communication")({
  head: () => seo("Communication Hub", "Unified client conversations, email and WhatsApp activity, meeting notes and follow-ups."),
  component: Comms,
});
const icon = { Email: Mail, WhatsApp: MessageCircle, "Meeting note": NotebookPen, Portal: Globe };

function Comms() {
  const s = useDemo();
  const [client, setClient] = useState("evolving-apes");
  const [text, setText] = useState("");
  const [channel, setChannel] = useState<Message["channel"]>("Portal");
  const msgs = s.messages.filter((m) => m.clientId === client).sort((a, b) => a.at.localeCompare(b.at));
  const docs = s.documents.filter((d) => d.clientId === client && d.shared);
  const send = () => {
    if (!text.trim()) return;
    s.update("messages", (l) => [...l.map((m) => (m.clientId === client && m.status === "Awaiting reply" ? { ...m, status: "Replied" as const } : m)), { id: uid("ms"), clientId: client, channel, from: "Yakshith Shetty", text: text.trim(), at: new Date().toISOString().slice(0, 16), status: "Closed" }]);
    setText(""); toast.success(channel === "Portal" ? "Message posted to the brand portal" : `Logged as ${channel} (demo — not actually sent)`);
  };
  return (
    <>
      <PageHeader title="Communication Hub" description="One timeline for every client conversation." />
      <div className="mb-4 flex flex-wrap gap-2 rounded-lg border border-dashed bg-card p-3 text-xs text-muted-foreground"><span className="font-medium text-foreground">Channel status:</span>
        <span className="flex items-center gap-1"><Mail className="size-3" />Gmail <StatusBadge status="Not connected" /></span><span className="flex items-center gap-1"><MessageCircle className="size-3" />WhatsApp Business <StatusBadge status="Not connected" /></span><span className="flex items-center gap-1"><Globe className="size-3" />Brand Portal <StatusBadge status="Connected (demo)" /></span>
        <span>· Email & WhatsApp entries below are sample logs.</span></div>
      <div className="grid gap-4 lg:grid-cols-[240px_1fr_280px]">
        <Panel title="Conversations" bodyClass="p-0">{s.clients.map((c) => { const last = s.messages.filter((m) => m.clientId === c.id).sort((a, b) => b.at.localeCompare(a.at))[0]; const waiting = s.messages.some((m) => m.clientId === c.id && m.status === "Awaiting reply"); return (
          <button key={c.id} onClick={() => setClient(c.id)} className={cn("flex w-full items-center gap-2.5 border-b px-3 py-2.5 text-left last:border-0 hover:bg-secondary", client === c.id && "bg-accent/60")}>
            <ClientDot color={c.color} name={c.name} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{c.name}</span><span className="block truncate text-[11px] text-muted-foreground">{last?.text ?? "No messages"}</span></span>{waiting && <span className="size-2 rounded-full bg-warning" />}
          </button>
        ); })}</Panel>
        <Panel title="Timeline" bodyClass="flex flex-col p-0">
          <div className="max-h-[480px] flex-1 space-y-3 overflow-y-auto p-4">
            {msgs.length ? msgs.map((m) => { const I = icon[m.channel]; return (
              <div key={m.id} className="flex gap-2.5"><Avatar name={m.from} /><div className="min-w-0 flex-1 rounded-lg border bg-background p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-medium">{m.from}</span><Badge variant="outline" className="gap-1 font-normal"><I className="size-3" />{m.channel}</Badge><span className="text-muted-foreground">{fmtDate(m.at)}</span>
                  <select aria-label="Status" value={m.status} onChange={(e) => s.update("messages", (l) => l.map((x) => (x.id === m.id ? { ...x, status: e.target.value as Message["status"] } : x)))} className="ml-auto rounded border bg-card px-1 py-0.5 text-[11px]">{["Awaiting reply", "Replied", "Follow-up", "Closed"].map((o) => <option key={o}>{o}</option>)}</select></div>
                <p className="mt-1.5 text-sm">{m.text}</p></div></div>
            ); }) : <EmptyState title="No conversation yet" hint="Send the first message below." />}
          </div>
          <div className="border-t p-3"><Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message or log a note…" className="min-h-16" />
            <div className="mt-2 flex items-center gap-2"><div className="w-40"><Pick value={channel} onChange={(v) => setChannel(v as Message["channel"])} options={["Portal", "Email", "WhatsApp", "Meeting note"]} /></div><Button size="sm" className="ml-auto" onClick={send} disabled={!text.trim()}><Send className="size-3.5" />Send</Button></div></div>
        </Panel>
        <div className="space-y-4">
          <Panel title="Follow-up reminders" bodyClass="p-0">{msgs.filter((m) => m.status === "Follow-up" || m.status === "Awaiting reply").map((m) => <div key={m.id} className="flex items-start gap-2 border-b px-4 py-2.5 text-xs last:border-0"><Bell className="mt-0.5 size-3 text-warning" /><span className="flex-1">{m.from}: {m.text.slice(0, 60)}</span></div>)}
            {!msgs.some((m) => m.status === "Follow-up" || m.status === "Awaiting reply") && <p className="p-4 text-xs text-muted-foreground">No pending follow-ups — you're all caught up.</p>}</Panel>
          <Panel title="Important documents" bodyClass="p-0">{docs.map((d) => <div key={d.id} className="flex items-center gap-2 border-b px-4 py-2.5 text-xs last:border-0"><FileText className="size-3.5 text-muted-foreground" />{d.name}</div>)}{!docs.length && <p className="p-4 text-xs text-muted-foreground">No shared documents.</p>}</Panel>
        </div>
      </div>
    </>
  );
}
