import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { PageHeader, Panel, Avatar, EmptyState } from "@/components/app/ui-bits";
import { useBrand } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useDemo, uid } from "@/lib/demo/store";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/communication")({
  head: () => seo("Communication", "Message your agency team and see your conversation history."),
  component: BrandComms,
});

function BrandComms() {
  const b = useBrand();
  const update = useDemo((s) => s.update);
  const [t, setT] = useState("");
  const msgs = [...b.messages].sort((a, c) => a.at.localeCompare(c.at));
  return (
    <>
      <PageHeader title="Communication" description={`Conversation with your account manager, ${b.client.manager}. Internal agency discussions are never shown here.`} />
      <Panel bodyClass="p-0">
        <div className="max-h-[480px] space-y-3 overflow-y-auto p-4">{msgs.map((m) => <div key={m.id} className="flex gap-2.5"><Avatar name={m.from} /><div className="flex-1 rounded-lg border bg-background p-3"><div className="text-xs"><span className="font-medium">{m.from}</span> <Badge variant="outline" className="ml-1 font-normal">{m.channel}</Badge> <span className="text-muted-foreground">{fmtDate(m.at)}</span></div><p className="mt-1 text-sm">{m.text}</p></div></div>)}
          {!msgs.length && <EmptyState title="No messages yet" hint="Start the conversation below." />}</div>
        <div className="border-t p-3"><Textarea value={t} onChange={(e) => setT(e.target.value)} placeholder="Message your agency…" />
          <Button size="sm" className="mt-2 ml-auto flex" disabled={!t.trim()} onClick={() => { update("messages", (l) => [...l, { id: uid("ms"), clientId: b.client.id, channel: "Portal", from: b.user, text: t.trim(), at: new Date().toISOString().slice(0, 16), status: "Awaiting reply" }]); setT(""); toast.success("Message sent to your agency"); }}><Send className="size-3.5" />Send</Button></div>
      </Panel>
    </>
  );
}
