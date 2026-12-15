import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { TeamRolesPanel, type TeamRoleContext } from "./TeamRolesPanel";
import type { TRole } from "./useTeam";

// Mock supabase client
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(),
  },
}));

// Mock sonner toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

function makeTeam(manage: boolean, roles: Partial<TRole>[] = []): TeamRoleContext {
  return {
    data: {
      agency: { id: "agency-1" },
      roles: roles.map((r, i) => ({
        id: r.id ?? `role-${i}`,
        name: r.name ?? `Role ${i}`,
        permissions: r.permissions ?? [],
        is_system: r.is_system ?? false,
        agency_id: "agency-1",
        created_at: "",
      })),
    },
    reload: vi.fn(),
    can: (p: string) => manage && p === "team.manage",
  };
}

describe("TeamRolesPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // 6.1 — renders role names list
  it("6.1 renders all role names in the list", () => {
    const team = makeTeam(true, [
      { id: "role-a", name: "Designer" },
      { id: "role-b", name: "Developer" },
    ]);

    render(<TeamRolesPanel team={team} />);

    expect(screen.getByText("Designer")).toBeInTheDocument();
    expect(screen.getByText("Developer")).toBeInTheDocument();
  });

  // 6.2 — system role shows "built-in" and no Edit/Delete buttons
  it("6.2 system role shows built-in label and no Edit or Delete buttons", () => {
    const team = makeTeam(true, [
      { id: "role-sys", name: "Admin", is_system: true },
    ]);

    render(<TeamRolesPanel team={team} />);

    expect(screen.getByText("built-in")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /delete/i })).not.toBeInTheDocument();
  });

  // 6.3 — custom role: manager sees Edit + Delete; non-manager sees neither
  it("6.3 manager sees Edit and Delete for custom roles", () => {
    const team = makeTeam(true, [{ id: "role-c", name: "Copywriter" }]);

    render(<TeamRolesPanel team={team} />);

    expect(screen.getByText("Edit")).toBeInTheDocument();
    expect(screen.getByText("Delete")).toBeInTheDocument();
  });

  it("6.3 non-manager does not see Edit or Delete buttons", () => {
    const team = makeTeam(false, [{ id: "role-c", name: "Copywriter" }]);

    render(<TeamRolesPanel team={team} />);

    expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    expect(screen.queryByText("Delete")).not.toBeInTheDocument();
  });

  // 6.4 — "New custom role" button: manager sees it; non-manager does not
  it("6.4 manager sees New custom role button", () => {
    const team = makeTeam(true, []);

    render(<TeamRolesPanel team={team} />);

    expect(screen.getByRole("button", { name: /new custom role/i })).toBeInTheDocument();
  });

  it("6.4 non-manager does not see New custom role button", () => {
    const team = makeTeam(false, []);

    render(<TeamRolesPanel team={team} />);

    expect(screen.queryByRole("button", { name: /new custom role/i })).not.toBeInTheDocument();
  });

  // 6.5 — Edit opens RoleEditor; Cancel closes it
  it("6.5 clicking Edit opens the RoleEditor form, Cancel closes it", () => {
    const team = makeTeam(true, [{ id: "role-d", name: "Strategist" }]);

    render(<TeamRolesPanel team={team} />);

    // Form not yet visible
    expect(screen.queryByRole("button", { name: /save role/i })).not.toBeInTheDocument();

    // Open editor
    fireEvent.click(screen.getByText("Edit"));
    expect(screen.getByRole("button", { name: /save role/i })).toBeInTheDocument();

    // Close editor
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(screen.queryByRole("button", { name: /save role/i })).not.toBeInTheDocument();
  });
});
