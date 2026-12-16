import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchMarketingInsights, fetchMarketingReports, fetchTaskApprovals } from "./read";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: vi.fn() },
}));

import { supabase } from "@/integrations/supabase/client";

describe("approvals/read", () => {
  const mockFrom = vi.mocked(supabase.from);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("scopes task approvals to the agency and the supported pending statuses", async () => {
    const result = { data: [], error: null };
    const chain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      then: (resolve: (value: typeof result) => unknown, reject?: (reason: unknown) => unknown) =>
        Promise.resolve(result).then(resolve, reject),
    };
    mockFrom.mockReturnValue(chain as unknown as ReturnType<typeof supabase.from>);

    const response = await fetchTaskApprovals("agency-1");

    expect(response).toEqual({ data: [], error: null });
    expect(mockFrom).toHaveBeenCalledWith("team_tasks");
    expect(chain.eq).toHaveBeenCalledWith("agency_id", "agency-1");
    expect(chain.in).toHaveBeenCalledWith("approval_status", [
      "Pending",
      "Approved",
      "Rejected",
      "Changes requested",
    ]);
  });

  it("returns database errors without hiding them", async () => {
    const result = { data: null, error: { message: "permission denied" } };
    const chain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      then: (resolve: (value: typeof result) => unknown, reject?: (reason: unknown) => unknown) =>
        Promise.resolve(result).then(resolve, reject),
    };
    mockFrom.mockReturnValue(chain as unknown as ReturnType<typeof supabase.from>);

    const response = await fetchTaskApprovals("agency-1");

    expect(response.data).toBeNull();
    expect(response.error?.message).toBe("permission denied");
  });

  it("reads marketing insights from the existing supported source", async () => {
    const result = { data: [], error: null };
    const chain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      then: (resolve: (value: typeof result) => unknown, reject?: (reason: unknown) => unknown) =>
        Promise.resolve(result).then(resolve, reject),
    };
    mockFrom.mockReturnValue(chain as unknown as ReturnType<typeof supabase.from>);

    const response = await fetchMarketingInsights("agency-1", {
      clientId: "client-1",
      status: "Submitted",
    });

    expect(response).toEqual({ data: [], error: null });
    expect(mockFrom).toHaveBeenCalledWith("marketing_insights");
    expect(chain.eq).toHaveBeenCalledWith("agency_id", "agency-1");
    expect(chain.eq).toHaveBeenCalledWith("client_id", "client-1");
    expect(chain.eq).toHaveBeenCalledWith("status", "Submitted");
  });

  it("reads marketing reports from the existing supported source", async () => {
    const result = { data: [], error: null };
    const chain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      then: (resolve: (value: typeof result) => unknown, reject?: (reason: unknown) => unknown) =>
        Promise.resolve(result).then(resolve, reject),
    };
    mockFrom.mockReturnValue(chain as unknown as ReturnType<typeof supabase.from>);

    const response = await fetchMarketingReports("agency-1", { clientId: "client-1" });

    expect(response).toEqual({ data: [], error: null });
    expect(mockFrom).toHaveBeenCalledWith("marketing_report_submissions");
    expect(chain.eq).toHaveBeenCalledWith("agency_id", "agency-1");
    expect(chain.eq).toHaveBeenCalledWith("client_id", "client-1");
  });
});
