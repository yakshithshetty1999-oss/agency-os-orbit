import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Send, Sparkles, ShieldCheck, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DemoBadge } from "./ui-bits";
import { cn } from "@/lib/utils";

export interface Proposal { label: string; run: () => string }
export interface Reply { text: string; proposal?: Proposal }
type Msg = { role: "user" | "ai"; text: string; proposal?: Proposal; state?: "pending" | "approved" | "declined" };

export function AIChat({ prompts, respond, intro, placeholder }: { prompts: string[]; respond: (q: string) => Reply; intro: string; placeholder?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "ai", text: intro }]);
  const [q, setQ] = useState("");
  const [thinking, setThinking] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs, thinking]);
  const ask = (text: string) => {
    if (!text.trim() || thinking) return;
    setMsgs((m) => [...m, { role: "user", text }]); setQ(""); setThinking(true);
    setTimeout(() => { const r = respond(text); setMsgs((m) => [...m, { role: "ai", text: r.text, ...(r.proposal ? { proposal: r.proposal, state: "pending" as const } : {}) }]); setThinking(false); }, 650);
  };
  const decide = (i: number, ok: boolean) => {
    setMsgs((m) => m.map((x, j) => (j === i ? { ...x, state: ok ? "approved" : "declined" } : x)));
    const p = msgs[i]?.proposal; if (ok && p) toast.success(p.run()); else toast("Action declined — nothing was changed");
  };
  return (
    <div className="flex h-[620px] flex-col rounded-lg border bg-card">
      <div className="flex items-center gap-2 border-b px-4 py-2.5 text-xs text-muted-foreground"><Sparkles className="size-3.5 text-primary" />Simulated assistant — answers are generated from sample demo data, no AI model is connected.<DemoBadge className="ml-auto" label="SIMULATED" /></div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.map((m, i) => (
          <div key={i} className={cn("flex", m.role === "user" && "justify-end")}>
            <div className={cn("max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm", m.role === "user" ? "bg-primary text-primary-foreground" : "border bg-background")}>
              <div className="whitespace-pre-line leading-relaxed">{m.text}</div>
              {m.proposal && (
                <div className="mt-3 rounded-md border border-dashed bg-secondary/60 p-2.5">
                  <p className="flex items-center gap-1.5 text-xs font-medium"><ShieldCheck className="size-3.5 text-primary" />Proposed action — needs your approval</p>
                  <p className="mt-1 text-xs">{m.proposal.label}</p>
                  {m.state === "pending" ? <div className="mt-2 flex gap-2"><Button size="sm" className="h-7 text-xs" onClick={() => decide(i, true)}><Check className="size-3" />Approve</Button><Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => decide(i, false)}><X className="size-3" />Decline</Button></div>
                    : <p className="mt-2 text-xs text-muted-foreground">{m.state === "approved" ? "✓ Approved and executed" : "Declined"}</p>}
                </div>
              )}
            </div>
          </div>
        ))}
        {thinking && <div className="flex gap-1 px-2"><span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" /><span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:120ms]" /><span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:240ms]" /></div>}
        <div ref={end} />
      </div>
      <div className="border-t p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">{prompts.map((p) => <button key={p} onClick={() => ask(p)} className="rounded-full border bg-background px-2.5 py-1 text-xs hover:border-primary/50 hover:bg-accent">{p}</button>)}</div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(q); }}><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder ?? "Ask anything about your clients…"} /><Button type="submit" disabled={!q.trim() || thinking} aria-label="Send"><Send className="size-4" /></Button></form>
      </div>
    </div>
  );
}
