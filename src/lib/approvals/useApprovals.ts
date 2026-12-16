// React hooks for approvals — wraps read/write with state, loading, error, realtime.

import { useCallback, useEffect, useRef, useState } from "react";
import type { TaskStatus } from "@/lib/team/model";
import {
  fetchTaskApprovals,
  fetchMarketingInsights,
  fetchMarketingReports,
  fetchAgencyMembers,
  createTaskApprovalsSubscription,
  createMarketingInsightsSubscription,
  createMarketingReportsSubscription,
} from "./read";
import {
  updateTaskApproval,
  updateMarketingInsight,
  updateMarketingReport,
  canApproveTask,
  canApproveMarketing,
  type ApprovalDecisionResult,
} from "./write";
import {
  normalizeTaskApproval,
  normalizeMarketingInsight,
  normalizeMarketingReport,
  type NormalizedApproval,
  type ApprovalSourceType,
} from "./model";

export interface UseApprovalsState {
  approvals: NormalizedApproval[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

function decisionFailure(error: unknown): ApprovalDecisionResult {
  return {
    success: false,
    data: null,
    error: error instanceof Error ? error : new Error(String(error)),
    rlsBlocked: false,
  };
}

export function useApprovals(agencyId: string | undefined) {
  const [state, setState] = useState<UseApprovalsState>({
    approvals: [],
    loading: false,
    loaded: false,
    error: null,
  });
  const request = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      if (!agencyId) return;
      const requestId = ++request.current;
      if (!silent) setState((s) => ({ ...s, loading: true }));
      setState((s) => ({ ...s, error: null }));

      try {
        const [membersResult, tasksResult, insightsResult, reportsResult] = await Promise.all([
          fetchAgencyMembers(agencyId),
          fetchTaskApprovals(agencyId, { limit: 500 }),
          fetchMarketingInsights(agencyId, { limit: 500 }),
          fetchMarketingReports(agencyId, { limit: 500 }),
        ]);
        if (requestId !== request.current) return;

        const nameMap = new Map(
          (membersResult.data ?? []).map((member) => [member.user_id, member.display_name]),
        );
        const errors = [
          membersResult.error && `Member names: ${membersResult.error.message}`,
          tasksResult.error && `Team task approvals: ${tasksResult.error.message}`,
          insightsResult.error && `Marketing insights: ${insightsResult.error.message}`,
          reportsResult.error && `Marketing reports: ${reportsResult.error.message}`,
        ].filter((error): error is string => !!error);

        const taskApprovals = (tasksResult.data ?? []).map((task) =>
          normalizeTaskApproval(task, nameMap.get(task.reviewer_id ?? "") ?? null),
        );
        const insightApprovals = (insightsResult.data ?? []).map((insight) =>
          normalizeMarketingInsight(insight, nameMap.get(insight.reviewer_id ?? "") ?? null),
        );
        const reportApprovals = (reportsResult.data ?? []).map((report) =>
          normalizeMarketingReport(report, nameMap.get(report.reviewer_id ?? "") ?? null),
        );
        const allApprovals = [...taskApprovals, ...insightApprovals, ...reportApprovals].sort(
          (a, b) => (b.submittedAt ?? b.createdAt).localeCompare(a.submittedAt ?? a.createdAt),
        );

        setState((s) => ({
          ...s,
          approvals: allApprovals,
          loading: false,
          loaded: true,
          error: errors.length ? errors.join("; ") : null,
        }));
      } catch (error) {
        if (requestId !== request.current) return;
        setState((s) => ({
          ...s,
          loading: false,
          loaded: true,
          error: error instanceof Error ? error.message : String(error),
        }));
      }
    },
    [agencyId],
  );

  useEffect(() => {
    setState((s) => ({ ...s, loaded: false, approvals: [] }));
    void load();

    if (!agencyId) return;

    const cleanupTask = createTaskApprovalsSubscription(agencyId, () => void load(true));
    const cleanupInsight = createMarketingInsightsSubscription(agencyId, () => void load(true));
    const cleanupReport = createMarketingReportsSubscription(agencyId, () => void load(true));

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, 30_000);

    const focus = () => void load(true);
    window.addEventListener("focus", focus);

    return () => {
      request.current += 1;
      window.clearInterval(interval);
      window.removeEventListener("focus", focus);
      cleanupTask();
      cleanupInsight();
      cleanupReport();
    };
  }, [load, agencyId]);

  return { ...state, reload: load };
}

export function useApprovalsBySource(agencyId: string | undefined, sourceType: ApprovalSourceType) {
  const { approvals, ...rest } = useApprovals(agencyId);
  const filtered = approvals.filter((a) => a.sourceType === sourceType);
  return { approvals: filtered, ...rest };
}

export function useApprovalById(
  agencyId: string | undefined,
  sourceType: ApprovalSourceType,
  sourceId: string,
) {
  const { approvals, loading, loaded, error, reload } = useApprovalsBySource(agencyId, sourceType);
  const approval = approvals.find((a) => a.sourceId === sourceId);
  return { approval, loading, loaded, error, reload };
}

// Write hooks
export interface UseTaskApprovalDecisionState {
  deciding: boolean;
  error: string | null;
  rlsBlocked: boolean;
}

export function useTaskApprovalDecision(agencyId: string | undefined) {
  const [state, setState] = useState<UseTaskApprovalDecisionState>({
    deciding: false,
    error: null,
    rlsBlocked: false,
  });

  const decide = useCallback(
    async (
      taskId: string,
      approval_status: "Approved" | "Rejected" | "Changes requested",
      status?: TaskStatus,
    ): Promise<ApprovalDecisionResult> => {
      if (!agencyId) {
        const result: ApprovalDecisionResult = {
          success: false,
          data: null,
          error: new Error("Agency context required"),
          rlsBlocked: false,
        };
        setState({
          deciding: false,
          error: result.error?.message ?? "Agency context required",
          rlsBlocked: false,
        });
        return result;
      }

      setState((s) => ({ ...s, deciding: true, error: null }));

      let result: ApprovalDecisionResult;
      try {
        result = await updateTaskApproval(agencyId, taskId, {
          approval_status,
          ...(status ? { status } : {}),
        });
      } catch (error) {
        result = decisionFailure(error);
      }

      setState({
        deciding: false,
        error: result.error?.message ?? null,
        rlsBlocked: result.rlsBlocked,
      });

      return result;
    },
    [agencyId],
  );

  const canDecide = useCallback(
    async (userId: string, reviewerId?: string | null): Promise<boolean> => {
      if (!agencyId) return false;
      return canApproveTask(agencyId, userId, reviewerId);
    },
    [agencyId],
  );

  return { ...state, decide, canDecide };
}

export interface UseMarketingInsightDecisionState {
  deciding: boolean;
  error: string | null;
  rlsBlocked: boolean;
}

export function useMarketingInsightDecision(agencyId: string | undefined) {
  const [state, setState] = useState<UseMarketingInsightDecisionState>({
    deciding: false,
    error: null,
    rlsBlocked: false,
  });

  const decide = useCallback(
    async (
      insightId: string,
      status: "Approved" | "Revision Required" | "Submitted" | "Draft",
      feedback?: string,
    ): Promise<ApprovalDecisionResult> => {
      if (!agencyId) {
        const result: ApprovalDecisionResult = {
          success: false,
          data: null,
          error: new Error("Agency context required"),
          rlsBlocked: false,
        };
        setState({
          deciding: false,
          error: result.error?.message ?? "Agency context required",
          rlsBlocked: false,
        });
        return result;
      }

      setState((s) => ({ ...s, deciding: true, error: null }));

      const payload: {
        status: "Approved" | "Draft" | "Revision Required" | "Submitted";
        feedback?: string;
      } = { status };
      if (feedback !== undefined) payload.feedback = feedback;

      let result: ApprovalDecisionResult;
      try {
        result = await updateMarketingInsight(agencyId, insightId, payload);
      } catch (error) {
        result = decisionFailure(error);
      }

      setState({
        deciding: false,
        error: result.error?.message ?? null,
        rlsBlocked: result.rlsBlocked,
      });

      return result;
    },
    [agencyId],
  );

  const canDecide = useCallback(
    async (userId: string, reviewerId?: string | null): Promise<boolean> => {
      if (!agencyId) return false;
      return canApproveMarketing(agencyId, userId, reviewerId);
    },
    [agencyId],
  );

  return { ...state, decide, canDecide };
}

export interface UseMarketingReportDecisionState {
  deciding: boolean;
  error: string | null;
  rlsBlocked: boolean;
}

export function useMarketingReportDecision(agencyId: string | undefined) {
  const [state, setState] = useState<UseMarketingReportDecisionState>({
    deciding: false,
    error: null,
    rlsBlocked: false,
  });

  const decide = useCallback(
    async (
      reportId: string,
      status: "Approved" | "Revision Required" | "Submitted" | "Draft",
      feedback?: string,
      sharedWithBrand?: boolean,
    ): Promise<ApprovalDecisionResult> => {
      if (!agencyId) {
        const result: ApprovalDecisionResult = {
          success: false,
          data: null,
          error: new Error("Agency context required"),
          rlsBlocked: false,
        };
        setState({
          deciding: false,
          error: result.error?.message ?? "Agency context required",
          rlsBlocked: false,
        });
        return result;
      }

      setState((s) => ({ ...s, deciding: true, error: null }));

      const payload: {
        status: "Approved" | "Draft" | "Revision Required" | "Submitted";
        feedback?: string;
        shared_with_brand?: boolean;
        shared_by?: string;
        shared_at?: string;
      } = { status };
      if (feedback !== undefined) payload.feedback = feedback;
      if (sharedWithBrand) {
        payload.shared_with_brand = true;
      }

      let result: ApprovalDecisionResult;
      try {
        result = await updateMarketingReport(agencyId, reportId, payload);
      } catch (error) {
        result = decisionFailure(error);
      }

      setState({
        deciding: false,
        error: result.error?.message ?? null,
        rlsBlocked: result.rlsBlocked,
      });

      return result;
    },
    [agencyId],
  );

  const canDecide = useCallback(
    async (currentUserId: string, reviewerId?: string | null): Promise<boolean> => {
      if (!agencyId) return false;
      return canApproveMarketing(agencyId, currentUserId, reviewerId);
    },
    [agencyId],
  );

  return { ...state, decide, canDecide };
}

// Permission check hooks
export function useCanApproveTask(
  agencyId: string | undefined,
  userId: string | undefined,
  reviewerId?: string | null,
) {
  const [canApprove, setCanApprove] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!agencyId || !userId) {
      setCanApprove(false);
      setChecking(false);
      setError(null);
      return () => {
        active = false;
      };
    }
    setChecking(true);
    setError(null);
    canApproveTask(agencyId, userId, reviewerId)
      .then((result) => {
        if (active) setCanApprove(result);
      })
      .catch((cause: unknown) => {
        if (active) {
          setCanApprove(false);
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [agencyId, userId, reviewerId]);

  return { canApprove, checking, error };
}

export function useCanApproveMarketing(
  agencyId: string | undefined,
  userId: string | undefined,
  reviewerId?: string | null,
) {
  const [canApprove, setCanApprove] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!agencyId || !userId) {
      setCanApprove(false);
      setChecking(false);
      setError(null);
      return () => {
        active = false;
      };
    }
    setChecking(true);
    setError(null);
    canApproveMarketing(agencyId, userId, reviewerId)
      .then((result) => {
        if (active) setCanApprove(result);
      })
      .catch((cause: unknown) => {
        if (active) {
          setCanApprove(false);
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [agencyId, userId, reviewerId]);

  return { canApprove, checking, error };
}
