import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Kpi, EmptyState } from "@/components/app/ui-bits";
import { FindingCard, score } from "@/components/app/audit";
import { useBrand } from "@/components/app/brand";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/audit")({
  head: () => seo("Marketing Audit", "Your brand's audit score, issues found and recommended actions."),
  component: BrandAudit,
});

function BrandAudit() {
  const b = useBrand();
  const open = b.findings.filter((f) => f.status !== "Resolved");
  return (
    <>
      <PageHeader title="Marketing Audit" description="What your agency found, the evidence behind it, and what they plan to do." />
      <div className="mb-4 grid grid-cols-3 gap-3"><Kpi label="Audit score" value={`${score(b.findings)}/100`} /><Kpi label="Open issues" value={String(open.length)} /><Kpi label="Resolved" value={String(b.findings.length - open.length)} /></div>
      <div className="space-y-3">{b.findings.map((f) => <FindingCard key={f.id} f={f} />)}{!b.findings.length && <EmptyState title="No audit yet" hint="Ask your agency to run a marketing audit for your brand." />}</div>
    </>
  );
}
