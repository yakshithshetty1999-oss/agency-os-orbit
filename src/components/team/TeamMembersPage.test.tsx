import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { TeamMembersPage } from "./TeamMembersPage";

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      update: () => ({ eq: () => Promise.resolve({ error: null }) }),
      delete: () => ({ eq: () => Promise.resolve({ error: null }) }),
      insert: () => Promise.resolve({ error: null }),
    }),
  },
}));

vi.mock("@/lib/team/invitations", () => ({
  generateInvitationToken: () => "tok",
  hashInvitationToken: () => Promise.resolve("hash"),
  buildInvitationLink: () => "http://example.com/invite/tok",
  invitationTokenFromSearch: () => null,
  PENDING_INVITATION_KEY: "pending_invite",
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("@/lib/demo/store", () => ({
  useDemo: (sel: (s: { clients: unknown[] }) => unknown) => sel({ clients: [] }),
}));

vi.mock("./useTeam", () => ({ useTeam: vi.fn() }));
import { useTeam } from "./useTeam";

// ── Fixture ───────────────────────────────────────────────────────────────────

function makeTeamData(manage: boolean) {
  return {
    user: { id: "u1", app_metadata: {}, user_metadata: {}, aud: "authenticated", created_at: "" },
    data: {
      agency: { id: "a1", name: "Test Agency", created_at: "", created_by: "u1" },
      me: {
        user_id: "u1",
        display_name: "Me",
        email: "me@test.com",
        department: "Eng",
        role_id: "r1",
        capacity_hours: 40,
        client_ids: [],
        id: "m1",
        agency_id: "a1",
      },
      role: {
        permissions: manage ? ["team.manage"] : [],
        id: "r1",
        name: "Owner",
        is_system: true,
        agency_id: "a1",
        created_at: "",
      },
      roles: [
        {
          id: "r1",
          name: "Designer",
          permissions: [],
          is_system: false,
          agency_id: "a1",
          created_at: "",
        },
      ],
      members: [
        {
          id: "m1",
          user_id: "u1",
          display_name: "Me",
          email: "me@test.com",
          department: "Eng",
          role_id: "r1",
          capacity_hours: 40,
          client_ids: [],
          agency_id: "a1",
        },
      ],
      tasks: [],
      projects: [],
      milestones: [],
      notifications: [],
      leave: [],
      announcements: [],
      invites: [],
    },
    state: "ready" as const,
    error: null,
    reload: vi.fn(),
    can: (p: string) => manage && p === "team.manage",
    nameOf: () => "Me",
  };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("TeamMembersPage", () => {
  describe("manager view (manage=true)", () => {
    it("shows the Invite a teammate panel", () => {
      vi.mocked(useTeam).mockReturnValue(makeTeamData(true) as unknown as ReturnType<typeof useTeam>);
      render(<TeamMembersPage search={{}} />);
      expect(screen.getByText("Invitations")).toBeInTheDocument();
    });

    it("shows the Roles & permissions panel", () => {
      vi.mocked(useTeam).mockReturnValue(makeTeamData(true) as unknown as ReturnType<typeof useTeam>);
      render(<TeamMembersPage search={{}} />);
      expect(screen.getByText("Roles & permissions")).toBeInTheDocument();
    });
  });

  describe("non-manager view (manage=false)", () => {
    it("does not show Invite a teammate panel", () => {
      vi.mocked(useTeam).mockReturnValue(makeTeamData(false) as unknown as ReturnType<typeof useTeam>);
      render(<TeamMembersPage search={{}} />);
      expect(screen.queryByText("Invite a teammate")).not.toBeInTheDocument();
    });

    it("does not show New custom role button", () => {
      vi.mocked(useTeam).mockReturnValue(makeTeamData(false) as unknown as ReturnType<typeof useTeam>);
      render(<TeamMembersPage search={{}} />);
      expect(screen.queryByRole("button", { name: /new custom role/i })).not.toBeInTheDocument();
    });

    it("does not show Edit role controls", () => {
      vi.mocked(useTeam).mockReturnValue(makeTeamData(false) as unknown as ReturnType<typeof useTeam>);
      render(<TeamMembersPage search={{}} />);
      expect(screen.queryByRole("button", { name: /edit/i })).not.toBeInTheDocument();
    });
  });
});
