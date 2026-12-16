import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApprovalDetail } from "./ApprovalDetail";
import type { NormalizedApproval } from "@/lib/approvals/model";

const demoApproval: NormalizedApproval = {
  id: "demo-approval-1",
  sourceType: "client_demo",
  sourceId: "approval-1",
  title: "Review campaign draft",
  description: "Please review the campaign copy.",
  type: "Creative",
  agencyId: "agency-1",
  clientId: "client-1",
  projectId: null,
  taskId: null,
  requestedBy: "Team member",
  requestedById: null,
  reviewerId: null,
  reviewerName: null,
  status: "Pending",
  approvalStatus: null,
  submittedAt: "2026-11-21T10:00:00Z",
  deadline: null,
  createdAt: "2026-11-21T10:00:00Z",
  updatedAt: "2026-11-21T10:00:00Z",
  attachment: null,
  priority: null,
  kpiAffected: null,
  channel: null,
  platform: null,
  comments: [],
  isDemo: true,
};

describe("ApprovalDetail", () => {
  it("requires a non-whitespace reason before submitting a change request", () => {
    const onDecision = vi.fn();
    render(
      <ApprovalDetail
        approval={demoApproval}
        open
        onOpenChange={vi.fn()}
        currentUserId={undefined}
        agencyId={undefined}
        onDecision={onDecision}
      />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Request Changes" })[0]!);
    fireEvent.change(screen.getByPlaceholderText("Describe the changes needed…"), {
      target: { value: "   " },
    });

    const submitButtons = screen.getAllByRole("button", { name: "Request Changes" });
    expect(submitButtons[submitButtons.length - 1]).toBeDisabled();
    expect(onDecision).not.toHaveBeenCalled();
  });

  it("trims and forwards the required reason for a demo approval", async () => {
    const onDecision = vi.fn();
    render(
      <ApprovalDetail
        approval={demoApproval}
        open
        onOpenChange={vi.fn()}
        currentUserId={undefined}
        agencyId={undefined}
        onDecision={onDecision}
      />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Request Changes" })[0]!);
    fireEvent.change(screen.getByPlaceholderText("Describe the changes needed…"), {
      target: { value: "  Add supporting evidence  " },
    });
    const submitButtons = screen.getAllByRole("button", { name: "Request Changes" });
    fireEvent.click(submitButtons[submitButtons.length - 1]!);

    await waitFor(() =>
      expect(onDecision).toHaveBeenCalledWith(demoApproval, "changes", "Add supporting evidence"),
    );
  });
});
