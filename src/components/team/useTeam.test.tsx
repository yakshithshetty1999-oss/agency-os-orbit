import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useTeam } from "./useTeam";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  session: {
    user: { id: "user-1", email: "member@example.com" },
    loading: false,
  },
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from, rpc: mocks.rpc },
}));

vi.mock("@/components/agency-assistant/useAgencyAI", () => ({
  useSessionUser: () => mocks.session,
}));

type QueryResult = {
  data: unknown;
  error: { code?: string; message: string } | null;
};

function makeQuery(result: QueryResult) {
  const query = {
    select: () => query,
    eq: () => query,
    order: () => query,
    limit: () => query,
    maybeSingle: async () => result,
    single: async () => result,
    then: (
      onfulfilled?: (value: QueryResult) => unknown,
      onrejected?: (reason: unknown) => unknown,
    ) => Promise.resolve(result).then(onfulfilled, onrejected),
  };
  return query;
}

const member = {
  id: "member-row-1",
  user_id: "user-1",
  agency_id: "agency-1",
  role_id: "role-1",
  display_name: "Alex",
  email: "member@example.com",
  department: "Design",
  capacity_hours: 40,
  client_ids: [],
  created_at: "2026-01-01T00:00:00.000Z",
};

const agency = {
  id: "agency-1",
  name: "Example Agency",
  created_at: "2026-01-01T00:00:00.000Z",
  created_by: "user-1",
};

const role = {
  id: "role-1",
  agency_id: "agency-1",
  name: "Agency Owner",
  permissions: ["team.manage"],
  is_system: true,
  created_at: "2026-01-01T00:00:00.000Z",
};

function configureQueries(availabilityResult: QueryResult) {
  let memberQueryCount = 0;
  mocks.from.mockImplementation((table: string) => {
    if (table === "agency_members") {
      memberQueryCount += 1;
      return makeQuery({
        data: memberQueryCount === 1 ? member : [member],
        error: null,
      });
    }

    const data =
      table === "agencies" ? agency : table === "agency_roles" ? [role] : [];
    return makeQuery({ data, error: null });
  });
  mocks.rpc.mockImplementation((name: string) =>
    Promise.resolve(
      name === "get_team_leave_availability"
        ? availabilityResult
        : { data: null, error: null },
    ),
  );
}

async function loadTeam(availabilityResult: QueryResult) {
  configureQueries(availabilityResult);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const hook = renderHook(() => useTeam(), {
    wrapper: ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children),
  });
  await waitFor(() => expect(hook.result.current.state).toBe("ready"));
  return hook.result.current;
}

describe("useTeam approved leave availability", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("preserves approved availability rows returned by the RPC", async () => {
    const records = [
      { user_id: "user-2", start_date: "2026-12-20", end_date: "2026-12-22" },
    ];

    const team = await loadTeam({ data: records, error: null });

    expect(mocks.rpc).toHaveBeenCalledWith("get_team_leave_availability", {
      _agency_id: "agency-1",
    });
    expect(team.data?.leaveAvailability).toEqual(records);
    expect(team.data?.leaveAvailabilityError).toBeNull();
  });

  it("represents a successful RPC with no approved leave as an empty list", async () => {
    const team = await loadTeam({ data: [], error: null });

    expect(team.data?.leaveAvailability).toEqual([]);
    expect(team.data?.leaveAvailabilityError).toBeNull();
  });

  it("keeps availability unavailable and reports the missing migration error", async () => {
    const team = await loadTeam({
      data: null,
      error: { code: "PGRST202", message: "function not found" },
    });

    expect(team.data?.leaveAvailability).toBeUndefined();
    expect(team.data?.leaveAvailabilityError).toBe(
      "Approved team availability requires the leave workflow migration (0032) to be applied in Lovable Cloud.",
    );
  });

  it("surfaces other RPC failures without treating them as empty availability", async () => {
    const team = await loadTeam({
      data: null,
      error: { code: "42501", message: "permission denied" },
    });

    expect(team.data?.leaveAvailability).toBeUndefined();
    expect(team.data?.leaveAvailabilityError).toBe("permission denied");
  });
});


describe("team cache", () => {
  it("opens a second page without repeating the requests and forces fresh data after a save", async () => {
    configureQueries({ data: [], error: null });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const first = renderHook(() => useTeam(), { wrapper });
    await waitFor(() => expect(first.result.current.state).toBe("ready"));
    const calls = mocks.from.mock.calls.length;
    first.unmount();
    const second = renderHook(() => useTeam(), { wrapper });
    await waitFor(() => expect(second.result.current.state).toBe("ready"));
    expect(mocks.from.mock.calls.length).toBe(calls);
    configureQueries({ data: [], error: null });
    await act(async () => { await second.result.current.reload(); });
    expect(mocks.from.mock.calls.length).toBeGreaterThan(calls);
    second.unmount();
  });
});
