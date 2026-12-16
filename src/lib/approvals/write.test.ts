import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  updateMarketingInsight,
  updateMarketingReport,
  updateTaskApproval,
} from "./write";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: vi.fn() },
}));

import { supabase } from "@/integrations/supabase/client";

describe("approvals/write", () => {
  const mockFrom = vi.mocked(supabase.from);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects invalid decision values before contacting the database", async () => {
    const result = await updateTaskApproval("agency-1", "task-1", {
      approval_status: "Invalid" as "Approved",
    });

    expect(result.success).toBe(false);
    expect(result.error?.message).toContain("Invalid approval_status");
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("updates a task within the agency scope", async () => {
    const updated = { id: "task-1", approval_status: "Approved" };
    const chain = {
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: updated, error: null }),
    };
    mockFrom.mockReturnValue(chain as unknown as ReturnType<typeof supabase.from>);

    const result = await updateTaskApproval("agency-1", "task-1", {
      approval_status: "Approved",
      status: "Approved",
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
    expect(mockFrom).toHaveBeenCalledWith("team_tasks");
    expect(chain.eq).toHaveBeenCalledWith("agency_id", "agency-1");
    expect(chain.eq).toHaveBeenCalledWith("id", "task-1");
    expect(chain.update).toHaveBeenCalledWith(
      expect.objectContaining({ approval_status: "Approved", status: "Approved" }),
    );
  });

  it("reports policy denials and does not treat them as successful decisions", async () => {
    const chain = {
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      maybeSingle: vi
        .fn()
        .mockResolvedValue({
          data: null,
          error: { code: "42501", message: "row-level security policy violation" },
        }),
    };
    mockFrom.mockReturnValue(chain as unknown as ReturnType<typeof supabase.from>);

    const result = await updateTaskApproval("agency-1", "task-1", {
      approval_status: "Rejected",
    });

    expect(result.success).toBe(false);
    expect(result.rlsBlocked).toBe(true);
    expect(result.error?.message).toContain("row-level security");
  });

  it("reports a missing update result instead of claiming success", async () => {
    const chain = {
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    };
    mockFrom.mockReturnValue(chain as unknown as ReturnType<typeof supabase.from>);

    const result = await updateTaskApproval("agency-1", "task-1", {
      approval_status: "Approved",
    });

    expect(result.success).toBe(false);
    expect(result.error?.message).toContain("No matching task approval");
  });

  it("updates marketing insights through their existing workflow", async () => {
    const updated = { id: "insight-1", status: "Revision Required" };
    const chain = {
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: updated, error: null }),
    };
    mockFrom.mockReturnValue(chain as unknown as ReturnType<typeof supabase.from>);

    const result = await updateMarketingInsight("agency-1", "insight-1", {
      status: "Revision Required",
      feedback: "Add supporting evidence",
    });

    expect(result.success).toBe(true);
    expect(mockFrom).toHaveBeenCalledWith("marketing_insights");
    expect(chain.eq).toHaveBeenCalledWith("agency_id", "agency-1");
    expect(chain.eq).toHaveBeenCalledWith("id", "insight-1");
    expect(chain.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: "Revision Required", feedback: "Add supporting evidence" }),
    );
  });

  it("updates marketing reports through their existing workflow", async () => {
    const updated = { id: "report-1", status: "Approved" };
    const chain = {
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: updated, error: null }),
    };
    mockFrom.mockReturnValue(chain as unknown as ReturnType<typeof supabase.from>);

    const result = await updateMarketingReport("agency-1", "report-1", {
      status: "Approved",
      feedback: "",
    });

    expect(result.success).toBe(true);
    expect(mockFrom).toHaveBeenCalledWith("marketing_report_submissions");
    expect(chain.eq).toHaveBeenCalledWith("agency_id", "agency-1");
    expect(chain.eq).toHaveBeenCalledWith("id", "report-1");
    expect(chain.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: "Approved", feedback: "" }),
    );
  });
});
