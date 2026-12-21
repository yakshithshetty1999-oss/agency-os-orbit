import { useMemo, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Check, Share2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Kpi, Panel, StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useDemo } from "@/lib/demo/store";
import { TODAY } from "@/lib/demo/data";
import { canShareWithBrand } from "@/lib/marketing/model";
import { useMarketing, type TReport } from "./useMarketing";
import { MarketingGate, MarketingHeader, NewTag } from "./ui";

/** Report Reviews: approve or send back, then share approved reports with the brand. */
export function MarketingReviewsPage() {
  const m = useMarketing();
  const d = m.data;
  const search = useSearch({ from: "/my-marketing/reviews" });
  const navigate = useNavigate({ from: "/my-marketing/reviews" });
  const [openId, setOpenId] = useState<string | null>(search.report ?? null);
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  const mine = useMemo(() => m.reports.filter((r) => m.clientIds.includes(r.client_id)), [m.reports, m.clientIds]);
  const queue = mine.filter((r) => r.status === "Submitted" && r.reviewer_id === d?.me.user_id);
  const awaiting = mine.filter((r) => r.status === "Submitted" && r.reviewer_id !== d?.me.user_id);
  const approved = mine.filter((r) => r.status === "Approved");
  const shared = approved.filter((r) => r.shared_with_brand);
  const open = mine.find((r) => r.id === openId) ?? null;

  const decide = async (r: TReport, status: "Approved" | "Revision Required") => {
    if (!d) return;
    setBusy(true);
    const { error } = await supabase.from("marketing_report_submissions").update({ status, feedback, reviewer_id: d.me.user_id }).eq("id", r.id);
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success(status === "Approved" ? "Report approved" : "Revisions requested");
    setFeedback(""); void m.reload();
  };

  const share = async (r: TReport) => {
    if (!d) return;
    setBusy(true);
    const { error } = await supabase.from("marketing_report_submissions")
      .update({ shared_with_brand: true, shared_by: d.me.user_id, shared_at: new Date().toISOString() })
      .eq("id", r.id);
    if (error) { setBusy(false); return void toast.error(error.message); }
    useDemo.getState().update("reports", (list) => [
      { id: `msr-${r.id.slice(0, 8)}`, clientId: r.client_id, type: "Monthly performance" as const, period: `${r.period_from ?? ""} → ${r.period_to ?? ""}`, created: TODAY, status: "Shared" as const, comments: [] },
      ...list,
    ]);
    setBusy(false);
    toast.success("Shared with the brand — they see the approved report only");
    void m.reload();
  };

  return (
    <MarketingGate title="Report Reviews" state={m.team.state} error={m.team.error} onRetry={() => void m.team.reload()}>
      <MarketingHeader
        title="Report Reviews"
        description="Approve or send back what your team submitted. Only an approved report can be shared with Brand OS, and sharing is recorded with who and when."
        actions={<NewTag className="mt-1" />}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Waiting on me" value={String(queue.length)} hint={queue.length ? "Your review queue" : "Nothing waiting"} />
        <Kpi label="Awaiting a reviewer" value={String(awaiting.length)} hint="Submitted by your team" />
        <Kpi label="Approved" value={String(approved.length)} hint="Ready to share" />
        <Kpi label="Shared with the brand" value={String(shared.length)} hint="Visible in Brand OS" />
      </div>

      <Tabs defaultValue="queue">
        <TabsList>
          <TabsTrigger value="queue">My review queue ({queue.length})</TabsTrigger>
          <TabsTrigger value="all">All submissions ({mine.length})</TabsTrigger>
          <TabsTrigger value="shared">Shared with the brand ({shared.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="queue" className="mt-3">
          <Panel bodyClass="p-0" title="Submitted reports you review" description="You cannot approve a report you wrote yourself">
            {queue.length ? <ReportTable rows={queue} m={m} onOpen={(id) => setOpenId(id)} /> : <div className="p-4"><EmptyState title="Your review queue is empty" hint="Reports your team submits for your approval land here." /></div>}
          </Panel>
        </TabsContent>

        <TabsContent value="all" className="mt-3">
          <Panel bodyClass="p-0" title="Every submission you can see" description="Scoped to the clients you are allowed to open">
            {mine.length ? <ReportTable rows={mine} m={m} onOpen={(id) => setOpenId(id)} /> : <div className="p-4"><EmptyState title="No reports submitted yet" hint="Submit one from the Marketing Reporting Centre once you have a report to send." /></div>}
          </Panel>
        </TabsContent>

        <TabsContent value="shared" className="mt-3">
          <Panel bodyClass="p-0" title="Approved reports shared with the brand" description="The brand sees the approved report only — no internal notes, costs or other clients">
            {shared.length ? (
              <Table>
                <TableHeader>
                  <TableRow><TableHead className="min-w-56">Report</TableHead><TableHead>Client</TableHead><TableHead>Period</TableHead><TableHead>Shared by</TableHead><TableHead>Shared on</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {shared.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.title}</TableCell>
                      <TableCell className="whitespace-nowrap text-xs">{m.clientName(r.client_id)}</TableCell>
                      <TableCell className="whitespace-nowrap text-xs">{r.period_from} → {r.period_to}</TableCell>
                      <TableCell className="whitespace-nowrap text-xs">{r.shared_by ? m.nameOf(r.shared_by) : "—"}</TableCell>
                      <TableCell className="whitespace-nowrap text-xs">{r.shared_at ? new Date(r.shared_at).toLocaleString("en-IN") : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : <div className="p-4"><EmptyState title="Nothing shared yet" hint="Approve a report first, then use Share with Brand OS." /></div>}
          </Panel>
        </TabsContent>
      </Tabs>

      <Dialog open={!!open} onOpenChange={(o) => { if (!o) { setOpenId(null); void navigate({ to: ".", search: (previous) => ({ ...previous, report: "" }) }); } }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {open && d && (
            <>
              <DialogHeader><DialogTitle className="flex items-center gap-2 text-base"><span className="min-w-0 truncate">{open.title}</span><StatusBadge status={open.status} /></DialogTitle></DialogHeader>              <div className="grid grid-cols-2 gap-2 text-xs">
                <p className="text-muted-foreground">Client</p><p>{m.clientName(open.client_id)}</p>
                <p className="text-muted-foreground">Platform</p><p>{open.platform}</p>
                <p className="text-muted-foreground">Period</p><p>{open.period_from} → {open.period_to}</p>
                <p className="text-muted-foreground">Author</p><p>{m.nameOf(open.created_by)}</p>
                <p className="text-muted-foreground">Reviewer</p><p>{open.reviewer_id ? m.nameOf(open.reviewer_id) : "Not set"}</p>
                <p className="text-muted-foreground">Shared with the brand</p><p>{open.shared_with_brand ? `Yes · ${open.shared_by ? m.nameOf(open.shared_by) : ""} ${open.shared_at ? new Date(open.shared_at).toLocaleDateString("en-IN") : ""}` : "No"}</p>
              </div>
              <div className="rounded-md border p-2 text-xs">
                <p className="text-muted-foreground">Summary</p>
                <p className="mt-1">{open.summary || "—"}</p>
              </div>
              {!!open.feedback && <div className="rounded-md border border-new/40 bg-new/5 p-2 text-xs"><b className="text-new">Reviewer feedback</b><p className="mt-1">{open.feedback}</p></div>}
              <Textarea rows={2} className="text-xs" placeholder="Feedback for the author — required when requesting revisions" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
              <div className="flex flex-wrap gap-2">
                {open.status === "Submitted" && open.created_by !== d.me.user_id && (open.reviewer_id === d.me.user_id || m.team.can("insights.approve")) && (
                  <>
                    <Button size="sm" disabled={busy} onClick={() => void decide(open, "Approved")}><Check className="size-3.5" />Approve</Button>
                    <Button size="sm" variant="outline" disabled={busy || !feedback.trim()} onClick={() => void decide(open, "Revision Required")}><Undo2 className="size-3.5" />Request revisions</Button>
                  </>
                )}
                {canShareWithBrand(open, { ...m.actor, isReviewer: open.reviewer_id === d.me.user_id }) && (
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => void share(open)}><Share2 className="size-3.5" />Share with Brand OS</Button>
                )}
                {open.status === "Submitted" && open.created_by === d.me.user_id && <p className="text-xs text-muted-foreground">You wrote this one — a reviewer has to approve it, not you.</p>}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </MarketingGate>
  );
}

function ReportTable({ rows, m, onOpen }: { rows: TReport[]; m: ReturnType<typeof useMarketing>; onOpen: (id: string) => void }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="min-w-56">Report</TableHead>
          <TableHead>Client</TableHead>
          <TableHead>Platform</TableHead>
          <TableHead>Period</TableHead>
          <TableHead>Author</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Brand</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id} className="cursor-pointer" onClick={() => onOpen(r.id)}>
            <TableCell className="font-medium">{r.title}</TableCell>
            <TableCell className="whitespace-nowrap text-xs">{m.clientName(r.client_id)}</TableCell>
            <TableCell className="whitespace-nowrap text-xs">{r.platform}</TableCell>
            <TableCell className="whitespace-nowrap text-xs">{r.period_from} → {r.period_to}</TableCell>
            <TableCell className="whitespace-nowrap text-xs">{m.nameOf(r.created_by)}</TableCell>
            <TableCell><StatusBadge status={r.status} /></TableCell>
            <TableCell className="text-xs">{r.shared_with_brand ? "Shared" : "—"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
