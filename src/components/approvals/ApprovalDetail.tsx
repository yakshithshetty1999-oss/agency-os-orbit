// Approval detail dialog — shows full approval info and decision actions.

import { useEffect, useState } from "react";
import { X, CheckCircle, XCircle, RotateCcw, Clock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import type { NormalizedApproval } from "@/lib/approvals/model";
import { isOverdue, isPendingApproval } from "@/lib/approvals/model";
import {
  useTaskApprovalDecision,
  useMarketingInsightDecision,
  useMarketingReportDecision,
  useCanApproveTask,
  useCanApproveMarketing,
} from "@/lib/approvals/useApprovals";

interface ApprovalDetailProps {
  approval: NormalizedApproval | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUserId: string | undefined;
  agencyId: string | undefined;
  clientName?: (clientId: string) => string;
  onDecision: (
    approval: NormalizedApproval,
    action: "approve" | "reject" | "changes",
    reason: string,
  ) => void | Promise<void>;
}

export function ApprovalDetail({
  approval,
  open,
  onOpenChange,
  currentUserId,
  agencyId,
  clientName = (clientId) => clientId,
  onDecision,
}: ApprovalDetailProps) {
  const [reason, setReason] = useState("");
  const [action, setAction] = useState<"approve" | "reject" | "changes" | null>(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const taskDecision = useTaskApprovalDecision(agencyId);
  const insightDecision = useMarketingInsightDecision(agencyId);
  const reportDecision = useMarketingReportDecision(agencyId);

  const {
    canApprove: canApproveTask,
    checking: checkingTask,
    error: taskPermissionError,
  } = useCanApproveTask(
    agencyId,
    currentUserId,
    approval?.sourceType === "task" ? approval.reviewerId : null,
  );
  const {
    canApprove: canApproveMarketing,
    checking: checkingMarketing,
    error: marketingPermissionError,
  } = useCanApproveMarketing(
    agencyId,
    currentUserId,
    approval && approval.sourceType !== "task" && approval.sourceType !== "client_demo"
      ? approval.reviewerId
      : null,
  );

  const isTask = approval?.sourceType === "task";
  const isInsight = approval?.sourceType === "marketing_insight";
  const isReport = approval?.sourceType === "marketing_report";
  const isDemo = approval?.isDemo ?? false;

  const canDecide = isDemo ? true : isTask ? canApproveTask : canApproveMarketing;
  const checkingPermission = !isDemo && (checkingTask || checkingMarketing);
  const permissionError = isTask ? taskPermissionError : marketingPermissionError;
  const deciding = taskDecision.deciding || insightDecision.deciding || reportDecision.deciding;

  useEffect(() => {
    setReason("");
    setAction(null);
    setDecisionError(null);
  }, [approval?.id, open]);

  const handleSubmit = async () => {
    if (!approval || !action) return;

    const reasonText = reason.trim();
    if ((action === "reject" || action === "changes") && !reasonText) {
      setDecisionError("A reason is required for rejection or requested changes.");
      return;
    }
    setDecisionError(null);

    try {
      if (approval.isDemo) {
        await onDecision(approval, action, reasonText);
        setReason("");
        setAction(null);
        return;
      }

      let result: Awaited<ReturnType<typeof taskDecision.decide>>;
      if (approval.sourceType === "task") {
        const approvalStatus =
          action === "approve"
            ? "Approved"
            : action === "reject"
              ? "Rejected"
              : "Changes requested";
        // Task status uses team workflow statuses, not approval statuses
        const taskStatus = action === "approve" ? "Approved" : "Revision Required";
        result = await taskDecision.decide(approval.sourceId, approvalStatus, taskStatus);
      } else if (approval.sourceType === "marketing_insight") {
        result = await insightDecision.decide(
          approval.sourceId,
          action === "approve" ? "Approved" : "Revision Required",
          reasonText,
        );
      } else if (approval.sourceType === "marketing_report") {
        result = await reportDecision.decide(
          approval.sourceId,
          action === "approve" ? "Approved" : "Revision Required",
          reasonText,
        );
      } else {
        setDecisionError("This approval source does not support decisions.");
        return;
      }

      if (!result.success) {
        setDecisionError(
          result.rlsBlocked
            ? "The database denied this decision. Your role or assignment may not permit it."
            : (result.error?.message ?? "No approval record was updated."),
        );
        return;
      }

      await onDecision(approval, action, reasonText);
      setReason("");
      setAction(null);
    } catch (error) {
      setDecisionError(error instanceof Error ? error.message : String(error));
    }
  };

  if (!approval) return null;

  const sourceConfig = getSourceConfig(approval.sourceType);
  const isPending = isPendingApproval(approval.status);
  const isOverdueCheck = isOverdue(approval.deadline, approval.status);
  const canReject = isTask || isDemo;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-lg",
                  sourceConfig.bg,
                )}
              >
                {sourceConfig.icon}
              </div>
              <div>
                <DialogTitle className="text-lg">{approval.title}</DialogTitle>
                <DialogDescription asChild>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-normal gap-1">
                      {sourceConfig.icon} {sourceConfig.label}
                    </Badge>
                    <StatusBadge status={approval.status} />
                    {approval.isDemo && (
                      <Badge variant="secondary" className="text-[10px]">
                        DEMO
                      </Badge>
                    )}
                  </div>
                </DialogDescription>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
              <X className="size-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Description */}
          <div className="space-y-2">
            <h4 className="font-medium">Description</h4>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">
              {approval.description}
            </p>
          </div>

          {/* Metadata grid */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Type</label>
              <p className="font-medium">{approval.type}</p>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Status</label>
              <StatusBadge status={approval.status} />
            </div>
            {approval.clientId && (
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Client</label>
                <p className="font-medium">{clientName(approval.clientId)}</p>
              </div>
            )}
            {approval.projectId && (
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Project</label>
                <p className="font-medium">{approval.projectId}</p>
              </div>
            )}
            {approval.requestedBy && (
              <div className="space-y-1 flex items-center gap-2">
                <label className="text-xs text-muted-foreground flex items-center gap-1">
                  <User className="size-3" /> Requested by
                </label>
                <p className="font-medium">{approval.requestedBy}</p>
              </div>
            )}
            {approval.reviewerName && (
              <div className="space-y-1 flex items-center gap-2">
                <label className="text-xs text-muted-foreground flex items-center gap-1">
                  <User className="size-3" /> Reviewer
                </label>
                <p className="font-medium">{approval.reviewerName}</p>
              </div>
            )}
            {approval.deadline && (
              <div className="space-y-1 flex items-center gap-2">
                <label className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="size-3" /> Deadline
                </label>
                <p className={cn("font-medium", isOverdueCheck && "text-destructive")}>
                  {fmtDate(approval.deadline)}
                  {isOverdueCheck && " (OVERDUE)"}
                </p>
              </div>
            )}
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Submitted</label>
              <p className="font-medium">
                {approval.submittedAt ? fmtDate(approval.submittedAt) : fmtDate(approval.createdAt)}
              </p>
            </div>
            {approval.priority && (
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Priority</label>
                <p className="font-medium">{approval.priority}</p>
              </div>
            )}
            {approval.kpiAffected && (
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">KPI Affected</label>
                <p className="font-medium">{approval.kpiAffected}</p>
              </div>
            )}
            {approval.channel && (
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Channel</label>
                <p className="font-medium">{approval.channel}</p>
              </div>
            )}
            {approval.platform && (
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Platform</label>
                <p className="font-medium">{approval.platform}</p>
              </div>
            )}
          </div>

          {/* Comments / History */}
          {approval.comments.length > 0 && (
            <div className="space-y-2 border-t pt-4">
              <h4 className="font-medium">Comments & History</h4>
              <div className="space-y-2 border-l-2 pl-3">
                {approval.comments.map((c, i) => (
                  <div key={i} className="text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{c.by}</span>
                      <span className="text-muted-foreground">· {fmtDate(c.at)}</span>
                    </div>
                    <p className="mt-0.5 text-muted-foreground">{c.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Demo warning */}
          {approval.isDemo && (
            <div className="p-3 rounded-lg bg-warning/10 border border-warning/30 text-warning text-sm">
              <div className="flex items-center gap-2">
                <svg
                  className="size-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>
                  <strong>Demo Record:</strong> This is a sample client approval. Decisions are
                  simulated and not persisted to the database.
                </span>
              </div>
            </div>
          )}

          {/* Decision actions */}
          {isPending && (
            <div className="border-t pt-4 space-y-3">
              <h4 className="font-medium">Take Action</h4>
              {checkingPermission && (
                <p className="text-sm text-muted-foreground">Checking review permission…</p>
              )}
              {permissionError && (
                <p role="alert" className="text-sm text-destructive">
                  Unable to verify review permission: {permissionError}
                </p>
              )}
              {!isDemo && !checkingPermission && !permissionError && !canDecide && (
                <p className="text-sm text-muted-foreground">
                  Only the assigned reviewer or a member with review permission can decide this
                  item. The database enforces this rule.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => setAction("approve")}
                  disabled={!canDecide || checkingPermission || deciding}
                  className="bg-success text-success-foreground hover:bg-success/90"
                >
                  <CheckCircle className="size-3.5 mr-2" /> Approve
                </Button>
                {canReject && (
                  <Button
                    variant="outline"
                    onClick={() => setAction("reject")}
                    disabled={!canDecide || checkingPermission || deciding}
                  >
                    <XCircle className="size-3.5 mr-2" /> Reject
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() => setAction("changes")}
                  disabled={!canDecide || checkingPermission || deciding}
                >
                  <RotateCcw className="size-3.5 mr-2" /> Request Changes
                </Button>
              </div>

              {(action === "reject" || action === "changes") && (
                <div className="space-y-2">
                  <label className="block text-sm font-medium">
                    Reason {action === "reject" ? "for rejection" : "for requested changes"}{" "}
                    (required)
                  </label>
                  <Textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={
                      action === "reject"
                        ? "Explain why this is being rejected…"
                        : "Describe the changes needed…"
                    }
                    rows={3}
                    className="min-h-[80px]"
                  />
                </div>
              )}

              <Button
                className="w-full"
                onClick={handleSubmit}
                disabled={
                  !action ||
                  !canDecide ||
                  checkingPermission ||
                  deciding ||
                  (action !== "approve" && !reason.trim())
                }
              >
                {deciding
                  ? "Saving decision…"
                  : action === "approve"
                    ? "Approve"
                    : action === "reject"
                      ? "Reject"
                      : "Request Changes"}
              </Button>
              {decisionError && (
                <p role="alert" className="text-sm text-destructive">
                  {decisionError}
                </p>
              )}
            </div>
          )}

          {!isPending && (
            <div className="border-t pt-4 text-center text-sm text-muted-foreground">
              This approval has been <strong>{approval.status.toLowerCase()}</strong>. No further
              actions available.
            </div>
          )}
        </div>

        <DialogFooter className="border-t pt-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function getSourceConfig(type: string) {
  switch (type) {
    case "task":
      return {
        label: "Task",
        icon: (
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M9 11l3 3L22 4" />
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
          </svg>
        ),
        bg: "bg-primary/10 text-primary",
      };
    case "marketing_insight":
      return {
        label: "Insight",
        icon: (
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="16" />
          </svg>
        ),
        bg: "bg-info/10 text-info",
      };
    case "marketing_report":
      return {
        label: "Report",
        icon: (
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
        ),
        bg: "bg-purple/10 text-purple",
      };
    case "client_demo":
      return {
        label: "Client (Demo)",
        icon: (
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        ),
        bg: "bg-warning/10 text-warning",
      };
    default:
      return {
        label: "Approval",
        icon: (
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M9 11l3 3L22 4" />
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
          </svg>
        ),
        bg: "bg-muted text-muted-foreground",
      };
  }
}
