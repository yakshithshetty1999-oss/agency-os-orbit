import { useEffect, useRef, useState } from "react";
import { useSessionState } from "@/hooks/useSessionState";
import { Link, useNavigate } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { Bot, Mic, Paperclip, Plus, Search, Send, Trash2, BookOpen, Database, Square, Volume2, Loader2, X, PanelLeft, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useBrandVoice } from "./useBrandVoice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ChatTextarea, ScrollToLatest, useChatScroll, useCollapsibleHistory } from "./chatLayout";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EmptyState } from "@/components/app/ui-bits";
import { BrandGuard } from "@/components/brand/ui";
import { type AssistantReply } from "@/lib/assistant/engine";
import { askAssistant } from "@/lib/assistant/assistant.functions";
import { addMessage, createThread, deleteThread, getThread, listMessages, listThreads, renameThread, updateMessageMeta, type MessageRow, type ThreadRow } from "@/lib/assistant/threads";
import { ActionCard, type ActionState } from "./actions";
import { useAssistant } from "./useAssistant";
import { readKnowledgeFile } from "./knowledge";
import { cn } from "@/lib/utils";

export const CHAT_PROMPTS = [
  "Pull my Meta Ads report for the last 7 days.",
  "Why is my ROAS decreasing?",
  "Which campaigns are wasting my budget?",
  "Are we on track to achieve our monthly target?",
  "What approvals are pending?",
  "Draft a message asking my agency about the CPA increase.",
  "Create a task for my marketing manager to review the new ad creatives by Friday.",
  "Create an advertising strategy for Hero Dose using our brand guidelines.",
];

export function useStartConversation() {
  const a = useAssistant();
  const navigate = useNavigate();
  return async (prompt?: string) => {
    if (!a.account.user) { void navigate({ to: "/brand/login" }); return; }
    try {
      const id = await createThread(a.b.activeId, prompt ? prompt.slice(0, 60) : "New conversation");
      void navigate({ to: "/brand/ai-assistant/chat/$threadId", params: { threadId: id }, search: prompt ? { q: prompt } : {} });
    } catch { toast.error("Could not start a conversation."); }
  };
}

function SignInRequired() {
  return (
    <EmptyState title="Sign in to chat with your assistant" hint="Conversations are saved privately to your account. The rest of Brand OS stays explorable without signing in." action={<Button asChild><Link to="/brand/login">Sign in</Link></Button>} />
  );
}

function ThreadList({ activeId, onNavigate }: { activeId?: string; onNavigate?: () => void }) {
  const a = useAssistant();
  const start = useStartConversation();
  const navigate = useNavigate();
  const [threads, setThreads] = useState<ThreadRow[]>([]);
  const [q, setQ] = useState("");
  useEffect(() => {
    if (!a.account.user) return;
    listThreads(a.b.activeId).then(setThreads).catch(() => toast.error("Could not load conversations."));
  }, [a.account.user, a.b.activeId, activeId]);
  const shown = threads.filter((t) => t.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <aside className="flex h-full min-h-0 flex-col gap-3">
      <Button onClick={() => { onNavigate?.(); void start(); }}><Plus />New conversation</Button>
      <div className="relative"><Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations" className="pl-8" aria-label="Search conversations" /></div>
      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {shown.length === 0 && <p className="px-2 py-3 text-xs text-muted-foreground">No conversations yet.</p>}
        {shown.map((t) => (
          <div key={t.id} className={cn("group flex items-center rounded-md text-sm hover:bg-secondary", t.id === activeId && "bg-secondary")}>
            <Link to="/brand/ai-assistant/chat/$threadId" params={{ threadId: t.id }} onClick={onNavigate} className="min-w-0 flex-1 truncate px-2 py-1.5">{t.title}</Link>
            <button aria-label={`Delete ${t.title}`} className="p-1.5 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100 focus:opacity-100" onClick={async () => { await deleteThread(t.id); setThreads((l) => l.filter((x) => x.id !== t.id)); if (t.id === activeId) void navigate({ to: "/brand/ai-assistant/chat" }); }}><Trash2 className="size-3.5" /></button>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">Saved to your account for {a.b.workspace.profile.name} only.</p>
    </aside>
  );
}

export function ChatIndexPage() {
  const a = useAssistant();
  const start = useStartConversation();
  const navigate = useNavigate();
  const history = useCollapsibleHistory("brand-ai-history-collapsed");
  const [mobileList, setMobileList] = useState(false);
  useEffect(() => {
    if (!a.account.user) return;
    listThreads(a.b.activeId).then((t) => { if (t[0]) void navigate({ to: "/brand/ai-assistant/chat/$threadId", params: { threadId: t[0].id }, replace: true }); }).catch(() => {});
  }, [a.account.user, a.b.activeId]);
  return (
    <BrandGuard permission="ai">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">AI Brand Assistant</h1>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="hidden lg:inline-flex" onClick={history.toggle}>{history.collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}{history.collapsed ? "Show history" : "Hide history"}</Button>
          <Button size="sm" variant="outline" className="lg:hidden" onClick={() => setMobileList(true)}><PanelLeft />History</Button>
        </div>
      </div>
      {a.account.loading ? null : !a.account.user ? <SignInRequired /> : (
        <>
          <Sheet open={mobileList} onOpenChange={setMobileList}><SheetContent side="left" className="brand-scope w-72 p-4"><SheetTitle className="sr-only">Conversations</SheetTitle><ThreadList onNavigate={() => setMobileList(false)} /></SheetContent></Sheet>
          <div className={cn("grid h-[calc(100dvh-13rem)] min-h-[28rem] gap-4", history.collapsed ? "lg:grid-cols-1" : "lg:grid-cols-[260px_minmax(0,1fr)]")}>
            {!history.collapsed && <div className="hidden min-h-0 rounded-lg border bg-card p-3 lg:block"><ThreadList /></div>}
            <div className="flex min-h-0 flex-col justify-center rounded-lg border bg-card p-5 sm:p-8">
              <Bot className="size-8 text-primary" />
              <p className="mt-3 text-lg font-medium">What would you like to know about {a.b.workspace.profile.name}?</p>
              <p className="mt-1 text-sm text-muted-foreground">Ask for analysis, reports, tasks, goals or agency communication.</p>
              <div className="mt-4 flex flex-wrap gap-1.5">{CHAT_PROMPTS.map((p) => <button key={p} onClick={() => void start(p)} className="rounded-full border bg-background px-2.5 py-1 text-left text-xs hover:border-primary hover:text-primary">{p}</button>)}</div>
            </div>
          </div>
        </>
      )}
    </BrandGuard>
  );
}

type Meta = { agent?: string; dataNote?: string; sources?: string[]; actions?: ActionState[]; error?: boolean };

export function ChatThreadPage({ threadId, q }: { threadId: string; q?: string | undefined }) {
  const a = useAssistant();
  const navigate = useNavigate();
  const [thread, setThread] = useState<ThreadRow | null | undefined>(undefined);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [input, setInput] = useSessionState("ask", "");
  const [busy, setBusy] = useState(false);
  const history = useCollapsibleHistory("brand-ai-history-collapsed");
  const [mobileList, setMobileList] = useState(false);
  const voice = useBrandVoice((t) => { setInput((v) => (v ? v + " " : "") + t); inputRef.current?.focus(); });
  const sentQ = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!a.account.user) return;
    sentQ.current = false;
    Promise.all([getThread(threadId), listMessages(threadId)]).then(([t, m]) => { setThread(t); setMessages(m); }).catch(() => setThread(null));
  }, [threadId, a.account.user]);
  const chatScroll = useChatScroll(messages.length, busy);
  useEffect(() => { if (!busy) inputRef.current?.focus(); }, [busy, threadId]);
  useEffect(() => {
    if (thread && q && !sentQ.current && messages.length === 0) {
      sentQ.current = true;
      void navigate({ to: "/brand/ai-assistant/chat/$threadId", params: { threadId }, search: {}, replace: true });
      void send(q);
    }
  }, [thread, q]);

  const send = async (text: string) => {
    const prompt = text.trim();
    if (!prompt || busy || !thread) return;
    if (a.remaining === 0) { toast.error("Monthly AI message limit reached for your plan."); return; }
    setBusy(true);
    chatScroll.scrollToLatest("auto");
    setInput("");
    try {
      const userMsg = await addMessage(threadId, "user", prompt, { mode: "Auto" });
      const history = [...messages, userMsg];
      setMessages(history);
      if (messages.length === 0) void renameThread(threadId, prompt.slice(0, 60));
      a.mutate((s) => { const month = new Date().toISOString().slice(0, 7); return { ...s, usage: { ...s.usage, month, messages: (s.usage.month === month ? s.usage.messages : 0) + 1 } }; });
      const res = await askAssistant({ data: { messages: history.slice(-20).map((m) => ({ role: m.role, text: m.content })), context: a.context(prompt), mode: "Auto" } });
      if (!res.ok) {
        const err = await addMessage(threadId, "assistant", res.error, { error: true });
        setMessages((l) => [...l, err]);
        a.log("Assistant answer", "Low", "Failed", res.error);
        return;
      }
      const r: AssistantReply = res.reply;
      const meta: Meta = { agent: r.agent, dataNote: r.dataNote, sources: r.sources, actions: r.actions.map((x) => ({ ...x, status: "Proposed" })) };
      const saved = await addMessage(threadId, "assistant", r.answer, meta);
      setMessages((l) => [...l, saved]);
      a.log(`${r.agent} answer`, "Low", "Succeeded", prompt.slice(0, 120));
    } catch (e) {
      toast.error("The message could not be saved or answered. Please try again.");
      setInput(prompt);
    } finally {
      setBusy(false);
    }
  };

  const setAction = async (m: MessageRow, i: number, next: ActionState) => {
    const meta = { ...(m.meta as Meta) };
    meta.actions = (meta.actions ?? []).map((x, j) => (j === i ? next : x));
    setMessages((l) => l.map((x) => (x.id === m.id ? { ...x, meta } : x)));
    try { await updateMessageMeta(m.id, meta); } catch { toast.error("Could not save the action result."); }
  };

  const attach = async (f: File | undefined) => {
    if (!f) return;
    if (!a.features.knowledge) { toast.error("The private knowledge base needs the Personal AI Assistant add-on."); return; }
    const doc = await readKnowledgeFile(f, "Other");
    a.mutate((s) => ({ ...s, docs: [doc, ...s.docs], usage: { ...s.usage, docs: s.usage.docs + 1 } }));
    toast.success(doc.status === "Ready" ? `${f.name} added to your knowledge base` : `${f.name} saved — text extraction for this file type is not connected yet`);
  };

  if (!a.account.loading && !a.account.user) return <BrandGuard permission="ai"><SignInRequired /></BrandGuard>;
  return (
    <BrandGuard permission="ai">
      <Sheet open={mobileList} onOpenChange={setMobileList}><SheetContent side="left" className="brand-scope w-72 p-4"><SheetTitle className="sr-only">Conversations</SheetTitle><ThreadList activeId={threadId} onNavigate={() => setMobileList(false)} /></SheetContent></Sheet>
      <div className={cn("grid h-[calc(100dvh-10rem)] min-h-[32rem] gap-4", history.collapsed ? "lg:grid-cols-1" : "lg:grid-cols-[260px_minmax(0,1fr)]")}>
        {!history.collapsed && <div className="hidden min-h-0 rounded-lg border bg-card p-3 lg:block"><ThreadList activeId={threadId} /></div>}
        <section className="flex h-full min-h-0 min-w-0 flex-col rounded-lg border bg-card">
          <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3 sm:px-6">
            <Button size="sm" variant="ghost" className="hidden lg:inline-flex" onClick={history.toggle} aria-label={history.collapsed ? "Show conversation history" : "Hide conversation history"}>
              {history.collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}{history.collapsed ? "Show history" : "Hide history"}
            </Button>
            <Button size="sm" variant="ghost" className="lg:hidden" onClick={() => setMobileList(true)}><PanelLeft />History</Button>
            <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">{thread?.title ?? "Conversation"}</h1>
          </header>
          <div className="flex items-center gap-2 border-b bg-secondary/40 px-4 py-1.5 text-[11px] text-muted-foreground">
            <Database className="size-3" />Context: {a.b.workspace.profile.name} · {a.b.role} · sample data · last live sync: never
            {a.remaining !== null && <span className="ml-auto">{a.remaining} AI messages left this month</span>}
          </div>
          <div className="relative min-h-0 flex-1">
            <div ref={chatScroll.scrollRef} onScroll={chatScroll.onScroll} className="h-full space-y-5 overflow-y-auto px-4 py-5 sm:px-6 lg:px-8">
            {thread === null && <EmptyState title="Conversation not found" hint="It may have been deleted or belongs to another account." />}
            {thread && messages.length === 0 && !busy && (
              <div className="mx-auto max-w-xl text-center">
                <Bot className="mx-auto size-8 text-primary" />
                <p className="mt-2 text-sm font-medium">What would you like to know about {a.b.workspace.profile.name}?</p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">{CHAT_PROMPTS.slice(0, 6).map((p) => <button key={p} onClick={() => void send(p)} className="rounded-full border bg-background px-2.5 py-1 text-xs hover:border-primary hover:text-primary">{p}</button>)}</div>
              </div>
            )}
            {messages.map((m) => {
              const meta = m.meta as Meta;
              return m.role === "user" ? (
                <div key={m.id} className="flex justify-end"><div className="max-w-[85%] whitespace-pre-wrap rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">{m.content}</div></div>
              ) : (
                <div key={m.id} className="flex gap-3">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-background"><Bot className="size-4 text-primary" /></div>
                  <div className="min-w-0 flex-1 space-y-2">
                    {meta.agent && <p className="text-[11px] font-medium text-muted-foreground">{meta.agent} agent</p>}
                    <div className={cn("assistant-md text-sm", meta.error && "text-destructive")}><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown></div>
                    {!!meta.sources?.length && <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><BookOpen className="size-3" />Sources: {meta.sources.join(", ")}</p>}
                    {meta.dataNote && <p className="text-[11px] text-muted-foreground">{meta.dataNote}</p>}
                    {!meta.error && <Button type="button" variant="ghost" size="sm" className="h-6 px-1.5 text-[11px] text-muted-foreground" aria-label="Read aloud" onClick={() => void voice.speak(m.id, m.content)}>{voice.loadingId === m.id ? <Loader2 className="size-3 animate-spin" /> : voice.playing === m.id ? <Square className="size-3" /> : <Volume2 className="size-3" />}{voice.playing === m.id ? "Stop" : "Listen"}</Button>}
                    {meta.actions?.map((x, i) => <ActionCard key={i} action={x} onChange={(n) => void setAction(m, i, n)} />)}
                  </div>
                </div>
              );
            })}
            {busy && <div className="flex gap-3"><div className="flex size-7 items-center justify-center rounded-md border"><Bot className="size-4 animate-pulse text-primary" /></div><p className="text-sm text-muted-foreground">Reviewing your workspace data…</p></div>}
            <div ref={chatScroll.endRef} />
            </div>
            <ScrollToLatest show={chatScroll.showLatest} onClick={() => chatScroll.scrollToLatest()} />
          </div>
          <form className="shrink-0 border-t bg-card p-3 sm:px-6 lg:px-8" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
            <ChatTextarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }} placeholder="Ask about performance, reports, agencies, tasks or goals…" aria-label="Message the assistant" disabled={!thread} />
            <div className="flex items-center gap-1">
              <input ref={fileRef} type="file" hidden accept=".txt,.md,.csv,.json,.pdf,.docx" onChange={(e) => { void attach(e.target.files?.[0]); e.target.value = ""; }} />
              <Button type="button" variant="ghost" size="icon" aria-label="Attach a file to your knowledge base" onClick={() => fileRef.current?.click()}><Paperclip /></Button>
              {voice.stage === "recording" ? <><Button type="button" variant="destructive" size="sm" aria-label="Stop recording" onClick={() => void voice.stop()}><Square />Stop {Math.floor(voice.secs / 60)}:{String(voice.secs % 60).padStart(2, "0")}</Button><Button type="button" variant="ghost" size="icon" aria-label="Cancel recording" onClick={voice.cancel}><X /></Button></>
                : voice.stage === "processing" ? <span className="flex items-center gap-1 px-2 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" />Transcribing…</span>
                : <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label="Voice input" disabled={busy || !thread} onClick={() => void voice.start()}><Mic /></Button></TooltipTrigger><TooltipContent>Speak your message — you can edit it before sending</TooltipContent></Tooltip>}
              <Button type="submit" size="sm" className="ml-auto" disabled={busy || !input.trim() || !thread}><Send />Send</Button>
            </div>
          </form>
        </section>
      </div>
    </BrandGuard>
  );
}
