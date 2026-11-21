import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { FileText, Download } from "lucide-react";
import { PageHeader, Panel, EmptyState } from "@/components/app/ui-bits";
import { useBrand } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/documents")({
  head: () => seo("Documents", "Contracts, strategy decks and brand files shared by your agency."),
  component: BrandDocs,
});

function BrandDocs() {
  const b = useBrand();
  return (
    <>
      <PageHeader title="Documents" description="Files your agency has shared with you." />
      {b.documents.length ? <Panel bodyClass="p-0">{b.documents.map((d) => <div key={d.id} className="flex items-center gap-3 border-b px-4 py-3 text-sm last:border-0"><FileText className="size-4 text-muted-foreground" /><span className="flex-1"><span className="block font-medium">{d.name}</span><span className="text-xs text-muted-foreground">{d.kind} · {d.size} · {fmtDate(d.date)}</span></span><Button size="sm" variant="outline" onClick={() => toast("Demo file — download simulated", { description: d.name })}><Download className="size-3.5" />Download</Button></div>)}</Panel>
        : <EmptyState title="No shared documents" hint="Your agency hasn't shared any files yet." />}
    </>
  );
}
