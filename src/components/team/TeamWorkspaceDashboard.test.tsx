import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TeamWorkspaceDashboard } from "./TeamWorkspaceDashboard";
import type { Team } from "./useTeam";
import { today } from "./useTeam";

const mocks = vi.hoisted(() => ({
  useTeam: vi.fn(),
  useDepartments: vi.fn(),
  useActivityEvents: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    search,
  }: {
    children: React.ReactNode;
    to: string;
    search?: { tab?: string };
  }) => <a href={`${to}?tab=${search?.tab ?? ""}`}>{children}</a>,
}));

vi.mock("./useTeam", async () => {
  const actual = await vi.importActual<typeof import("./useTeam")>("./useTeam");
  return { ...actual, useTeam: mocks.useTeam };
});

vi.mock("./useDepartments", () => ({ useDepartments: mocks.useDepartments }));
vi.mock("@/lib/activity/useActivityEvents", () => ({
  useActivityEvents: mocks.useActivityEvents,
}));
vi.mock("@/lib/activity/presenters", () => ({
  presentActivityEvent: (event: { id: string; title: string; actor_name: string; occurred_at: string }) => event,
}));

function makeTeam(availabilityError: string | null = null): Team {
  const currentDate = today();
  return {
    user: null,
    data: {
      agency: { id: "agency-1", name: "Northwind Agency", created_at: "", created_by: "user-1" },
      me: {
        id: "member-1",
        user_id: "user-1",
        agency_id: "agency-1",
        display_name: "Alex",
        email: "alex@example.com",
        role_id: "owner",
        capacity_hours: 40,
        client_ids: [],
        created_at: "",
        department: "Design",
      },
      role: { id: "owner", agency_id: "agency-1", name: "Owner", permissions: ["team.manage"], is_system: true, created_at: "" },
      roles: [],
      members: [
        { id: "member-1", user_id: "user-1", agency_id: "agency-1", display_name: "Alex", email: "alex@example.com", role_id: "owner", capacity_hours: 40, client_ids: [], created_at: "", department: "Design" },
        { id: "member-2", user_id: "user-2", agency_id: "agency-1", display_name: "Sam", email: "sam@example.com", role_id: "member", capacity_hours: 40, client_ids: [], created_at: "", department: "Support" },
      ],
      tasks: [],
      projects: [],
      milestones: [],
      notifications: [],
      leave: [
        { id: "leave-own", agency_id: "agency-1", user_id: "user-1", start_date: currentDate, end_date: currentDate, kind: "Leave", note: "", created_at: "", status: "Pending", reviewed_by: null, reviewed_at: null, review_note: null },
        { id: "leave-review", agency_id: "agency-1", user_id: "user-2", start_date: currentDate, end_date: currentDate, kind: "Leave", note: "", created_at: "", status: "Pending", reviewed_by: null, reviewed_at: null, review_note: null },
      ],
      leaveAvailability: [{ user_id: "user-2", start_date: currentDate, end_date: currentDate }],
      leaveAvailabilityError: availabilityError,
      announcements: [],
      invites: [
        { id: "active", agency_id: "agency-1", email: "pending@example.com", role_id: "member", department: "Design", token_hash: "", expires_at: new Date(Date.now() + 86400000).toISOString(), used_at: null, revoked_at: null, created_at: "", invited_by: "user-1", used_by: null },
        { id: "expired", agency_id: "agency-1", email: "expired@example.com", role_id: "member", department: "Design", token_hash: "", expires_at: new Date(Date.now() - 86400000).toISOString(), used_at: null, revoked_at: null, created_at: "", invited_by: "user-1", used_by: null },
      ],
    },
    state: "ready",
    error: null,
    reload: vi.fn(),
    can: (permission: string) => permission === "team.manage",
    nameOf: () => "Alex",
  } as unknown as Team;
}

beforeEach(() => {
  mocks.useTeam.mockReturnValue(makeTeam());
  mocks.useDepartments.mockReturnValue({
    departments: [
      { id: "design", name: "Design", memberCount: 1 },
      { id: "support", name: "Support", memberCount: 1 },
    ],
    loading: false,
    error: null,
    refresh: vi.fn(),
  });
  mocks.useActivityEvents.mockReturnValue({
    events: [{ id: "event-1", title: "Member role updated", actor_name: "Alex", occurred_at: new Date().toISOString() }],
    loaded: true,
    error: null,
  });
});

describe("TeamWorkspaceDashboard", () => {
  it("shows workspace metrics, department overview, activity and navigable shortcuts", () => {
    render(<TeamWorkspaceDashboard />);

    expect(screen.getByText(/Northwind Agency/)).toBeInTheDocument();
    expect(screen.getByText("Pending invitations")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Pending invitations/ })).toHaveTextContent("1");
    expect(screen.getByRole("link", { name: /On approved leave today/ })).toHaveTextContent("1");
    expect(screen.getByText("1 leave request to review")).toBeInTheDocument();
    expect(screen.getByText("1 of your leave request pending")).toBeInTheDocument();
    expect(screen.getByText("Member role updated")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Collaboration" })).toHaveAttribute(
      "href",
      "/team-workspace?tab=collaboration",
    );
  });

  it("does not present unavailable approved leave as zero", () => {
    mocks.useTeam.mockReturnValue(makeTeam("permission denied"));
    render(<TeamWorkspaceDashboard />);

    expect(screen.getByText("permission denied")).toBeInTheDocument();
    expect(screen.queryByText("On approved leave today")).toBeInTheDocument();
  });

  it("does not present departments as zero when the backend query fails", () => {
    mocks.useDepartments.mockReturnValue({
      departments: [],
      loading: false,
      error: "Could not find the table 'public.agency_departments' in the schema cache",
      refresh: vi.fn(),
    });
    render(<TeamWorkspaceDashboard />);

    const departmentsMetric = screen.getByRole("link", { name: /Departments Unavailable/ });
    expect(departmentsMetric).toBeInTheDocument();
    expect(departmentsMetric).not.toHaveTextContent("0");
    expect(screen.getByText(/Could not find the table 'public\.agency_departments'/)).toBeInTheDocument();
    expect(screen.queryByText("No departments yet.")).not.toBeInTheDocument();
  });
});
