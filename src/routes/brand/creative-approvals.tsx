import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/ui-bits";
import { ApprovalList } from "@/components/app/ApprovalList";
import { useBrand } from "@/components/app/brand";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/creative-approvals")({
  head: () => seo("Creative Approvals", "Review, approve, reject or request changes on work from your agency."),
  component: Page,
});

function Page() {
  const b = useBrand();
  const items = b.approvals.filter((a) => a.type === "Creative").sort((a, c) => (a.status === "Pending" ? -1 : 1) - (c.status === "Pending" ? -1 : 1));
  return (
    <>
      <PageHeader title="Creative Approvals" description="Creatives your agency wants to run. Approve, reject or ask for changes." />
      <ApprovalList items={items} actor={`${b.user} (client)`} />
    </>
  );
}
