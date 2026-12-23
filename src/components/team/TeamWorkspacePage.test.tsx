import { render, screen } from "@testing-library/react";
import { fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { TeamRolesPanel } from "./TeamRolesPanel";
import { TeamInvitationsPanel } from "./TeamInvitationsPanel";
import { TeamWorkspacePage } from "./TeamWorkspacePage";
import type { Team } from "./useTeam";

const workspaceMocks = vi.hoisted(() => ({
  useTeam: vi.fn(),
  useSearch: vi.fn(),
  useNavigate: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    })),
  },
}));

vi.mock("@/lib/team/invitations", () => ({
  generateInvitationToken: vi.fn(() => "mock-token"),
  hashInvitationToken: vi.fn(() => Promise.resolve("mock-hash")),
  buildInvitationLink: vi.fn(() => "https://example.com/team-members?invite=mock-token"),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("@tanstack/react-router", () => ({
  useHydrated: () => true,
  useSearch: workspaceMocks.useSearch,
  useNavigate: workspaceMocks.useNavigate,
  Link: ({ children, to }: { children: ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

vi.mock("./useTeam", () => ({
  useTeam: workspaceMocks.useTeam,
  TeamProvider: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("./TeamWorkspaceDashboard", () => ({
  TeamWorkspaceDashboard: () => <div>Overview content</div>,
}));
vi.mock("./TeamMembersPage", () => ({
  TeamMembersPage: () => <div>Members content</div>,
}));
vi.mock("./DepartmentsPage", () => ({
  DepartmentsPage: () => <div>Departments content</div>,
}));
vi.mock("./TeamCollaborationPage", () => ({
  TeamCollaborationPage: () => <div>Collaboration content</div>,
}));
vi.mock("./TeamLeavePage", () => ({
  TeamLeavePage: () => <div>Leave content</div>,
}));
vi.mock("./AllLogsPage", () => ({
  AllLogsPage: () => <div>Activity logs content</div>,
}));

function makeTeam(manage = true): Team {
  return {
    user: null,
    data: {
      agency: { id: "a1", name: "Test", created_at: "", created_by: "" },
      me: {
        user_id: "u1", id: "m1", agency_id: "a1", role_id: "r1",
        display_name: "Test User", email: "test@test.com", department: "General",
        capacity_hours: 40, client_ids: [], created_at: "",
      },
      role: { id: "r1", name: "Owner", permissions: manage ? ["team.manage"] : [], is_system: true, agency_id: "a1", created_at: "" },
      roles: [{ id: "r1", name: "Designer", permissions: [], is_system: false, agency_id: "a1", created_at: "" }],
      members: [],
      tasks: [], projects: [], milestones: [], notifications: [], leave: [], announcements: [],
      invites: [],
    },
    state: "ready" as const,
    error: null,
    reload: vi.fn(),
    can: (p: string) => manage && p === "team.manage",
    nameOf: () => "",
  } as unknown as Team;
}

beforeEach(() => {
  sessionStorage.clear();
  workspaceMocks.useTeam.mockReturnValue(makeTeam());
  workspaceMocks.useSearch.mockReturnValue({});
  workspaceMocks.navigate.mockReset();
  workspaceMocks.useNavigate.mockReturnValue(workspaceMocks.navigate);
});

describe("TeamWorkspacePage regression: no coming soon placeholders", () => {
  it("8.1 — Roles tab does not show coming soon", () => {
    render(<TeamRolesPanel team={makeTeam()} />);
    expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument();
    expect(screen.getByText("Roles & permissions")).toBeInTheDocument();
  });

  it("8.2 — Invitations tab does not show coming soon", () => {
    render(<TeamInvitationsPanel team={makeTeam()} />);
    expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument();
    expect(screen.getByText("Invitee email")).toBeInTheDocument();
  });

  it("opens as the overview and exposes all workspace sections", () => {
    render(<TeamWorkspacePage />);
    expect(screen.getByText("Overview content")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Activity Logs" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Leave & Availability" })).toBeInTheDocument();
  });

  it("supports direct navigation to a section and updates the URL when selected", async () => {
    workspaceMocks.useSearch.mockReturnValue({ tab: "leave" });
    const { unmount } = render(<TeamWorkspacePage />);
    expect(screen.getByText("Leave content")).toBeInTheDocument();
    unmount();

    workspaceMocks.useSearch.mockReturnValue({});
    render(<TeamWorkspacePage />);
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Departments" }), {
      button: 0,
      ctrlKey: false,
    });

    await waitFor(() => expect(workspaceMocks.navigate).toHaveBeenCalled());
    const navigation = workspaceMocks.navigate.mock.calls.at(-1)?.[0] as {
      to: string;
      search: (previous: Record<string, unknown>) => Record<string, unknown>;
    };
    expect(navigation.to).toBe(".");
    expect(navigation.search({ department: "Design" })).toEqual({
      department: "Design",
      tab: "departments",
    });
  });
});
