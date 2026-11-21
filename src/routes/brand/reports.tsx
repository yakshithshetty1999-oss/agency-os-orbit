import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Eye, MessageSquare } from "lucide-react";
import { PageHeader, Panel, EmptyState } from "@/components/app/ui-bits";
import { ReportDialog } from "@/components/app/ReportDialog";
import { useBrand } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDemo } from "@/lib/demo/store";
import type { Report } from "@/lib/demo/data";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/reports")({
  head: () => seo("Performance Reports", "Reports your agency has shared with you, with comments."),
  component: BrandReports,
});

function BrandReports() {
  const b = useBrand();
  const update = useDemo((s) => s.update);
  const [view, setView] = useState<Report | null>(null);
  const [txt, setTxt] = useState<Record<string, string>>({});
  return (
    <>
      <PageHeader title="Performance Reports" description="Reports shared by your agency. Leave a comment and your account manager will be notified." />
      {b.reports.length ? <div className="space-y-3">{b.reports.map((r) => (
        <Panel key={r.id} title={`${r.type} — ${r.period}`} description={`Shared ${fmtDate(r.created)}`} action={<Button size="sm" variant="outline" onClick={() => setView(r)}><Eye className="size-3.5" />Open</Button>}>
          {r.comments.map((c, i) => <p key={i} className="mb-1 text-xs"><span className="font-medium">{c.by}:</span> {c.text}</p>)}
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = txt[r.id]?.trim(); if (!t) return; update("reports", (l) => l.map((x) => (x.id === r.id ? { ...x, comments: [...x.comments, { by: b.user, text: t }] } : x))); setTxt({ ...txt, [r.id]: "" }); toast.success("Comment sent to your agency"); }}>
            <Input placeholder="Comment on this report…" value={txt[r.id] ?? ""} onChange={(e) => setTxt({ ...txt, [r.id]: e.target.value })} /><Button size="sm" type="submit" disabled={!txt[r.id]?.trim()}><MessageSquare className="size-3.5" />Comment</Button></form>
        </Panel>
      ))}</div> : <EmptyState title="No reports shared yet" hint="When your agency shares a report, it will appear here." />}
      <ReportDialog report={view} onClose={() => setView(null)} canShare={false} />
    </>
  );
}
