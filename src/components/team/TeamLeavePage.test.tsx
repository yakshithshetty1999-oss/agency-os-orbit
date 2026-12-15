import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { TeamLeavePage } from "./TeamLeavePage";
import type { Team, TeamData } from "./useTeam";
import type { TLeaveWorkflow } from "@/lib/team/leave";

const mockOrder = vi.fn();
const mockEq = vi.fn();
const mockSelect = vi.fn();
const mockInsert = vi.fn();
const mockFrom = vi.fn();
const mockRpc = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    get from() {
      return mockFrom;
    },
    get rpc() {
      return mockRpc;
    },
  },
}));

vi.mock("sonner", () => ({
  toast: {
    get success() {
      return mockToastSuccess;
    },
    get error() {
      return mockToastError;
    },
  },
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    ...rest
  }: { children: ReactNode; to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));

const MOCK_MEMBERS: TeamData["members"] = [
  {
    id: "member-1",
    user_id: "user-1",
    agency_id: "agency-1",
    display_name: "Yakshith Shetty",
    email: "yakshith@northwind.agency",
    role_id: "role-1",
    capacity_hours: 40,
    client_ids: [],
    created_at: "2026-01-01T00:00:00Z",
    department: "Management",
  },
  {
    id: "member-2",
    user_id: "user-2",
    agency_id: "agency-1",
    display_name: "Priya Nair",
    email: "priya@northwind.agency",
    role_id: "role-2",
    capacity_hours: 40,
    client_ids: [],
    created_at: "2026-01-01T00:00:00Z",
    department: "Marketing",
  },
  {
    id: "member-3",
    user_id: "user-3",
    agency_id: "agency-1",
    display_name: "Arjun Rao",
    email: "arjun@northwind.agency",
    role_id: "role-3",
    capacity_hours: 40,
    client_ids: [],
    created_at: "2026-01-01T00:00:00Z",
    department: "Account Management",
  },
];

const MOCK_ROLE: TeamData["role"] = {
  id: "role-1",
  agency_id: "agency-1",
  name: "Agency Owner",
  permissions: ["team.manage", "tasks.view_all"],
  is_system: true,
  created_at: "2026-01-01T00:00:00Z",
};

const MOCK_USER: NonNullable<Team["user"]> = {
  id: "user-1",
  email: "yakshith@northwind.agency",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: "2026-01-01T00:00:00Z",
};

const MOCK_TEAM_DATA: TeamData = {
  agency: {
    id: "agency-1",
    name: "Northwind Agency",
    created_at: "2026-01-01T00:00:00Z",
    created_by: "user-1",
  },
  me: MOCK_MEMBERS[0]!,
  role: MOCK_ROLE,
  roles: [MOCK_ROLE],
  members: MOCK_MEMBERS,
  tasks: [],
  projects: [],
  milestones: [],
  notifications: [],
  leave: [],
  leaveAvailability: [
    { user_id: "user-2", start_date: "2026-11-20", end_date: "2026-11-22" },
    { user_id: "user-2", start_date: "2026-11-21", end_date: "2026-11-21" },
    { user_id: "user-3", start_date: "2026-11-25", end_date: "2026-11-26" },
  ],
  announcements: [],
  invites: [],
};

const baseLeave: TLeaveWorkflow = {
  id: "leave-1",
  agency_id: "agency-1",
  user_id: "user-1",
  start_date: "2026-11-20",
  end_date: "2026-11-22",
  kind: "Vacation",
  note: "My vacation",
  created_at: "2026-11-01T00:00:00Z",
  status: "Pending",
  reviewed_by: null,
  reviewed_at: null,
  review_note: null,
};

const ownPending: TLeaveWorkflow = { ...baseLeave };

const otherPending: TLeaveWorkflow = {
  ...baseLeave,
  id: "leave-2",
  user_id: "user-2",
  kind: "Personal",
  note: "Their vacation",
};

const otherApproved: TLeaveWorkflow = {
  ...baseLeave,
  id: "leave-3",
  user_id: "user-3",
  kind: "Sick",
  note: "Private medical note",
  status: "Approved",
  reviewed_by: "user-2",
  reviewed_at: "2026-11-02T10:00:00Z",
  review_note: "Approved by manager",
};

let mockTeamValue: Team;
let leaveRows: TLeaveWorkflow[] = [];
let leaveQueryError: { message: string } | null = null;

function createTeam(): Team {
  return {
    user: MOCK_USER,
    data: MOCK_TEAM_DATA,
    state: "ready",
    error: null,
    can: (permission: string) => permission === "team.manage",
    nameOf: (userId: string | null | undefined) =>
      MOCK_MEMBERS.find((member) => member.user_id === userId)?.display_name ??
      (userId ? "Former member" : "Unassigned"),
    reload: vi.fn().mockResolvedValue(undefined),
  };
}

vi.mock("./useTeam", () => ({
  today: () => "2026-11-20",
  useTeam: () => mockTeamValue,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mockTeamValue = createTeam();
  leaveRows = [ownPending, otherPending, otherApproved];
  leaveQueryError = null;

  mockFrom.mockImplementation((table: string) => {
    if (table === "team_leave") return { select: mockSelect, insert: mockInsert };
    return {};
  });
  mockSelect.mockImplementation(() => ({ eq: mockEq }));
  mockEq.mockImplementation(() => ({ order: mockOrder }));
  mockOrder.mockImplementation(() =>
    Promise.resolve({ data: leaveQueryError ? null : leaveRows, error: leaveQueryError }),
  );
  mockInsert.mockResolvedValue({ error: null });
  mockRpc.mockResolvedValue({ data: "leave-2", error: null });
});

describe("TeamLeavePage", () => {
  it("shows only the signed-in employee's requests in My Leave Requests", async () => {
    render(<TeamLeavePage />);

    const heading = await screen.findByText("My Leave Requests");
    const panel = heading.closest("section");
    expect(panel).not.toBeNull();

    await waitFor(() => expect(within(panel!).getByText(/My vacation/)).toBeInTheDocument());
    expect(within(panel!).queryByText(/Their vacation/)).not.toBeInTheDocument();
    expect(within(panel!).queryByText(/Private medical note/)).not.toBeInTheDocument();
  });

  it("shows managers pending requests from other people only", async () => {
    render(<TeamLeavePage />);

    const heading = await screen.findByText(/Manager review/);
    const panel = heading.closest("section");
    expect(panel).not.toBeNull();

    await waitFor(() => expect(within(panel!).getByText("Priya Nair")).toBeInTheDocument());
    expect(within(panel!).getByText(/Their vacation/)).toBeInTheDocument();
    expect(within(panel!).queryByText(/My vacation/)).not.toBeInTheDocument();
    expect(within(panel!).queryByText(/Private medical note/)).not.toBeInTheDocument();

    // The manager's own pending request and the already-approved request are not reviewable.
    expect(
      within(panel!).getAllByRole("button", { name: /Approve leave for/ }),
    ).toHaveLength(1);
    expect(
      within(panel!).getAllByRole("button", { name: /Reject leave for/ }),
    ).toHaveLength(1);
  });

  it("sends a decision with the optional note through the secure RPC", async () => {
    render(<TeamLeavePage />);

    const heading = await screen.findByText(/Manager review/);
    const panel = heading.closest("section");
    expect(panel).not.toBeNull();

    fireEvent.change(within(panel!).getByLabelText("Review note for Priya Nair"), {
      target: { value: "Enjoy the time off" },
    });
    fireEvent.click(
      within(panel!).getByRole("button", { name: "Approve leave for Priya Nair" }),
    );

    await waitFor(() =>
      expect(mockRpc).toHaveBeenCalledWith("review_team_leave_request", {
        _leave_id: "leave-2",
        _status: "Approved",
        _review_note: "Enjoy the time off",
      }),
    );
    await waitFor(() => expect(mockTeamValue.reload).toHaveBeenCalled());
    expect(mockToastSuccess).toHaveBeenCalledWith("Leave request approved.");
  });

  it("counts unique approved members today without exposing private details", async () => {
    render(<TeamLeavePage />);

    const heading = await screen.findByText("Team availability today");
    const panel = heading.closest("section");
    expect(panel).not.toBeNull();

    expect(within(panel!).getByText("1 team member on approved leave")).toBeInTheDocument();
    expect(within(panel!).getByText(/Priya Nair/)).toBeInTheDocument();
    expect(within(panel!).queryByText(/Sick/)).not.toBeInTheDocument();
    expect(within(panel!).queryByText(/Private medical note/)).not.toBeInTheDocument();
  });

  it("allows future start dates in the calendar and constrains the end date", async () => {
    render(<TeamLeavePage />);

    await screen.findByText("My Leave Requests");
    fireEvent.click(screen.getByRole("button", { name: /New leave request/ }));

    const dialog = await screen.findByRole("dialog");
    const startDate = within(dialog).getByLabelText("Start date") as HTMLInputElement;
    const endDate = within(dialog).getByLabelText("End date") as HTMLInputElement;

    expect(startDate).not.toHaveAttribute("max");
    fireEvent.change(startDate, { target: { value: "2026-12-01" } });
    expect(startDate.value).toBe("2026-12-01");
    expect(endDate).toHaveAttribute("min", "2026-12-01");

    fireEvent.change(endDate, { target: { value: "2026-12-03" } });
    expect(endDate.value).toBe("2026-12-03");
  });

  it("rejects an end date before the start date", async () => {
    render(<TeamLeavePage />);

    await screen.findByText("My Leave Requests");
    fireEvent.click(screen.getByRole("button", { name: /New leave request/ }));

    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Start date"), {
      target: { value: "2026-12-03" },
    });
    fireEvent.change(within(dialog).getByLabelText("End date"), {
      target: { value: "2026-12-01" },
    });
    fireEvent.submit(dialog.querySelector("form")!);

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "End date must be on or after the start date.",
    );
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("accepts manually entered future dates and submits without a client status", async () => {
    render(<TeamLeavePage />);

    await screen.findByText("My Leave Requests");
    fireEvent.click(screen.getByRole("button", { name: /New leave request/ }));

    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Start date"), {
      target: { value: "2026-12-01" },
    });
    fireEvent.change(within(dialog).getByLabelText("End date"), {
      target: { value: "2026-12-03" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Reason\/note/), {
      target: { value: "Family trip" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Submit request/ }));

    await waitFor(() => expect(mockInsert).toHaveBeenCalledTimes(1));
    const payload = mockInsert.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(payload).toMatchObject({
      agency_id: "agency-1",
      user_id: "user-1",
      start_date: "2026-12-01",
      end_date: "2026-12-03",
      kind: "Leave",
      note: "Family trip",
    });
    expect(payload).not.toHaveProperty("status");
    expect(payload).not.toHaveProperty("reviewed_by");
    expect(payload).not.toHaveProperty("reviewed_at");
    expect(payload).not.toHaveProperty("review_note");
    await waitFor(() => expect(mockTeamValue.reload).toHaveBeenCalled());
  });

  it("shows a loading state while the request list is being fetched", async () => {
    mockOrder.mockImplementationOnce(() => new Promise(() => undefined));
    render(<TeamLeavePage />);

    expect(screen.getByText(/Loading your leave requests/)).toBeInTheDocument();
  });

  it("shows the empty state and opens the first-request form", async () => {
    leaveRows = [];
    render(<TeamLeavePage />);

    expect(await screen.findByText("You have no leave requests yet.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Submit your first request" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("shows everyone as available when there is no approved availability", async () => {
    mockTeamValue = {
      ...createTeam(),
      data: { ...MOCK_TEAM_DATA, leaveAvailability: [] },
    };
    render(<TeamLeavePage />);

    const heading = await screen.findByText("Team availability today");
    const panel = heading.closest("section");
    expect(panel).not.toBeNull();
    expect(within(panel!).getByText("Everyone is available today.")).toBeInTheDocument();
  });

  it("shows a load error and a working retry action", async () => {
    leaveQueryError = { message: "permission denied for table team_leave" };
    render(<TeamLeavePage />);

    expect(
      await screen.findByText(/permission denied for table team_leave/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
