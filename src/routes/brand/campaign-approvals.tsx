import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/ui-bits";
import { ApprovalList } from "@/components/app/ApprovalList";
import { useBrand } from "@/components/app/brand";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/campaign-approvals")({
  head: () => seo("Campaign Approvals", "Review, approve, reject or request changes on work from your agency."),
  component: Page,
});

function Page() {
  const b = useBrand();
  const items = b.approvals.filter((a) => a.type !== "Creative" && a.type !== "Report").sort((a, c) => (a.status === "Pending" ? -1 : 1) - (c.status === "Pending" ? -1 : 1));
  return (
    <>
      <PageHeader title="Campaign Approvals" description="Campaign, budget and strategy decisions waiting on you." />
      <ApprovalList items={items} actor={`${b.user} (client)`} />
    </>
  );
}
