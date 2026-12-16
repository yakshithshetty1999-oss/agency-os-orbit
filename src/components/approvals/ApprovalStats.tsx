// Approval stats — KPI cards for approval dashboard.

import { useMemo } from "react";
import { Kpi } from "@/components/app/ui-bits";
import type { NormalizedApproval } from "@/lib/approvals/model";
import { isOverdue } from "@/lib/approvals/model";

interface ApprovalStatsProps {
  approvals: NormalizedApproval[];
}

export function ApprovalStats({ approvals }: ApprovalStatsProps) {
  const stats = useMemo(() => {
    const counts = {
      pending: 0,
      submitted: 0,
      approved: 0,
      rejected: 0,
      changesRequested: 0,
      revisionRequired: 0,
      draft: 0,
      overdue: 0,
      demo: 0,
      real: 0,
    };

    for (const a of approvals) {
      if (a.isDemo) {
        counts.demo++;
        continue;
      }
      counts.real++;

      const isOverdueCheck = isOverdue(a.deadline, a.status);

      if (isOverdueCheck) counts.overdue++;

      switch (a.status) {
        case "Pending":
        case "Pending Review":
          counts.pending++;
          break;
        case "Submitted":
          counts.submitted++;
          break;
        case "Approved":
          counts.approved++;
          break;
        case "Rejected":
          counts.rejected++;
          break;
        case "Changes requested":
        case "Changes Requested":
          counts.changesRequested++;
          break;
        case "Revision Required":
          counts.revisionRequired++;
          break;
        case "Draft":
          counts.draft++;
          break;
      }
    }

    return counts;
  }, [approvals]);

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
      <Kpi label="Pending" value={String(stats.pending + stats.submitted)} hint="Awaiting review" />
      <Kpi label="Approved" value={String(stats.approved)} hint="Approved" />
      <Kpi label="Rejected" value={String(stats.rejected)} hint="Rejected" />
      <Kpi
        label="Changes"
        value={String(stats.changesRequested + stats.revisionRequired)}
        hint="Revision needed"
      />
      <Kpi label="Draft" value={String(stats.draft)} hint="Not yet submitted" />
      <Kpi
        label="Overdue"
        value={String(stats.overdue)}
        hint={stats.overdue > 0 ? "Needs attention" : "None"}
      />
      {stats.demo > 0 && <Kpi label="Demo records" value={String(stats.demo)} hint="Separate sample data" />}
    </div>
  );
}
