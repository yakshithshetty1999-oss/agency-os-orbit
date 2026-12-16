import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { EmptyState, PageHeader } from "@/components/app/ui-bits";
import { ApprovalDetail, ApprovalQueue, ApprovalStats } from "@/components/approvals";
import { useTeam } from "@/components/team/useTeam";
import { useApprovals } from "@/lib/approvals/useApprovals";
import type { NormalizedApproval, ApprovalSourceType } from "@/lib/approvals/model";
import { useDemo } from "@/lib/demo/store";
import type { Approval as DemoApproval } from "@/lib/demo/data";
import { seo } from "@/lib/seo";

const searchSchema = z.object({
  status: z.string().optional(),
  source: z.enum(["task", "marketing_insight", "marketing_report", "client_demo"]).optional(),
  client: z.string().optional(),
});

export const Route = createFileRoute("/approvals")({
  validateSearch: searchSchema,
  head: () =>
    seo(
      "Approvals",
      "Review supported team-task and marketing submissions alongside clearly labelled demo approvals.",
    ),
  component: Approvals,
});

function normalizeDemoApproval(
  approval: DemoApproval,
  agencyId: string,
): NormalizedApproval {
  return {
    id: `demo-${approval.id}`,
    sourceType: "client_demo",
    sourceId: approval.id,
    title: approval.title,
    description: approval.description,
    type: approval.type,
    agencyId,
    clientId: approval.clientId,
    projectId: null,
    taskId: null,
    requestedBy: approval.requestedBy,
    requestedById: null,
    reviewerId: null,
    reviewerName: null,
    status: approval.status,
    approvalStatus: null,
    submittedAt: approval.submitted,
    deadline: approval.deadline || null,
    createdAt: approval.submitted,
    updatedAt: approval.submitted,
    attachment: approval.attachment || null,
    priority: null,
    kpiAffected: null,
    channel: null,
    platform: null,
    comments: approval.comments,
    isDemo: true,
  };
}

function Approvals() {
  const team = useTeam();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const demoState = useDemo();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<NormalizedApproval | null>(null);
  const agencyId = team.data?.agency.id;
  const realApprovals = useApprovals(agencyId);

  const demoApprovals = useMemo(
    () => demoState.approvals.map((approval) => normalizeDemoApproval(approval, agencyId ?? "demo")),
    [demoState.approvals, agencyId],
  );
  const approvals = useMemo(
    () => [...realApprovals.approvals, ...demoApprovals],
    [realApprovals.approvals, demoApprovals],
  );
  const clientNames = useMemo(
    () => new Map(demoState.clients.map((client) => [client.id, client.name])),
    [demoState.clients],
  );
  const clientName = (clientId: string) => clientNames.get(clientId) ?? clientId;

  const updateSearch = (patch: {
    status?: string | undefined;
    source?: ApprovalSourceType | undefined;
    client?: string | undefined;
  }) => {
    void navigate({
      to: "/approvals",
      search: { ...search, ...patch },
      replace: true,
    });
  };

  const handleDecision = async (
    approval: NormalizedApproval,
    action: "approve" | "reject" | "changes",
    reason: string,
  ) => {
    if (approval.isDemo) {
      const status =
        action === "approve"
          ? "Approved"
          : action === "reject"
            ? "Rejected"
            : "Changes requested";
      demoState.update("approvals", (items) =>
        items.map((item) =>
          item.id === approval.sourceId
            ? {
                ...item,
                status,
                comments: reason
                  ? [
                      ...item.comments,
                      {
                        by: team.data?.me.display_name || "Agency member",
                        text: reason,
                        at: new Date().toISOString(),
                      },
                    ]
                  : item.comments,
              }
            : item,
        ),
      );
      setSelected(null);
      toast.success("Demo approval updated locally");
      return;
    }

    await realApprovals.reload();
    setSelected(null);
    toast.success("Approval decision saved");
  };

  if (team.state === "loading") {
    return <p className="p-6 text-sm text-muted-foreground">Loading agency approvals…</p>;
  }
  if (team.state === "signed-out" || team.state === "no-agency") {
    return <EmptyState title="Agency team required" hint="Join or create an agency team to view approvals." />;
  }
  if (team.state === "error" || !team.data) {
    return <p role="alert" className="p-6 text-sm text-destructive">Unable to load agency context: {team.error ?? "Unknown error"}</p>;
  }

  return (
    <>
      <PageHeader
        title="Approvals"
        description="Review supported operational sources. Demo approvals remain local and are marked separately."
      />
      {realApprovals.error && (
        <p role="alert" className="mb-4 rounded-md border border-destructive/40 p-3 text-sm text-destructive">
          Some live approval data could not be loaded: {realApprovals.error}
        </p>
      )}
      {!realApprovals.loaded && (
        <p className="mb-4 text-sm text-muted-foreground">Loading live approvals…</p>
      )}
      <ApprovalStats approvals={approvals} />
      <div className="mt-4">
        <ApprovalQueue
          approvals={approvals}
          searchQuery={query}
          onSearchChange={setQuery}
          filterStatus={search.status ?? "Pending"}
          onFilterStatus={(status) => updateSearch({ status })}
          filterSource={search.source}
          onFilterSource={(source) => updateSearch({ source })}
          filterClient={search.client}
          onFilterClient={(client) => updateSearch({ client })}
          clientName={clientName}
          onApprovalClick={setSelected}
        />
      </div>
      <ApprovalDetail
        approval={selected}
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        currentUserId={team.user?.id}
        agencyId={agencyId}
        clientName={clientName}
        onDecision={handleDecision}
      />
    </>
  );
}
