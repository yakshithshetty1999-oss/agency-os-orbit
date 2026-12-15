import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { TeamInvitationsPanel } from "./TeamInvitationsPanel";
import type { Tables } from "@/integrations/supabase/types";
import type { Team } from "./useTeam";

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------

vi.mock("@/integrations/supabase/client", () => {
  const insertMock = vi.fn();
  const updateMock = vi.fn();
  const deleteMock = vi.fn();

  // Each `.from()` returns a builder; chained calls return the same builder.
  const builder = {
    insert: insertMock,
    update: updateMock,
    delete: deleteMock,
    eq: vi.fn(),
  };
  // Make every builder method return itself so chains like .update({}).eq() work.
  builder.eq.mockReturnValue(builder);
  builder.insert.mockReturnValue(builder);
  builder.update.mockReturnValue(builder);
  builder.delete.mockReturnValue(builder);

  return {
    supabase: {
      from: vi.fn().mockReturnValue(builder),
      rpc: vi.fn().mockResolvedValue({ data: "inv-1", error: null }),
    },
  };
});

vi.mock("@/lib/team/invitations", () => ({
  generateInvitationToken: vi.fn(() => "tok"),
  hashInvitationToken: vi.fn(async () => "hashed"),
  buildInvitationLink: vi.fn(() => "http://link"),
  invitationStatus: (invite: { revoked_at: string | null; used_at: string | null; expires_at: string }) => {
    if (invite.used_at) return "Accepted";
    if (invite.revoked_at) return "Revoked";
    return Date.parse(invite.expires_at) > Date.now() ? "Pending" : "Expired";
  },
  invitationTokenFromSearch: vi.fn(() => null),
  PENDING_INVITATION_KEY: "agency-os.pending-invitation",
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeTeam(
  manage: boolean,
  roles: Array<{ id: string; name: string }> = [],
  invites: Array<Partial<Tables<"agency_invites">>> = [],
): Team {
  return {
    user: null,
    data: {
      agency: { id: "agency-1", name: "Test" } as Tables<"agencies">,
      me: { user_id: "u1" } as Tables<"agency_members">,
      role: { permissions: manage ? ["team.manage"] : [] } as Tables<"agency_roles">,
      roles: (
        roles.length
          ? roles.map((r) => ({
              id: r.id,
              name: r.name,
              permissions: [],
              is_system: false,
              agency_id: "agency-1",
              created_at: "",
            }))
          : [
              {
                id: "r1",
                name: "Designer",
                permissions: [],
                is_system: false,
                agency_id: "agency-1",
                created_at: "",
              },
            ]
      ) as Tables<"agency_roles">[],
      members: [],
      tasks: [],
      projects: [],
      milestones: [],
      notifications: [],
      leave: [],
      announcements: [],
      invites: invites.map((i) => ({
        id: i.id ?? "inv-1",
        email: i.email ?? "a@b.com",
        role_id: i.role_id ?? "r1",
        agency_id: "agency-1",
        token_hash: "hash",
        department: "General",
        expires_at: i.expires_at ?? new Date(Date.now() + 86400000).toISOString(),
        used_at: i.used_at ?? null,
        revoked_at: i.revoked_at ?? null,
        created_at: "",
        invited_by: "",
        used_by: null,
      })) as Tables<"agency_invites">[],
    },
    state: "ready" as const,
    error: null,
    reload: vi.fn(),
    can: (p: string) => manage && p === "team.manage",
    nameOf: () => "",
  };
}

// ---------------------------------------------------------------------------
// Imports used in assertions
// ---------------------------------------------------------------------------
import { supabase } from "@/integrations/supabase/client";
import { generateInvitationToken, hashInvitationToken } from "@/lib/team/invitations";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks();
});

describe("TeamInvitationsPanel", () => {
  // 7.1 — form visibility
  describe("7.1 form visibility", () => {
    it("shows an email input for a manager", () => {
      render(<TeamInvitationsPanel team={makeTeam(true)} />);
      expect(screen.getByPlaceholderText("name@agency.com")).toBeInTheDocument();
    });

    it("hides the email input for a non-manager", () => {
      render(<TeamInvitationsPanel team={makeTeam(false)} />);
      expect(screen.queryByPlaceholderText("name@agency.com")).not.toBeInTheDocument();
    });
  });

  // 7.2 — submit stores token_hash, not raw token
  describe("7.2 submit calls insert with token_hash", () => {
    it("inserts with the hashed token, not the raw token", async () => {
      vi.mocked(generateInvitationToken).mockReturnValue("tok");
      vi.mocked(hashInvitationToken).mockResolvedValue("hashed");

      // Make insert resolve successfully
      const insertMock = vi.fn().mockResolvedValue({ data: null, error: null });
      vi.mocked(supabase.from).mockReturnValue({
        insert: insertMock,
        update: vi.fn(),
        delete: vi.fn(),
        eq: vi.fn(),
      } as ReturnType<typeof supabase.from>);

      // Mock clipboard write to succeed
      Object.defineProperty(navigator, "clipboard", {
        writable: true,
        value: { writeText: vi.fn().mockResolvedValue(undefined) },
      });

      render(<TeamInvitationsPanel team={makeTeam(true)} />);

      const emailInput = screen.getByPlaceholderText("name@agency.com");
      fireEvent.change(emailInput, { target: { value: "test@example.com" } });
      fireEvent.submit(emailInput.closest("form")!);

      await waitFor(() => {
        expect(insertMock).toHaveBeenCalledWith(
          expect.objectContaining({ token_hash: "hashed" }),
        );
      });

      // Confirm raw token was NOT stored
      const callArg = insertMock.mock.calls[0]![0] as Record<string, unknown>;
      expect(callArg).not.toHaveProperty("token", "tok");
    });
  });

  // 7.3 — revoke uses update, not delete
  describe("7.3 revoke uses update not delete", () => {
    it("calls .update with revoked_at and does NOT call .delete", async () => {
      window.confirm = vi.fn(() => true);

      const eqMock = vi.fn().mockResolvedValue({ error: null });
      const updateMock = vi.fn().mockReturnValue({ eq: eqMock });
      const deleteMock = vi.fn();

      vi.mocked(supabase.from).mockReturnValue({
        insert: vi.fn(),
        update: updateMock,
        delete: deleteMock,
        eq: vi.fn(),
      } as ReturnType<typeof supabase.from>);

      render(<TeamInvitationsPanel team={makeTeam(true, [], [{ id: "inv-1", email: "a@b.com", role_id: "r1" }])} />);

      const revokeBtn = screen.getByRole("button", { name: /revoke/i });
      fireEvent.click(revokeBtn);

      await waitFor(() => {
        expect(updateMock).toHaveBeenCalledWith(
          expect.objectContaining({ revoked_at: expect.any(String) }),
        );
      });

      expect(deleteMock).not.toHaveBeenCalled();
    });
  });

  // 7.4 — revoked invite shows label, no button
  describe("7.4 revoked invite shows label and no revoke button", () => {
    it('shows "Revoked" text and no revoke button when revoked_at is set', () => {
      const revokedAt = new Date(Date.now() - 86400000).toISOString();
      render(
        <TeamInvitationsPanel
          team={makeTeam(true, [], [{ id: "inv-1", email: "a@b.com", revoked_at: revokedAt }])}
        />,
      );

      expect(screen.getByText("Revoked")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /revoke/i })).not.toBeInTheDocument();
    });
  });

  // 7.5 — clipboard failure: invite still saved and error toast shown
  describe("7.5 clipboard failure: invite still saved", () => {
    it("saves the invite and shows a toast.error when clipboard write throws", async () => {
      vi.mocked(generateInvitationToken).mockReturnValue("tok");
      vi.mocked(hashInvitationToken).mockResolvedValue("hashed");

      const insertMock = vi.fn().mockResolvedValue({ data: null, error: null });
      vi.mocked(supabase.from).mockReturnValue({
        insert: insertMock,
        update: vi.fn(),
        delete: vi.fn(),
        eq: vi.fn(),
      } as ReturnType<typeof supabase.from>);

      // Clipboard throws
      Object.defineProperty(navigator, "clipboard", {
        writable: true,
        value: { writeText: vi.fn().mockRejectedValue(new Error("clipboard denied")) },
      });

      render(<TeamInvitationsPanel team={makeTeam(true)} />);

      const emailInput = screen.getByPlaceholderText("name@agency.com");
      fireEvent.change(emailInput, { target: { value: "clip@example.com" } });
      fireEvent.submit(emailInput.closest("form")!);

      await waitFor(() => {
        expect(insertMock).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(vi.mocked(toast.error)).toHaveBeenCalled();
      });
    });

    it("shows all lifecycle states and reissues inactive invitations through the RPC", async () => {
      const rpc = vi.mocked(supabase.rpc);
      const team = makeTeam(true, [], [
        { id: "revoked", email: "revoked@example.com", revoked_at: new Date().toISOString() },
        { id: "expired", email: "expired@example.com", expires_at: new Date(Date.now() - 1000).toISOString() },
        { id: "accepted", email: "accepted@example.com", used_at: new Date().toISOString() },
      ]);

      render(<TeamInvitationsPanel team={team} />);

      expect(screen.getByText("Revoked")).toBeInTheDocument();
      expect(screen.getByText("Expired")).toBeInTheDocument();
      expect(screen.getByText("Accepted")).toBeInTheDocument();
      fireEvent.click(screen.getAllByRole("button", { name: "Reissue" })[0]!);

      await waitFor(() => {
        expect(rpc).toHaveBeenCalledWith("reinvite_team_member", {
          _invite_id: "revoked",
          _new_token: expect.any(String),
          _new_expires_at: expect.any(String),
        });
      });
      expect(await screen.findByLabelText("Invitation link")).toHaveValue("http://link");
    });
  });
});
