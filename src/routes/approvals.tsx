import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { PageHeader, Kpi } from "@/components/app/ui-bits";
import { ApprovalList } from "@/components/app/ApprovalList";
import { FilterSelect } from "@/components/app/filters";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDemo } from "@/lib/demo/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/approvals")({
  validateSearch: z.object({ status: z.string().optional(), type: z.string().optional(), client: z.string().optional() }),
  head: () => seo("Approvals", "Campaign, creative, budget, strategy and report approvals with comments and decisions."),
  component: Approvals,
});

function Approvals() {
  const { approvals, clients } = useDemo();
  const nav = useNavigate();
  const search = Route.useSearch();
  const type = search.type ?? "all", client = search.client ?? "all", st = search.status ?? "Pending";
  const setFilter = (patch: { type?: string; client?: string; status?: string }) => void nav({ to: "/approvals", search: (prev) => ({ ...prev, ...patch }), replace: true });
  const items = approvals.filter((a) => (type === "all" || a.type === type) && (client === "all" || a.clientId === client) && (st === "all" || a.status === st));
  return (
    <>
      <PageHeader title="Approvals" description="Everything waiting on a client decision. In the demo you can act on behalf of the client to see the full flow." />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {(["Pending", "Changes requested", "Approved", "Rejected"] as const).map((x) => <Kpi key={x} label={x} value={String(approvals.filter((a) => a.status === x).length)} />)}
      </div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Tabs value={st} onValueChange={(status) => setFilter({ status })}><TabsList>{["Pending", "Changes requested", "Approved", "Rejected", "all"].map((x) => <TabsTrigger key={x} value={x} className="text-xs">{x === "all" ? "All" : x}</TabsTrigger>)}</TabsList></Tabs>
        <div className="flex gap-2 sm:ml-auto">
          <FilterSelect label="Type" value={type} onChange={(type) => setFilter({ type })} all="All types" options={["Campaign", "Creative", "Budget", "Strategy", "Report"].map((x) => ({ value: x, label: x }))} />
          <FilterSelect label="Client" value={client} onChange={(client) => setFilter({ client })} all="All clients" options={clients.map((c) => ({ value: c.id, label: c.name }))} />
        </div>
      </div>
      <ApprovalList items={items} actor="Yakshith Shetty (agency)" />
    </>
  );
}
