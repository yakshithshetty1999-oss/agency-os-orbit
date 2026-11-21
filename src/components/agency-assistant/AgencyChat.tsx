import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { Bot, Mic, Paperclip, Plus, Search, Send, Trash2, BookOpen, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EmptyState } from "@/components/app/ui-bits";
import { AGENCY_MODES, type AgencyMode, type AgencyReply } from "@/lib/agency-assistant/engine";
import { askAgencyAssistant } from "@/lib/agency-assistant/agency-assistant.functions";
import { addMessage, createThread, deleteThread, getThread, listMessages, listThreads, renameThread, updateMessageMeta, type MessageRow, type ThreadRow } from "@/lib/assistant/threads";
import { readKnowledgeFile } from "@/components/assistant/knowledge";
import { AgencyActionCard, type AgencyActionState } from "./AgencyActionCard";
import { useAgencyAI, AGENCY_WORKSPACE } from "./useAgencyAI";
import { cn } from "@/lib/utils";

export const AGENCY_PROMPTS = [
  "Analyse the performance of all my active clients.",
  "Which clients need immediate attention?",
  "Find wasted advertising spend across my clients.",
  "Analyse Evolving Apes using our creative testing framework.",
  "What should we do next for Evolving Apes?",
  "Show all overdue tasks and who owns them.",
  "Create three creative testing tasks for Evolving Apes.",
  "Prepare a message for Evolving Apes explaining why their CPA is high this month.",
  "Prepare my weekly agency performance summary.",
];

export function useStartAgencyChat() {
  const a = useAgencyAI();
  const navigate = useNavigate();
  return async (prompt?: string, clients: string[] = []) => {
    if (!a.session.user) { toast.error("Sign in to chat with the assistant."); void navigate({ to: "/brand/login" }); return; }
    try {
      const id = await createThread(AGENCY_WORKSPACE, prompt ? prompt.slice(0, 60) : "New conversation");
      void navigate({ to: "/assistant/chat/$threadId", params: { threadId: id }, search: { ...(prompt ? { q: prompt } : {}), ...(clients.length ? { clients: clients.join(",") } : {}) } });
    } catch { toast.error("Could not start a conversation."); }
  };
}

function SignIn() {
  return <EmptyState title="Sign in to chat with your assistant" hint="Conversations are saved privately to your account. Use the same account as Brand OS." action={<Button asChild><Link to="/brand/login">Sign in</Link></Button>} />;
}

function Threads({ activeId }: { activeId?: string }) {
  const a = useAgencyAI();
  const start = useStartAgencyChat();
  const navigate = useNavigate();
  const [threads, setThreads] = useState<ThreadRow[]>([]), [q, setQ] = useState("");
  useEffect(() => { if (a.session.user) listThreads(AGENCY_WORKSPACE).then(setThreads).catch(() => toast.error("Could not load conversations.")); }, [a.session.user, activeId]);
  return (
    <aside className="flex min-h-0 flex-col gap-3 border-b pb-4 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-4">
      <Button onClick={() => void start()}><Plus />New conversation</Button>
      <div className="relative"><Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations" className="pl-8" aria-label="Search conversations" /></div>
      <div className="max-h-48 space-y-0.5 overflow-y-auto lg:max-h-none lg:flex-1">
        {threads.filter((t) => t.title.toLowerCase().includes(q.toLowerCase())).map((t) => (
          <div key={t.id} className={cn("group flex items-center rounded-md text-sm hover:bg-secondary", t.id === activeId && "bg-secondary")}>
            <Link to="/assistant/chat/$threadId" params={{ threadId: t.id }} className="min-w-0 flex-1 truncate px-2 py-1.5">{t.title}</Link>
            <button aria-label={`Delete ${t.title}`} className="p-1.5 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100 focus:opacity-100" onClick={async () => { await deleteThread(t.id); setThreads((l) => l.filter((x) => x.id !== t.id)); if (t.id === activeId) void navigate({ to: "/assistant/chat" }); }}><Trash2 className="size-3.5" /></button>
          </div>
        ))}
        {threads.length === 0 && <p className="px-2 py-3 text-xs text-muted-foreground">No conversations yet.</p>}
      </div>
      <p className="text-[11px] text-muted-foreground">Saved privately to your account.</p>
    </aside>
  );
}

export function AgencyChatIndex() {
  const a = useAgencyAI();
  const start = useStartAgencyChat();
  const navigate = useNavigate();
  useEffect(() => { if (a.session.user) listThreads(AGENCY_WORKSPACE).then((t) => { if (t[0]) void navigate({ to: "/assistant/chat/$threadId", params: { threadId: t[0].id }, replace: true }); }).catch(() => {}); }, [a.session.user]);
  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">AI Chat</h1>
      {a.session.loading ? null : !a.session.user ? <SignIn /> : (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]"><Threads />
          <div className="rounded-lg border bg-card p-6"><p className="text-sm font-medium">Start with a question</p><div className="mt-3 flex flex-wrap gap-2">{AGENCY_PROMPTS.map((p) => <Button key={p} size="sm" variant="outline" onClick={() => void start(p)}>{p}</Button>)}</div></div>
        </div>
      )}
    </div>
  );
}

type Meta = { agent?: string; dataNote?: string; sources?: string[]; actions?: AgencyActionState[]; error?: boolean; clients?: string[] };
const RANGES = ["Last 30 days (sample)", "Last 7 days", "This month", "Previous period comparison"];

export function AgencyChatThread({ threadId, q, clients }: { threadId: string; q?: string | undefined; clients?: string | undefined }) {
  const a = useAgencyAI();
  const navigate = useNavigate();
  const [thread, setThread] = useState<ThreadRow | null | undefined>(undefined);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [input, setInput] = useState(""), [mode, setMode] = useState<AgencyMode>("Ask"), [busy, setBusy] = useState(false);
  const [scope, setScope] = useState<string[]>(clients ? clients.split(",").filter(Boolean) : []);
  const [range, setRange] = useState(RANGES[0]!), [campaignId, setCampaignId] = useState("");
  const sentQ = useRef(false), inputRef = useRef<HTMLTextAreaElement>(null), endRef = useRef<HTMLDivElement>(null), fileRef = useRef<HTMLInputElement>(null);
  const myClients = a.demo.clients.filter((c) => a.allowed.includes(c.id));
  useEffect(() => { if (a.session.user) Promise.all([getThread(threadId), listMessages(threadId)]).then(([t, m]) => { setThread(t); setMessages(m); }).catch(() => setThread(null)); }, [threadId, a.session.user]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [messages.length, busy]);
  useEffect(() => { if (!busy) inputRef.current?.focus(); }, [busy]);
  useEffect(() => { if (thread && q && !sentQ.current && messages.length === 0) { sentQ.current = true; void navigate({ to: "/assistant/chat/$threadId", params: { threadId }, search: {}, replace: true }); void send(q); } }, [thread, q]);
  const toggle = (id: string) => { setCampaignId(""); setScope((s) => s.includes(id) ? s.filter((x) => x !== id) : a.features.multiClient ? [...s, id] : [id]); };

  const send = async (text: string) => {
    const prompt = text.trim();
    if (!prompt || busy || !thread) return;
    if (a.remaining === 0) { toast.error("Monthly AI message limit reached for your plan."); return; }
    if (!a.features.multiClient && scope.length !== 1) { toast.error("Your plan analyses one client at a time — pick a client first."); return; }
    setBusy(true); setInput("");
    try {
      const userMsg = await addMessage(threadId, "user", prompt, { mode, clients: scope });
      const history = [...messages, userMsg];
      setMessages(history);
      if (messages.length === 0) void renameThread(threadId, prompt.slice(0, 60));
      a.ai.set((s) => { const month = new Date().toISOString().slice(0, 7); return { usage: { ...s.usage, month, messages: (s.usage.month === month ? s.usage.messages : 0) + 1 } }; });
      const res = await askAgencyAssistant({ data: { messages: history.slice(-20).map((m) => ({ role: m.role, text: m.content })), context: a.context(prompt, scope, range, campaignId), mode } });
      if (!res.ok) { const err = await addMessage(threadId, "assistant", res.error, { error: true }); setMessages((l) => [...l, err]); a.log("Assistant answer", "Low", "Failed", res.error); return; }
      const r: AgencyReply = res.reply;
      const saved = await addMessage(threadId, "assistant", r.answer, { agent: r.agent, dataNote: r.dataNote, sources: r.sources, actions: r.actions.map((x) => ({ ...x, status: "Proposed" })) });
      setMessages((l) => [...l, saved]);
      a.log(`${r.agent} answer`, "Low", "Succeeded", prompt.slice(0, 120), scope.join(","));
    } catch { toast.error("The message could not be saved or answered. Please try again."); setInput(prompt); }
    finally { setBusy(false); }
  };
  const setAction = async (m: MessageRow, i: number, next: AgencyActionState) => {
    const meta = { ...(m.meta as Meta) }; meta.actions = (meta.actions ?? []).map((x, j) => (j === i ? next : x));
    setMessages((l) => l.map((x) => (x.id === m.id ? { ...x, meta } : x)));
    try { await updateMessageMeta(m.id, meta); } catch { toast.error("Could not save the action result."); }
  };
  const attach = async (f?: File) => {
    if (!f) return;
    if (!a.features.knowledge) { toast.error("The agency knowledge base needs the Premium AI Assistant plan."); return; }
    const d = await readKnowledgeFile(f, "Other");
    a.ai.set((s) => ({ docs: [{ ...d, collection: "Uploads", access: "All agency" }, ...s.docs], usage: { ...s.usage, docs: s.usage.docs + 1 } }));
    toast.success(d.status === "Ready" ? `${f.name} added to the agency knowledge base` : `${f.name} saved — text extraction for this file type isn't connected yet`);
  };

  if (!a.session.loading && !a.session.user) return <SignIn />;
  const scopedCampaigns = scope.length === 1 ? a.demo.campaigns.filter((c) => c.clientId === scope[0]) : [];
  return (
    <div className="grid gap-4 lg:h-[calc(100dvh-8rem)] lg:grid-cols-[260px_1fr]">
      <Threads activeId={threadId} />
      <section className="flex min-h-[70dvh] min-w-0 flex-col rounded-lg border bg-card lg:min-h-0">
        <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">{thread?.title ?? "Conversation"}</h1>
          <div role="radiogroup" aria-label="Assistant mode" className="flex flex-wrap rounded-md border p-0.5">
            {AGENCY_MODES.filter((m) => a.ai.settings.modes[m]).map((m) => <button key={m} role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={cn("rounded px-2 py-0.5 text-xs", mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{m}</button>)}
          </div>
        </header>
        <div className="flex flex-wrap items-center gap-1.5 border-b px-4 py-2">
          <span className="text-xs text-muted-foreground">Clients:</span>
          <button onClick={() => { setScope([]); setCampaignId(""); }} disabled={!a.features.multiClient} className={cn("rounded-full border px-2 py-0.5 text-xs disabled:opacity-50", scope.length === 0 && "border-primary bg-primary/10 text-primary")}>Agency-wide</button>
          {myClients.map((c) => <button key={c.id} aria-pressed={scope.includes(c.id)} onClick={() => toggle(c.id)} className={cn("rounded-full border px-2 py-0.5 text-xs", scope.includes(c.id) && "border-primary bg-primary/10 text-primary")}>{c.name}</button>)}
          <select aria-label="Date range" value={range} onChange={(e) => setRange(e.target.value)} className="ml-auto h-7 rounded-md border bg-card px-1.5 text-xs">{RANGES.map((r) => <option key={r}>{r}</option>)}</select>
          {scopedCampaigns.length > 0 && <select aria-label="Campaign" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className="h-7 max-w-48 rounded-md border bg-card px-1.5 text-xs"><option value="">All campaigns</option>{scopedCampaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
        </div>
        <div className="flex items-center gap-2 bg-secondary/40 px-4 py-1.5 text-[11px] text-muted-foreground"><Database className="size-3" />Acting as {a.actor.name} ({a.actor.role}) · {a.allowed.length} authorised clients · sample data · last live sync: never{a.remaining !== null && <span className="ml-auto">{a.remaining} AI messages left</span>}</div>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5">
          {thread === null && <EmptyState title="Conversation not found" hint="It may have been deleted or belongs to another account." />}
          {thread && messages.length === 0 && !busy && <div className="mx-auto max-w-xl text-center"><Bot className="mx-auto size-8 text-primary" /><p className="mt-2 text-sm font-medium">What should we look at across your clients?</p><div className="mt-4 flex flex-wrap justify-center gap-2">{AGENCY_PROMPTS.slice(0, 6).map((p) => <Button key={p} size="sm" variant="outline" onClick={() => void send(p)}>{p}</Button>)}</div></div>}
          {messages.map((m) => { const meta = m.meta as Meta; return m.role === "user" ? (
            <div key={m.id} className="flex flex-col items-end gap-1"><div className="max-w-[85%] whitespace-pre-wrap rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">{m.content}</div>{!!meta.clients?.length && <span className="text-[10px] text-muted-foreground">Scope: {meta.clients.map((id) => a.demo.clients.find((c) => c.id === id)?.name ?? id).join(", ")}</span>}</div>
          ) : (
            <div key={m.id} className="flex gap-3"><div className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-background"><Bot className="size-4 text-primary" /></div>
              <div className="min-w-0 flex-1 space-y-2">
                {meta.agent && <p className="text-[11px] font-medium text-muted-foreground">{meta.agent} agent</p>}
                <div className={cn("assistant-md text-sm", meta.error && "text-destructive")}><ReactMarkdown>{m.content}</ReactMarkdown></div>
                {!!meta.sources?.length && <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><BookOpen className="size-3" />Agency knowledge used: {meta.sources.join(", ")}</p>}
                {meta.dataNote && <p className="text-[11px] text-muted-foreground">{meta.dataNote}</p>}
                {meta.actions?.map((x, i) => <AgencyActionCard key={i} action={x} onChange={(n) => void setAction(m, i, n)} />)}
              </div>
            </div>); })}
          {busy && <div className="flex gap-3"><div className="flex size-7 items-center justify-center rounded-md border"><Bot className="size-4 animate-pulse text-primary" /></div><p className="text-sm text-muted-foreground">Reviewing client accounts…</p></div>}
          <div ref={endRef} />
        </div>
        <form className="border-t p-3" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
          <Textarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }} placeholder="Ask about clients, campaigns, creatives, team or reports…" rows={2} className="resize-none border-0 shadow-none focus-visible:ring-0" aria-label="Message the assistant" disabled={!thread} />
          <div className="flex items-center gap-1">
            <input ref={fileRef} type="file" hidden accept=".txt,.md,.csv,.json,.pdf,.docx" onChange={(e) => { void attach(e.target.files?.[0]); e.target.value = ""; }} />
            <Button type="button" variant="ghost" size="icon" aria-label="Attach a file to the agency knowledge base" onClick={() => fileRef.current?.click()}><Paperclip /></Button>
            <Tooltip><TooltipTrigger asChild><span><Button type="button" variant="ghost" size="icon" disabled aria-label="Voice input (coming soon)"><Mic /></Button></span></TooltipTrigger><TooltipContent>Voice input — coming soon</TooltipContent></Tooltip>
            <Button type="submit" size="sm" className="ml-auto" disabled={busy || !input.trim() || !thread}><Send />Send</Button>
          </div>
        </form>
      </section>
    </div>
  );
}
