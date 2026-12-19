import { createFileRoute } from "@tanstack/react-router";
import { useSessionState } from "@/hooks/useSessionState";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Eye, FileText, MessageSquare } from "lucide-react";
import { PageHeader, Panel, StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { ReportDialog } from "@/components/app/ReportDialog";
import { Field, Pick } from "@/components/app/forms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDemo, uid } from "@/lib/demo/store";
import { TODAY, type Report } from "@/lib/demo/data";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/reports")({
  head: () => seo("Reports", "Generate, preview, download and share weekly, monthly, campaign and audit reports."),
  component: Reports,
});
const TYPES: Report["type"][] = ["Weekly performance", "Monthly performance", "Campaign", "Client growth", "Marketing audit"];

function Reports() {
  const s = useDemo();
  const [view, setView] = useSessionState<Report | null>("report-view", null);
  const [gen, setGen] = useSessionState("report-new", false);
  const [f, setF] = useSessionState("report-form", { clientId: "evolving-apes", type: "Weekly performance" as Report["type"], period: "18–24 Nov 2026" });
  const [busy, setBusy] = useState(false);
  const cn = (id: string) => s.clients.find((c) => c.id === id)?.name ?? "";
  const create = () => {
    if (!f.period.trim()) return;
    setBusy(true);
    setTimeout(() => {
      const r: Report = { id: uid("r"), clientId: f.clientId, type: f.type, period: f.period, created: TODAY, status: "Ready", comments: [] };
      s.update("reports", (l) => [r, ...l]); setBusy(false); setGen(false); setView(r); toast.success("Report generated from demo data");
    }, 700);
  };
  return (
    <>
      <PageHeader title="Reports" description="Client-ready reports with summary, KPIs, analysis, wins, problems, recommendations and next steps." actions={<Button size="sm" onClick={() => setGen(true)}><Plus className="size-3.5" />Generate report</Button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {TYPES.map((t) => <button key={t} onClick={() => { setF({ ...f, type: t }); setGen(true); }} className="rounded-lg border bg-card p-4 text-left transition hover:border-primary/40"><FileText className="size-4 text-primary" /><p className="mt-2 text-sm font-medium">{t}</p><p className="text-xs text-muted-foreground">{s.reports.filter((r) => r.type === t).length} generated</p></button>)}
      </div>
      <Panel title="Report history" bodyClass="p-0">
        {s.reports.length ? s.reports.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center gap-3 border-b px-4 py-3 text-sm last:border-0">
            <div className="min-w-0 flex-1"><p className="font-medium">{r.type} — {r.period}</p><p className="text-xs text-muted-foreground">{cn(r.clientId)} · created {fmtDate(r.created)}</p></div>
            {r.comments.length > 0 && <span className="flex items-center gap-1 text-xs text-muted-foreground"><MessageSquare className="size-3" />{r.comments.length}</span>}
            <StatusBadge status={r.status} />
            <Button size="sm" variant="outline" onClick={() => setView(r)}><Eye className="size-3.5" />Preview</Button>
          </div>
        )) : <div className="p-4"><EmptyState title="No reports yet" hint="Generate your first report to share with a client." /></div>}
      </Panel>
      <Dialog open={gen} onOpenChange={setGen}>
        <DialogContent><DialogHeader><DialogTitle>Generate report</DialogTitle><DialogDescription>Built from the sample performance data for the selected client.</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <Field label="Client"><Pick value={f.clientId} onChange={(v) => setF({ ...f, clientId: v })} options={s.clients.map((c) => ({ value: c.id, label: c.name }))} /></Field>
            <Field label="Report type"><Pick value={f.type} onChange={(v) => setF({ ...f, type: v as Report["type"] })} options={TYPES} /></Field>
            <Field label="Period" htmlFor="rp" {...(!f.period.trim() ? { error: "Enter a period" } : {})}><Input id="rp" value={f.period} onChange={(e) => setF({ ...f, period: e.target.value })} /></Field>
          </div>
          <DialogFooter><Button onClick={create} disabled={busy}>{busy ? "Generating…" : "Generate"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <ReportDialog report={view} onClose={() => setView(null)} />
    </>
  );
}
