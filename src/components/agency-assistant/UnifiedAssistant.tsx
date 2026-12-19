import { useEffect, useRef, useState } from "react";
import { useSessionState } from "@/hooks/useSessionState";
import { Link, useNavigate } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { Bot, Mic, Paperclip, Plus, Search, Send, Trash2, Copy, Square, X, FileText, Pencil, Check, Volume2, Eraser, PanelLeft, PanelLeftClose, PanelLeftOpen, Loader2, RotateCcw, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { EmptyState } from "@/components/app/ui-bits";
import { detectAgencyScope, type AgencyReply } from "@/lib/agency-assistant/engine";
import { askAgencyAssistant, speakText, transcribeVoice } from "@/lib/agency-assistant/agency-assistant.functions";
import { addMessage, clearMessages, deleteMessage, createThread, deleteThread, getThread, listMessages, listThreads, renameThread, updateMessageMeta, type MessageRow, type ThreadRow } from "@/lib/assistant/threads";
import { AgencyActionCard, type AgencyActionState } from "./AgencyActionCard";
import { useAgencyAI, AGENCY_WORKSPACE } from "./useAgencyAI";
import { ACCEPT, blobToB64, openUpload, prepareFile, recordWav, uploadOriginal, type PreparedFile } from "./attachments";
import { cn } from "@/lib/utils";
import { useVoiceSettings } from "./voiceSettings";
import { openKnowledgeDoc } from "@/components/knowledge/kb";
import { ChatTextarea, ScrollToLatest, useChatScroll, useCollapsibleHistory } from "@/components/assistant/chatLayout";
const MAX_REC = 120;

export const UNIFIED_PROMPTS = ["Analyse all my active clients.", "Generate weekly client reports.", "Identify wasted advertising spend.", "Why is my client's ROAS decreasing?", "Analyse creative performance.", "Review my agency's campaign performance.", "Create tasks for my creative team.", "Prepare a client performance update.", "Show overdue team tasks.", "Apply our creative strategy framework."];
const WELCOME = "Hello! I'm your AI assistant. I can help you manage client accounts, analyse marketing performance, review creatives, generate reports, manage team tasks and improve your agency operations. What would you like to work on today?";
type Citation = { n: number; documentId: string; fileName: string; page: number | null; section: string | null; excerpt: string };
type Meta = { citations?: Citation[]; usage?: { input: number; output: number }; kbError?: string | null; dataNote?: string; sources?: string[]; actions?: AgencyActionState[]; error?: boolean; clients?: string[]; files?: { name: string; path: string; kind: string }[] };
const time = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function ThreadPanel({ active, onPick, refreshKey }: { active?: string | undefined; onPick: (id?: string) => void; refreshKey: number }) {
  const a = useAgencyAI();
  const [threads, setThreads] = useState<ThreadRow[]>([]), [q, setQ] = useState(""), [edit, setEdit] = useState<string | null>(null), [title, setTitle] = useState("");
  useEffect(() => { if (a.session.user) listThreads(AGENCY_WORKSPACE).then(setThreads).catch(() => toast.error("Could not load conversations.")); }, [a.session.user, refreshKey]);
  const save = async (id: string) => { const t = title.trim(); if (!t) return setEdit(null); try { await renameThread(id, t); setThreads((l) => l.map((x) => (x.id === id ? { ...x, title: t } : x))); } catch { toast.error("Rename failed."); } setEdit(null); };
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <Button onClick={() => onPick(undefined)}><Plus />New conversation</Button>
      <div className="relative"><Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations" className="pl-8" aria-label="Search conversations" /></div>
      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {threads.filter((t) => t.title.toLowerCase().includes(q.toLowerCase())).map((t) => (
          <div key={t.id} className={cn("group flex items-center rounded-md text-sm hover:bg-secondary", t.id === active && "bg-secondary")}>
            {edit === t.id ? (
              <form className="flex flex-1 items-center gap-1 p-1" onSubmit={(e) => { e.preventDefault(); void save(t.id); }}><Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} className="h-7" aria-label="Conversation name" /><Button size="icon" variant="ghost" type="submit" aria-label="Save name"><Check /></Button></form>
            ) : (
              <>
                <button onClick={() => onPick(t.id)} className="min-w-0 flex-1 px-2 py-1.5 text-left"><span className="block truncate">{t.title}</span><span className="block text-[10px] text-muted-foreground">{time(t.updated_at)}</span></button>
                <button aria-label={`Rename ${t.title}`} className="p-1.5 text-muted-foreground opacity-0 hover:text-foreground group-hover:opacity-100 focus:opacity-100" onClick={() => { setEdit(t.id); setTitle(t.title); }}><Pencil className="size-3.5" /></button>
                <button aria-label={`Delete ${t.title}`} className="p-1.5 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100 focus:opacity-100" onClick={async () => { try { await deleteThread(t.id); setThreads((l) => l.filter((x) => x.id !== t.id)); if (t.id === active) onPick(undefined); } catch { toast.error("Delete failed."); } }}><Trash2 className="size-3.5" /></button>
              </>
            )}
          </div>
        ))}
        {threads.length === 0 && <p className="px-2 py-3 text-xs text-muted-foreground">No conversations yet.</p>}
      </div>
      <p className="text-[11px] text-muted-foreground">Saved to your account — available on any device.</p>
    </div>
  );
}

export function UnifiedAssistant({ threadId, q, clients }: { threadId?: string | undefined; q?: string | undefined; clients?: string | undefined }) {
  const a = useAgencyAI();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [thread, setThread] = useState<ThreadRow | null>(null);
  const [input, setInput] = useSessionState("ask", ""), [busy, setBusy] = useState(false), [files, setFiles] = useState<{ prepared: PreparedFile; raw: File }[]>([]);
  const vs = useVoiceSettings();
  const [stage, setStage] = useState<"idle" | "requesting" | "recording" | "processing" | "preview" | "error">("idle"), [transcript, setTranscript] = useState(""), [voiceErr, setVoiceErr] = useState(""), [levels, setLevels] = useState<number[]>([]);
  const [player, setPlayer] = useState<null | { id: string; state: "loading" | "playing" | "paused" | "ended" }>(null);
  const speakRef = useRef<((m: MessageRow) => Promise<void>) | null>(null);
  const [rec, setRec] = useState<null | { stop: () => Promise<Blob>; cancel: () => void; level: () => number }>(null), [secs, setSecs] = useState(0), [transcribing, setTranscribing] = useState(false);
  const [mobileList, setMobileList] = useState(false), [refreshKey, setRefreshKey] = useState(0);
  const history = useCollapsibleHistory("agency-ai-history-collapsed");
  const messagesRef = useRef<MessageRow[]>([]), abortRef = useRef<AbortController | null>(null), audioRef = useRef<HTMLAudioElement | null>(null), sentQ = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null), fileRef = useRef<HTMLInputElement>(null);
  const pageClients = clients ? clients.split(",").filter(Boolean) : [];

  useEffect(() => {
    if (!a.session.user) return;
    if (!threadId) { setThread(null); setMessages([]); return; }
    Promise.all([getThread(threadId), listMessages(threadId)]).then(([t, m]) => { setThread(t); setMessages(m); }).catch(() => toast.error("Could not load the conversation."));
  }, [threadId, a.session.user]);
  const chatScroll = useChatScroll(messages.length, busy);
  useEffect(() => { if (!busy && !rec) inputRef.current?.focus(); }, [busy, rec, threadId]);
  useEffect(() => { if (!rec) return; setSecs(0); const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [rec]);
  useEffect(() => { if (q && a.session.user && !sentQ.current) { sentQ.current = true; void send(q); } }, [q, a.session.user]);

  const pick = (id?: string) => { setMobileList(false); void navigate({ to: "/ai", search: id ? { t: id } : {} }); };
  const addFiles = async (list: FileList | null) => {
    if (!list) return;
    for (const f of Array.from(list)) {
      if (files.length >= 5) { toast.error("Up to 5 attachments per message."); break; }
      try { const p = await prepareFile(f); setFiles((l) => [...l, { prepared: p, raw: f }]); } catch (e) { toast.error((e as Error).message); }
    }
  };

  const send = async (text: string, opts?: { regen?: boolean; voice?: boolean }) => {
    const prompt = text.trim();
    if ((!prompt && !files.length) || busy) return;
    if (!a.session.user) { toast.error("Sign in to chat."); return; }
    if (a.remaining === 0) { toast.error("Monthly AI message limit reached for your plan."); return; }
    // Scope comes from the message itself: a named client, the whole agency, or every authorised client.
    const det = detectAgencyScope(prompt, a.demo.clients, a.allowed);
    const scope = det.clientIds.length ? det.clientIds : det.agencyWide ? [] : pageClients;
    const agencyWide = det.agencyWide && !det.clientIds.length && !pageClients.length;
    if (!a.features.multiClient && scope.length !== 1) { toast.error("Your plan analyses one client at a time — name one client in your message."); return; }
    setBusy(true); chatScroll.scrollToLatest("auto"); if (!opts?.regen) setInput("");
    const pending = opts?.regen ? [] : files; if (!opts?.regen) setFiles([]);
    const ctrl = new AbortController(); abortRef.current = ctrl;
    let created: string | undefined;
    try {
      let id = threadId;
      if (!id) { id = await createThread(AGENCY_WORKSPACE, (prompt || pending[0]?.prepared.name || "New conversation").slice(0, 60)); }
      const stored = await Promise.all(pending.map(async (f) => ({ name: f.prepared.name, kind: f.prepared.kind, path: await uploadOriginal(a.session.user!.id, id!, f.raw) })));
      const body = prompt || "Please analyse the attached file(s).";
      const history = opts?.regen ? messagesRef.current : [...messages, await addMessage(id, "user", body, { clients: scope, files: stored, agencyWide, ...(opts?.voice ? { via: "voice" } : {}) })];
      setMessages(history);
      if (!threadId) { setRefreshKey((k) => k + 1); created = id; }
      a.ai.set((s) => { const m = new Date().toISOString().slice(0, 7); return { usage: { ...s.usage, month: m, messages: (s.usage.month === m ? s.usage.messages : 0) + 1, docs: s.usage.docs + pending.length } }; });
      const res = await askAgencyAssistant({ data: { messages: history.slice(-20).map((m) => ({ role: m.role, text: m.content })), context: a.context(body, scope, "Last 30 days (sample)", "") + (agencyWide ? "\nScope: AGENCY-WIDE — include agency operations (tasks, team, revenue, approvals) across all authorised clients." : ""), mode: "Auto", attachments: pending.map((f) => ({ name: f.prepared.name, mime: f.prepared.mime, kind: f.prepared.kind, data: f.prepared.data })) }, signal: ctrl.signal });
      if (ctrl.signal.aborted) return;
      if (!res.ok) { const err = await addMessage(id, "assistant", res.error, { error: true }); setMessages((l) => [...l, err]); a.log("Assistant answer", "Low", "Failed", res.error); return; }
      const r: AgencyReply = res.reply;
      const saved = await addMessage(id, "assistant", r.answer, { dataNote: r.dataNote, citations: res.citations, usage: res.usage, kbError: res.kbError, actions: r.actions.map((x) => ({ ...x, status: "Proposed" })) });
      setMessages((l) => [...l, saved]);
      if (vs.autoSpeak && vs.enabled) void speakRef.current?.(saved);
      a.log("Assistant answer", "Low", "Succeeded", body.slice(0, 120), scope.join(","));
    } catch (e) {
      if (ctrl.signal.aborted) { toast("Stopped."); return; }
      toast.error("The message could not be saved or answered. Please try again."); if (!opts?.regen) setInput(prompt);
    } finally { setBusy(false); abortRef.current = null; if (created) void navigate({ to: "/ai", search: { t: created }, replace: true }); }
  };
  const regenerate = async (m: MessageRow) => {
    try { await deleteMessage(m.id); } catch { toast.error("Could not regenerate."); return; }
    const rest = messages.filter((x) => x.id !== m.id); setMessages(rest);
    const lastUser = [...rest].reverse().find((x) => x.role === "user");
    if (lastUser) { messagesRef.current = rest; await send(lastUser.content, { regen: true }); }
  };
  const stop = () => { abortRef.current?.abort(); setBusy(false); };
  const clear = async () => { if (!threadId) return; try { await clearMessages(threadId); setMessages([]); toast.success("Chat cleared"); } catch { toast.error("Could not clear the chat."); } };
  const setAction = async (m: MessageRow, i: number, next: AgencyActionState) => {
    const meta = { ...(m.meta as Meta) }; meta.actions = (meta.actions ?? []).map((x, j) => (j === i ? next : x));
    setMessages((l) => l.map((x) => (x.id === m.id ? { ...x, meta } : x)));
    try { await updateMessageMeta(m.id, meta); } catch { toast.error("Could not save the action result."); }
  };
  const startRec = async () => {
    if (!a.session.user) { toast.error("Sign in to use voice."); return; }
    if (!vs.enabled) { toast("Voice assistant is turned off in Assistant Settings."); return; }
    if (!navigator.mediaDevices?.getUserMedia) { setVoiceErr("Voice input isn't supported in this browser."); setStage("error"); return; }
    setStage("requesting"); setVoiceErr("");
    try { setRec(await recordWav()); setStage("recording"); } catch { setVoiceErr("Microphone permission was denied. Allow microphone access in your browser's site settings and try again."); setStage("error"); }
  };
  const cancelRec = () => { rec?.cancel(); setRec(null); setStage("idle"); };
  const stopRec = async () => {
    if (!rec) return; const r = rec; setRec(null); setStage("processing"); setTranscribing(true);
    try {
      const blob = await r.stop();
      const res = await transcribeVoice({ data: { wavBase64: await blobToB64(blob), language: vs.language } });
      if (!res.ok) throw new Error(res.error);
      setTranscript(res.value); setStage("preview");
    } catch (e) { setVoiceErr((e as Error).message); setStage("error"); } finally { setTranscribing(false); }
  };
  useEffect(() => { if (stage === "recording" && secs >= MAX_REC) void stopRec(); }, [secs, stage]);
  useEffect(() => { if (!rec) return; let raf = 0; const tick = () => { setLevels((l) => [...l.slice(-31), rec.level()]); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf); }, [rec]);
  const audioCache = useRef(new Map<string, string>());
  const speak = async (m: MessageRow) => {
    audioRef.current?.pause();
    setPlayer({ id: m.id, state: "loading" });
    try {
      let src = audioCache.current.get(m.id);
      if (!src) {
        const plain = m.content.replace(/[#*_`|>-]+/g, " ").replace(/\s+/g, " ").slice(0, 3800);
        const res = await speakText({ data: { text: plain, voice: vs.voice } });
        if (!res.ok) throw new Error(res.error);
        src = `data:audio/wav;base64,${res.value}`; audioCache.current.set(m.id, src);
      }
      const audio = new Audio(src); audio.playbackRate = vs.speed; audioRef.current = audio;
      audio.onended = () => setPlayer((p) => (p?.id === m.id ? { id: m.id, state: "ended" } : p));
      await audio.play(); setPlayer({ id: m.id, state: "playing" });
    } catch (e) { toast.error(`Spoken response failed: ${(e as Error).message}`); setPlayer(null); }
  };
  speakRef.current = speak;
  const pause = () => { audioRef.current?.pause(); setPlayer((p) => p && { ...p, state: "paused" }); };
  const resume = () => { void audioRef.current?.play(); setPlayer((p) => p && { ...p, state: "playing" }); };
  const stopAudio = () => { if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; } setPlayer(null); };

  if (!a.session.loading && !a.session.user)
    return <><Header /><EmptyState title="Sign in to chat with your assistant" hint="Conversations are saved to your account so they follow you across devices." action={<Button asChild><Link to="/brand/login">Sign in</Link></Button>} /></>;
  return (
    <div className="flex h-[calc(100dvh-7.5rem)] min-h-[34rem] flex-col">
      <Header actions={<>
        <Button size="sm" variant="outline" className="hidden lg:inline-flex" onClick={history.toggle} aria-label={history.collapsed ? "Show conversation history" : "Hide conversation history"}>
          {history.collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}{history.collapsed ? "Show history" : "Hide history"}
        </Button>
        <Button size="sm" variant="outline" className="lg:hidden" onClick={() => setMobileList(true)}><PanelLeft />History</Button>
        <Button size="sm" variant="ghost" onClick={() => void clear()} disabled={!threadId || !messages.length}><Eraser />Clear chat</Button>
      </>} />
      <Sheet open={mobileList} onOpenChange={setMobileList}><SheetContent side="left" className="w-72 p-4"><SheetTitle className="sr-only">Conversations</SheetTitle><ThreadPanel active={threadId} onPick={pick} refreshKey={refreshKey} /></SheetContent></Sheet>
      <div className={cn("grid min-h-0 flex-1 gap-4", history.collapsed ? "lg:grid-cols-1" : "lg:grid-cols-[250px_minmax(0,1fr)]")}>
        {!history.collapsed && <aside className="hidden min-h-0 rounded-lg border bg-card p-3 lg:block"><ThreadPanel active={threadId} onPick={pick} refreshKey={refreshKey} /></aside>}
        <section className="flex h-full min-h-0 min-w-0 flex-col rounded-lg border bg-card">
          <div className="relative min-h-0 flex-1">
            <div ref={chatScroll.scrollRef} onScroll={chatScroll.onScroll} className="h-full space-y-5 overflow-y-auto px-4 py-5 sm:px-6 lg:px-8">
            {messages.length === 0 && !busy && <div className="flex gap-3"><div className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-background"><Bot className="size-4 text-primary" /></div>
              <div className="min-w-0 flex-1"><p className="text-sm">{WELCOME}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{UNIFIED_PROMPTS.map((p) => <button key={p} onClick={() => void send(p)} disabled={busy} className="rounded-full border bg-background px-2.5 py-1 text-xs hover:border-primary hover:text-primary disabled:opacity-50">{p}</button>)}</div>
              </div></div>}
            {thread?.title && messages.length > 0 && <p className="text-center text-[11px] text-muted-foreground">{thread.title}</p>}
            {messages.map((m) => { const meta = m.meta as Meta; return m.role === "user" ? (
              <div key={m.id} className="flex flex-col items-end gap-1">
                <div className="max-w-[85%] whitespace-pre-wrap rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">{m.content}</div>
                {!!meta.files?.length && <div className="flex flex-wrap justify-end gap-1">{meta.files.map((f) => <button key={f.path} onClick={() => void openUpload(f.path).catch(() => toast.error("Could not open file."))} className="flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] hover:bg-secondary"><FileText className="size-3" />{f.name}</button>)}</div>}
                <span className="text-[10px] text-muted-foreground">{(meta as { via?: string }).via === "voice" && "🎙 Voice · "}{time(m.created_at)}{meta.clients?.length ? ` · ${meta.clients.map((id) => a.demo.clients.find((c) => c.id === id)?.name ?? id).join(", ")}` : (meta as { agencyWide?: boolean }).agencyWide ? " · Agency-wide" : " · All authorised clients"}</span>
              </div>
            ) : (
              <div key={m.id} className="flex gap-3"><div className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-background"><Bot className="size-4 text-primary" /></div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className={cn("assistant-md text-sm", meta.error && "text-destructive")}><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown></div>
                  {!!meta.citations?.length && <div className="rounded-md border bg-secondary/30 p-2"><p className="mb-1 text-[11px] font-medium">Sources from your knowledge library</p>{meta.citations.map((c) => (
                    <details key={c.n} className="text-[11px]"><summary className="cursor-pointer"><b>[K{c.n}]</b> {c.fileName}{c.page ? ` · page ${c.page}` : ""}{c.section ? ` · ${c.section}` : ""} <button className="ml-1 text-primary underline" onClick={(e) => { e.preventDefault(); void openKnowledgeDoc(c.documentId); }}>open</button></summary><p className="mt-1 whitespace-pre-wrap border-l-2 pl-2 text-muted-foreground">{c.excerpt}…</p></details>))}</div>}
                  {meta.kbError && <p className="text-[11px] text-destructive">Knowledge search unavailable: {meta.kbError}</p>}
                  {meta.dataNote && <p className="text-[11px] text-muted-foreground">{meta.dataNote}</p>}
                  {meta.actions?.map((x, i) => <AgencyActionCard key={i} action={x} onChange={(n) => void setAction(m, i, n)} />)}
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground"><span>{time(m.created_at)}{meta.usage ? ` · ${meta.usage.input + meta.usage.output} tokens` : ""}</span>
                    <Button size="icon" variant="ghost" className="size-6" aria-label="Copy response" onClick={() => { void navigator.clipboard?.writeText(m.content); toast.success("Copied"); }}><Copy className="size-3" /></Button>
                    {m.id === messages[messages.length - 1]?.id && <Button size="icon" variant="ghost" className="size-6" aria-label="Regenerate response" disabled={busy} onClick={() => void regenerate(m)}><RotateCcw className="size-3" /></Button>}
                    {!meta.error && (player?.id === m.id ? <span className="flex items-center gap-0.5 rounded border px-1">
                      {player.state === "loading" ? <><Loader2 className="size-3 animate-spin" /><span className="px-1">Preparing audio…</span></> : <>
                        {player.state === "playing" ? <Button size="icon" variant="ghost" className="size-6" aria-label="Pause" onClick={pause}><Pause className="size-3" /></Button> : player.state === "paused" ? <Button size="icon" variant="ghost" className="size-6" aria-label="Resume" onClick={resume}><Play className="size-3" /></Button> : null}
                        <Button size="icon" variant="ghost" className="size-6" aria-label="Replay" onClick={() => void speak(m)}><RotateCcw className="size-3" /></Button>
                        <Button size="icon" variant="ghost" className="size-6" aria-label="Stop audio" onClick={stopAudio}><Square className="size-3" /></Button>
                        <span className="px-1">{player.state === "playing" ? "Speaking…" : player.state === "paused" ? "Paused" : "Finished"}</span></>}
                    </span> : <Button size="icon" variant="ghost" className="size-6" aria-label="Play audio" onClick={() => void speak(m)}><Volume2 className="size-3" /></Button>)}
                  </div>
                </div>
              </div>); })}
            {busy && <div className="flex gap-3"><div className="flex size-7 items-center justify-center rounded-md border"><Loader2 className="size-4 animate-spin text-primary" /></div><p className="text-sm text-muted-foreground">Working on it — reviewing authorised client data{files.length ? " and your files" : ""}…</p></div>}
            <div ref={chatScroll.endRef} />
            </div>
            <ScrollToLatest show={chatScroll.showLatest} onClick={() => chatScroll.scrollToLatest()} />
          </div>
          <div className="shrink-0 border-t bg-card p-3 sm:px-6 lg:px-8">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground">Scope is read from your message — name a client for a focused answer, or say “all clients” / “agency” for the whole picture.</span>
              <span className="ml-auto text-[10px] text-muted-foreground">Sample data · no ad accounts connected{a.remaining !== null ? ` · ${a.remaining} messages left` : ""}</span>
            </div>
            {files.length > 0 && <div className="mb-2 flex flex-wrap gap-2">{files.map(({ prepared: f }) => (
              <div key={f.id} className="flex items-center gap-2 rounded-md border bg-background p-1.5 pr-1 text-xs">
                {f.preview ? <img src={f.preview} alt="" className="size-8 rounded object-cover" /> : <FileText className="size-4 text-muted-foreground" />}
                <span className="max-w-36 truncate">{f.name}</span><span className="text-muted-foreground">{(f.size / 1024).toFixed(0)} KB</span>
                <button aria-label={`Remove ${f.name}`} onClick={() => setFiles((l) => l.filter((x) => x.prepared.id !== f.id))} className="rounded p-0.5 hover:bg-secondary"><X className="size-3.5" /></button>
              </div>))}</div>}
            {stage === "requesting" ? <div className="flex items-center gap-2 rounded-md border px-3 py-3 text-sm"><Loader2 className="size-4 animate-spin" />Requesting microphone permission…</div>
            : stage === "recording" ? (
              <div className="flex items-center gap-3 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2.5 text-sm"><Mic className="size-4 text-destructive" /><span className="tabular-nums">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>
                <div className="flex h-8 flex-1 items-center gap-0.5" aria-hidden>{levels.map((l, i) => <span key={i} className="w-1 rounded-full bg-destructive/70" style={{ height: `${Math.max(8, l * 100)}%` }} />)}</div>
                <span className="hidden text-xs text-muted-foreground sm:inline">max {MAX_REC / 60} min</span>
                <Button size="sm" variant="ghost" onClick={cancelRec}>Cancel</Button><Button size="sm" variant="destructive" onClick={() => void stopRec()}><Square />Stop</Button></div>
            ) : stage === "processing" ? <div className="flex items-center gap-2 rounded-md border px-3 py-3 text-sm"><Loader2 className="size-4 animate-spin" />Processing speech…</div>
            : stage === "preview" ? (
              <div className="rounded-md border border-primary/40 bg-primary/5 p-2.5">
                <p className="mb-1 text-[11px] font-medium text-primary">Transcription preview — edit before sending</p>
                <Textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={3} aria-label="Transcription" className="bg-background" autoFocus />
                <div className="mt-2 flex justify-end gap-2"><Button size="sm" variant="ghost" onClick={() => { setTranscript(""); setStage("idle"); }}>Cancel</Button><Button size="sm" variant="outline" onClick={() => void startRec()}><Mic />Re-record</Button><Button size="sm" disabled={!transcript.trim()} onClick={() => { const t = transcript; setTranscript(""); setStage("idle"); void send(t, { voice: true }); }}><Send />Send to assistant</Button></div>
              </div>
            ) : stage === "error" ? (
              <div className="flex items-center gap-2 rounded-md border border-destructive/40 px-3 py-2.5 text-sm text-destructive">{voiceErr || "Voice failed."}<Button size="sm" variant="ghost" className="ml-auto" onClick={() => setStage("idle")}>Dismiss</Button><Button size="sm" variant="outline" onClick={() => void startRec()}>Try again</Button></div>
            ) : (
              <ChatTextarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }} placeholder="Ask your AI assistant anything..." aria-label="Ask anything" />
            )}
            <div className="flex items-center gap-1">
              <input ref={fileRef} type="file" multiple hidden accept={ACCEPT} onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
              <Button type="button" variant="ghost" size="icon" aria-label="Attach documents or images" onClick={() => fileRef.current?.click()} disabled={busy}><Paperclip /></Button>
              <Button type="button" variant={vs.enabled ? "secondary" : "ghost"} size="sm" aria-label="Voice input" title={vs.enabled ? "Speak to the assistant" : "Voice is turned off in Assistant Settings"} onClick={() => void startRec()} disabled={busy || stage !== "idle" && stage !== "error"}><Mic />{vs.enabled ? "Speak" : "Voice off"}</Button>
              {player && <span className="hidden text-[11px] text-muted-foreground sm:inline">{player.state === "playing" ? "🔊 Speaking response" : ""}</span>}
              {busy ? <Button size="sm" variant="outline" className="ml-auto" onClick={stop}><Square />Stop</Button>
                : <Button size="sm" className="ml-auto" onClick={() => void send(input)} disabled={(!input.trim() && !files.length) || stage !== "idle"}><Send />Send</Button>}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function Header({ actions }: { actions?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-semibold">AI Marketing Assistant</h1><p className="mt-1 text-sm text-muted-foreground">Your personal AI assistant for marketing intelligence, client management and agency operations.</p></div>
      <div className="flex gap-2">{actions}</div>
    </div>
  );
}
