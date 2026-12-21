import { useEffect, useMemo, useState } from "react";
import { useSessionState } from "@/hooks/useSessionState";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Panel, StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { INSIGHT_STATUSES, MARKETING_CHANNELS, PRIORITIES, canEditContent, nextWorkflowStatuses } from "@/lib/marketing/model";
import { useMarketing, type TInsight } from "./useMarketing";
import { MarketingGate, MarketingHeader, NewTag } from "./ui";

const sel = "mt-1 h-8 w-full rounded-md border bg-background px-2 text-xs";

type Draft = { client_id: string; channel: string; campaign: string; observation: string; kpi_affected: string; evidence: string; recommendation: string; expected_outcome: string; priority: string; reviewer_id: string };
const blank: Draft = { client_id: "", channel: "Meta Ads", campaign: "", observation: "", kpi_affected: "", evidence: "", recommendation: "", expected_outcome: "", priority: "Medium", reviewer_id: "" };

/** Insights & Recommendations: record an observation, get it reviewed, act on it. */
export function MarketingInsightsPage() {
  const m = useMarketing();
  const d = m.data;
  const search = useSearch({ from: "/my-marketing/insights" });
  const navigate = useNavigate({ from: "/my-marketing/insights" });
  const [creating, setCreating] = useSessionState("insight-new", false);
  const [f, setF] = useSessionState<Draft>("insight-form", blank);
  const [openId, setOpenId] = useSessionState<string | null>("insight-open", null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (search.new === "1") { setCreating(true); void navigate({ to: ".", search: (previous) => ({ ...previous, new: "" }) }); } }, [search.new, navigate]);
  useEffect(() => { if (search.insight) setOpenId(search.insight); }, [search.insight]);

  const rows = useMemo(() => m.insights.filter((i) =>
    (!search.client || i.client_id === search.client) &&
    (!search.status || i.status === search.status) &&
    (!search.channel || i.channel === search.channel) &&
    m.clientIds.includes(i.client_id),
  ), [m.insights, m.clientIds, search]);

  const open = rows.find((i) => i.id === openId) ?? null;
  const reviewerChoices = d ? d.members.filter((x) => x.user_id !== d.me.user_id) : [];

  const create = async () => {
    if (!d) return;
    if (!f.client_id || !f.observation.trim() || !f.recommendation.trim()) return void toast.error("Client, observation and recommendation are required");
    setBusy(true);
    const { error } = await supabase.from("marketing_insights").insert({
      agency_id: d.agency.id, client_id: f.client_id, channel: f.channel, campaign: f.campaign.trim(),
      observation: f.observation.trim(), kpi_affected: f.kpi_affected.trim(), evidence: f.evidence.trim(),
      recommendation: f.recommendation.trim(), expected_outcome: f.expected_outcome.trim(), priority: f.priority,
      status: "Draft", created_by: d.me.user_id, reviewer_id: f.reviewer_id || null,
    });
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success("Insight saved as a draft");
    setF(blank); setCreating(false); void m.reload();
  };

  const move = async (i: TInsight, status: string, feedback = "") => {
    setBusy(true);
    const patch: { status: string; feedback: string; reviewer_id?: string | null } = { status, feedback };
    if (status === "Submitted" && !i.reviewer_id) patch.reviewer_id = f.reviewer_id || reviewerChoices[0]?.user_id || null;
    const { error } = await supabase.from("marketing_insights").update(patch).eq("id", i.id);
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success(`Insight ${status.toLowerCase()}`);
    void m.reload();
  };

  const edit = async (i: TInsight, patch: Partial<Draft>) => {
    setBusy(true);
    const { error } = await supabase.from("marketing_insights").update(patch).eq("id", i.id);
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success("Insight updated"); void m.reload();
  };

  const remove = async (i: TInsight) => {
    setBusy(true);
    const { error } = await supabase.from("marketing_insights").delete().eq("id", i.id);
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success("Insight deleted"); setOpenId(null); void m.reload();
  };

  const filters = (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <Select value={search.client || "all"} onValueChange={(v) => void navigate({ to: ".", search: (previous) => ({ ...previous, client: v === "all" ? "" : v }) })}>
        <SelectTrigger aria-label="Client" className="h-8 w-full text-xs sm:w-48"><SelectValue placeholder="All clients" /></SelectTrigger>
        <SelectContent><SelectItem value="all">All my clients</SelectItem>{m.clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
      </Select>
      <Select value={search.status || "all"} onValueChange={(v) => void navigate({ to: ".", search: (previous) => ({ ...previous, status: v === "all" ? "" : v }) })}>
        <SelectTrigger aria-label="Status" className="h-8 w-full text-xs sm:w-40"><SelectValue placeholder="All statuses" /></SelectTrigger>
        <SelectContent><SelectItem value="all">All statuses</SelectItem>{INSIGHT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
      </Select>
      <Select value={search.channel || "all"} onValueChange={(v) => void navigate({ to: ".", search: (previous) => ({ ...previous, channel: v === "all" ? "" : v }) })}>
        <SelectTrigger aria-label="Channel" className="h-8 w-full text-xs sm:w-40"><SelectValue placeholder="All channels" /></SelectTrigger>
        <SelectContent><SelectItem value="all">All channels</SelectItem>{MARKETING_CHANNELS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
      </Select>
      <span className="text-xs text-muted-foreground">{rows.length} insight{rows.length === 1 ? "" : "s"}</span>
    </div>
  );

  return (
    <MarketingGate title="Insights & Recommendations" state={m.team.state} error={m.team.error} onRetry={() => void m.team.reload()}>
      <MarketingHeader
        title="Insights & Recommendations"
        description="What you noticed, the evidence behind it, and what should be done about it. Nothing reaches a client until a reviewer approves it."
        actions={<Button size="sm" className="bg-new text-destructive-foreground hover:bg-new/90" onClick={() => setCreating(true)}><Plus className="size-3.5" />New insight<NewTag className="ml-1 border-destructive-foreground/40 bg-destructive-foreground/15 text-destructive-foreground" /></Button>}
      />

      {m.loadError && <p className="mb-3 rounded-md border border-new/40 bg-new/5 p-2 text-xs text-new">{m.loadError}</p>}

      {filters}

      <Panel bodyClass="p-0" title="Insight register" description="Drafts you can still change, submissions waiting on a reviewer, and approved recommendations">
        {rows.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-64">Observation</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>KPI</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((i) => (
                <TableRow key={i.id} className="cursor-pointer" onClick={() => setOpenId(i.id)}>
                  <TableCell><p className="line-clamp-2 font-medium">{i.observation}</p><p className="text-xs text-muted-foreground">{i.campaign || "No campaign named"}</p></TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{m.clientName(i.client_id)}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{i.channel}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{i.kpi_affected || "—"}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{i.priority}</TableCell>
                  <TableCell><StatusBadge status={i.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <div className="p-4"><EmptyState title="No insights yet" hint="Record the first thing you noticed this week — an underperforming ad set, a creative that is working, a budget that should move." action={<Button size="sm" onClick={() => setCreating(true)}>New insight</Button>} /></div>}
      </Panel>

      <Dialog open={creating} onOpenChange={(o) => { setCreating(o); if (o) setF(blank); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2">New insight<NewTag /></DialogTitle></DialogHeader>
          <form className="grid grid-cols-2 gap-3 text-xs" onSubmit={(e) => { e.preventDefault(); void create(); }}>
            <label>Client / brand<select className={sel} value={f.client_id} onChange={(e) => setF({ ...f, client_id: e.target.value })}><option value="">Pick a client</option>{m.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label>Channel<select className={sel} value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value })}>{MARKETING_CHANNELS.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
            <label className="col-span-2">Campaign / ad set<Input className="mt-1" value={f.campaign} onChange={(e) => setF({ ...f, campaign: e.target.value })} placeholder="e.g. AS | Serum Launch | CBO" /></label>
            <label className="col-span-2">Observation<Textarea className="mt-1" rows={2} value={f.observation} onChange={(e) => setF({ ...f, observation: e.target.value })} placeholder="What did you notice?" /></label>
            <label>KPI affected<Input className="mt-1" value={f.kpi_affected} onChange={(e) => setF({ ...f, kpi_affected: e.target.value })} placeholder="CPA, ROAS, CTR…" /></label>
            <label>Priority<select className={sel} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></label>
            <label className="col-span-2">Evidence<Textarea className="mt-1" rows={2} value={f.evidence} onChange={(e) => setF({ ...f, evidence: e.target.value })} placeholder="Numbers that support it — say clearly if they are sample data" /></label>
            <label className="col-span-2">Recommended action<Textarea className="mt-1" rows={2} value={f.recommendation} onChange={(e) => setF({ ...f, recommendation: e.target.value })} /></label>
            <label className="col-span-2">Expected outcome<Textarea className="mt-1" rows={2} value={f.expected_outcome} onChange={(e) => setF({ ...f, expected_outcome: e.target.value })} /></label>
            <label className="col-span-2">Reviewer<select className={sel} value={f.reviewer_id} onChange={(e) => setF({ ...f, reviewer_id: e.target.value })}><option value="">Pick who should review it</option>{reviewerChoices.map((x) => <option key={x.user_id} value={x.user_id}>{x.display_name}</option>)}</select></label>
            <div className="col-span-2 flex justify-end gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
              <Button type="submit" size="sm" disabled={busy}>Save as draft</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!open} onOpenChange={(o) => { if (!o) { setOpenId(null); void navigate({ to: ".", search: (previous) => ({ ...previous, insight: "" }) }); } }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {open && <InsightDetail insight={open} m={m} busy={busy} onMove={move} onEdit={edit} onRemove={remove} reviewerChoices={reviewerChoices} />}
        </DialogContent>
      </Dialog>
    </MarketingGate>
  );
}

function InsightDetail({ insight: i, m, busy, onMove, onEdit, onRemove, reviewerChoices }: {
  insight: TInsight; m: ReturnType<typeof useMarketing>; busy: boolean;
  onMove: (i: TInsight, s: string, f?: string) => void;
  onEdit: (i: TInsight, p: Partial<Draft>) => void;
  onRemove: (i: TInsight) => void;
  reviewerChoices: { user_id: string; display_name: string }[];
}) {
  const actor = m.actorFor(i.reviewer_id);
  const editable = canEditContent(i, actor);
  const moves = nextWorkflowStatuses(i, actor);
  const [feedback, setFeedback] = useState(i.feedback ?? "");
  const [edit, setEdit] = useState({ observation: i.observation, evidence: i.evidence, recommendation: i.recommendation, expected_outcome: i.expected_outcome, kpi_affected: i.kpi_affected, priority: i.priority });

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-base">
          <span className="min-w-0 truncate">{i.observation}</span>
          <StatusBadge status={i.status} />
        </DialogTitle>
      </DialogHeader>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <p className="text-muted-foreground">Client</p><p>{m.clientName(i.client_id)}</p>
        <p className="text-muted-foreground">Channel / campaign</p><p>{i.channel}{i.campaign ? ` · ${i.campaign}` : ""}</p>
        <p className="text-muted-foreground">KPI affected</p><p>{i.kpi_affected || "—"}</p>
        <p className="text-muted-foreground">Priority</p><p>{i.priority}</p>
        <p className="text-muted-foreground">Author</p><p>{m.nameOf(i.created_by)}</p>
        <p className="text-muted-foreground">Reviewer</p><p>{i.reviewer_id ? m.nameOf(i.reviewer_id) : "Not set"}</p>
      </div>
      {editable ? (
        <form className="grid gap-2 text-xs" onSubmit={(e) => { e.preventDefault(); onEdit(i, edit); }}>
          <label>Observation<Textarea className="mt-1" rows={2} value={edit.observation} onChange={(e) => setEdit({ ...edit, observation: e.target.value })} /></label>
          <label>Evidence<Textarea className="mt-1" rows={2} value={edit.evidence} onChange={(e) => setEdit({ ...edit, evidence: e.target.value })} /></label>
          <label>Recommended action<Textarea className="mt-1" rows={2} value={edit.recommendation} onChange={(e) => setEdit({ ...edit, recommendation: e.target.value })} /></label>
          <label>Expected outcome<Textarea className="mt-1" rows={2} value={edit.expected_outcome} onChange={(e) => setEdit({ ...edit, expected_outcome: e.target.value })} /></label>
          <div className="flex justify-end"><Button size="sm" type="submit" disabled={busy}>Save changes</Button></div>
        </form>
      ) : (
        <div className="grid gap-2 text-xs">
          <p className="text-muted-foreground">Evidence</p><p>{i.evidence || "—"}</p>
          <p className="text-muted-foreground">Recommended action</p><p>{i.recommendation}</p>
          <p className="text-muted-foreground">Expected outcome</p><p>{i.expected_outcome || "—"}</p>
        </div>
      )}
      {!!feedback && <div className="rounded-md border border-new/40 bg-new/5 p-2 text-xs"><b className="text-new">Reviewer feedback</b><p className="mt-1">{feedback}</p></div>}
      {!!moves.length && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <label className="flex-1 text-xs">Feedback for the author<Textarea className="mt-1" rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Required when asking for revisions" /></label>
          <div className="flex flex-col gap-1">
            {moves.map((s) => (
              <Button key={s} size="sm" variant={s === "Approved" ? "default" : "outline"} disabled={busy || (s === "Revision Required" && !feedback.trim())} onClick={() => onMove(i, s, feedback)}>
                {s === "Submitted" ? <Send className="size-3.5" /> : null}{s === "Approved" ? "Approve" : s === "Revision Required" ? "Request revisions" : s}
              </Button>
            ))}
          </div>
        </div>
      )}
      {i.created_by === m.data?.me.user_id && i.status === "Draft" && (
        <Button size="sm" variant="ghost" className="self-start text-destructive" disabled={busy} onClick={() => onRemove(i)}><Trash2 className="size-3.5" />Delete draft</Button>
      )}
      {!moves.length && i.status !== "Approved" && <p className="text-xs text-muted-foreground">No action for you here — {i.reviewer_id ? `${m.nameOf(i.reviewer_id)} is reviewing it.` : "it needs a reviewer."}</p>}
    </>
  );
}
