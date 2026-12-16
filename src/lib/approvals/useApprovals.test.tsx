import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useApprovals, useTaskApprovalDecision } from "./useApprovals";

vi.mock("./read", () => ({
  fetchAgencyMembers: vi.fn(),
  fetchTaskApprovals: vi.fn(),
  fetchMarketingInsights: vi.fn(),
  fetchMarketingReports: vi.fn(),
  createTaskApprovalsSubscription: vi.fn(() => vi.fn()),
  createMarketingInsightsSubscription: vi.fn(() => vi.fn()),
  createMarketingReportsSubscription: vi.fn(() => vi.fn()),
}));

vi.mock("./write", () => ({
  updateTaskApproval: vi.fn(),
  updateMarketingInsight: vi.fn(),
  updateMarketingReport: vi.fn(),
  canApproveTask: vi.fn(),
  canApproveMarketing: vi.fn(),
}));

import {
  fetchAgencyMembers,
  fetchTaskApprovals,
  fetchMarketingInsights,
  fetchMarketingReports,
} from "./read";

describe("approvals hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchAgencyMembers).mockResolvedValue({ data: [], error: null });
    vi.mocked(fetchTaskApprovals).mockResolvedValue({ data: [], error: null });
    vi.mocked(fetchMarketingInsights).mockResolvedValue({ data: [], error: null });
    vi.mocked(fetchMarketingReports).mockResolvedValue({ data: [], error: null });
  });

  it("loads an empty approval queue as a successful empty state", async () => {
    const { result } = renderHook(() => useApprovals("agency-1"));

    await waitFor(() => expect(result.current.loaded).toBe(true));

    expect(result.current.approvals).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it("surfaces partial source errors while retaining the other source results", async () => {
    vi.mocked(fetchTaskApprovals).mockResolvedValue({
      data: null,
      error: new Error("review access denied"),
    });

    const { result } = renderHook(() => useApprovals("agency-1"));

    await waitFor(() => expect(result.current.loaded).toBe(true));

    expect(result.current.error).toContain("Team task approvals: review access denied");
    expect(result.current.approvals).toEqual([]);
  });

  it("rejects decisions when the required agency context is missing", async () => {
    const { result } = renderHook(() => useTaskApprovalDecision(undefined));
    let response: Awaited<ReturnType<typeof result.current.decide>> | undefined;

    await act(async () => {
      response = await result.current.decide("task-1", "Approved");
    });

    expect(response?.success).toBe(false);
    expect(response?.error?.message).toBe("Agency context required");
    expect(result.current.error).toBe("Agency context required");
  });
});
