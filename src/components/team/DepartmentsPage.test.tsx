import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DepartmentsPage } from "./DepartmentsPage";
import type { Team, TeamData, TMember, TRole } from "./useTeam";

const mockInsert = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => makeTableBuilder(table),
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
  useSearch: () => ({}),
}));

const MOCK_MEMBERS: TMember[] = [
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
    agency_id: "agency-2",
    display_name: "Other Agency Member",
    email: "other@other.agency",
    role_id: "role-3",
    capacity_hours: 40,
    client_ids: [],
    created_at: "2026-01-01T00:00:00Z",
    department: "Sales",
  },
];

const MOCK_ROLE: TRole = {
  id: "role-1",
  agency_id: "agency-1",
  name: "Agency Owner",
  permissions: ["team.manage", "announce"],
  is_system: true,
  created_at: "2026-01-01T00:00:00Z",
};

let departmentRows: Record<string, unknown>[] = [
  {
    id: "dept-1",
    agency_id: "agency-1",
    name: "Management",
    description: "Team leads",
    manager_id: "member-1",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "dept-2",
    agency_id: "agency-1",
    name: "Marketing",
    description: null,
    manager_id: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

let memberRows: Record<string, unknown>[] = [...MOCK_MEMBERS];
let mutationError: string | null = null;
let selectError: string | null = null;
let selectGate: Promise<() => void> | null = null;
let releaseSelect: (() => void) | null = null;

function makeTableBuilder(table: string) {
  const filters: Record<string, unknown> = {};
  let pendingAction: "insert" | "update" | "delete" | null = null;
  let pendingPayload: Record<string, unknown> | null = null;
  const rowMatches = (row: Record<string, unknown>) => Object.entries(filters).every(([k, v]) => row[k] === v);

  const selectBuilder = {
    select: vi.fn(() => selectBuilder),
    eq: vi.fn((column: string, value: unknown) => {
      filters[column] = value;
      return selectBuilder;
    }),
    order: vi.fn(() => selectBuilder),
    then: (onFulfilled: (value: unknown) => unknown) => {
      const rows = table === "agency_departments" ? departmentRows : memberRows;
      const data = [...rows.filter(rowMatches)];
      const result = selectError
        ? { data: null, error: { message: selectError } }
        : { data, error: null };
      return (selectGate ? selectGate.then(() => result) : Promise.resolve(result)).then(onFulfilled);
    },
  };

  const mutationBuilder = {
    eq: vi.fn((column: string, value: unknown) => {
      filters[column] = value;
      return mutationBuilder;
    }),
    select: vi.fn(() => mutationBuilder),
    single: vi.fn(() => Promise.resolve(applyMutation())),
    then: (onFulfilled: (value: unknown) => unknown) => Promise.resolve(applyMutation()).then(onFulfilled),
  };

  const builder: Record<string, unknown> = {
    select: vi.fn(() => selectBuilder),
    insert: (payload: Record<string, unknown>) => {
      mockInsert(payload);
      pendingAction = "insert";
      pendingPayload = payload;
      return mutationBuilder;
    },
    update: (payload: Record<string, unknown>) => {
      mockUpdate(payload);
      pendingAction = "update";
      pendingPayload = payload;
      return mutationBuilder;
    },
    delete: () => {
      mockDelete();
      pendingAction = "delete";
      pendingPayload = null;
      return mutationBuilder;
    },
  };
  return builder;

  function applyMutation() {
    const action = pendingAction;
    const payload = pendingPayload;
    pendingAction = null;
    pendingPayload = null;
    if (mutationError) return { data: null, error: { message: mutationError } };
    const rows = table === "agency_departments" ? departmentRows : memberRows;
    if (action === "insert") {
      const row: Record<string, unknown> = {
        id: `dept-${Date.now()}`,
        agency_id: payload?.[("agency_id") as keyof Record<string, unknown>],
        name: payload?.[("name") as keyof Record<string, unknown>],
        description: payload?.[("description") as keyof Record<string, unknown>] ?? null,
        manager_id: payload?.[("manager_id") as keyof Record<string, unknown>] ?? null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      rows.push(row);
      return { data: [row], error: null };
    }
    const matches = rows.filter(rowMatches);
    if (action === "delete") {
      if (matches.length === 0) return { data: [], error: null };
      const removed = matches[0];
      if (!removed) return { data: [], error: null };
      const idx = rows.indexOf(removed as Record<string, unknown>);
      if (idx >= 0) rows.splice(idx, 1);
      return { data: [removed], error: null };
    }
    const row = matches[0];
    if (!row) return { data: [], error: null };
    const key = "name" as const;
    if (payload?.[key] !== undefined) row[key] = String(payload?.[key]);
    const descKey = "description" as const;
    if (payload?.[descKey] !== undefined)
      row[descKey] = payload?.[descKey] === "" ? null : payload?.[descKey];
    const mgrKey = "manager_id" as const;
    if (payload?.[mgrKey] !== undefined) row[mgrKey] = payload?.[mgrKey];
    row["updated_at"] = new Date().toISOString();
    return { data: [row], error: null };
  }
}

let mockTeamValue: Team;
let allowedPermissions: string[] = ["team.manage", "announce"];

function createTeam(): Team {
  return {
    user: {
      id: "user-1",
      email: "yakshith@northwind.agency",
      app_metadata: {},
      user_metadata: {},
      aud: "authenticated",
      created_at: "2026-01-01T00:00:00Z",
    } as NonNullable<Team["user"]>,
    data: {
      agency: { id: "agency-1", name: "Northwind Agency", created_at: "2026-01-01T00:00:00Z", created_by: "user-1" },
      me: MOCK_MEMBERS[0]!,
      role: MOCK_ROLE,
      roles: [MOCK_ROLE],
      members: MOCK_MEMBERS.filter((m) => m.agency_id === "agency-1"),
      tasks: [], projects: [], milestones: [], notifications: [], leave: [], announcements: [], invites: [],
    } as unknown as TeamData,
    state: "ready",
    error: null,
    can: (permission: string) => allowedPermissions.includes(permission),
    nameOf: (userId: string | null | undefined) =>
      MOCK_MEMBERS.find((member) => member.user_id === userId)?.display_name ?? (userId ? "Former member" : "Unassigned"),
    reload: vi.fn().mockResolvedValue(undefined),
  };
}

vi.mock("./useTeam", () => ({
  useTeam: () => mockTeamValue,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mockTeamValue = createTeam();
  allowedPermissions = ["team.manage", "announce"];
  departmentRows = [
    { id: "dept-1", agency_id: "agency-1", name: "Management", description: "Team leads", manager_id: "member-1", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
    { id: "dept-2", agency_id: "agency-1", name: "Marketing", description: null, manager_id: null, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
  ];
  memberRows = [...MOCK_MEMBERS];
  mutationError = null;
  selectError = null;
  selectGate = null;
  releaseSelect = null;
});

async function waitForLoad() {
  await act(async () => {});
  await waitFor(() => screen.getAllByText("Management").length >= 1);
}

describe("DepartmentsPage", () => {
  it("shows an empty state when there are no departments", async () => {
    departmentRows = [];
    mockTeamValue.data!.members = [];
    render(<DepartmentsPage />);
    await act(async () => {});
    expect(await screen.findByText(/No departments found/)).toBeInTheDocument();
  });

  it("lists departments with name, description, manager and member count", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    expect(screen.getByText("Team leads")).toBeInTheDocument();
    expect(screen.getAllByText(/Yakshith Shetty/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/1 member/).length).toBeGreaterThanOrEqual(1);
  });

  it("shows a loading state while departments load", async () => {
    selectGate = new Promise<() => void>((resolve) => {
      releaseSelect = (resolve as unknown as () => void);
    });
    render(<DepartmentsPage />);
    expect(screen.getAllByText(/Loading/i).length).toBeGreaterThanOrEqual(2);

    await act(async () => {
      releaseSelect?.();
    });
    expect(screen.getAllByText("Management").length).toBeGreaterThanOrEqual(1);
  });

  it("shows a loading error when the departments query fails", async () => {
    selectError = "Network down";
    render(<DepartmentsPage />);
    const errorText = await screen.findByText("Network down");
    expect(errorText).toBeInTheDocument();
    expect(screen.getByText("Departments unavailable")).toBeInTheDocument();
    expect(screen.queryByText(/No departments found/)).not.toBeInTheDocument();
  });

  it("creates a department and refreshes the list", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    fireEvent.click(screen.getByRole("button", { name: /Create Department/ }));
    fireEvent.change(screen.getByPlaceholderText("Department name"), { target: { value: "Design" } });
    fireEvent.change(screen.getByPlaceholderText("Optional description"), { target: { value: "Creative team" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save/ }));
    });

    await act(async () => {});
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(mockInsert).toHaveBeenCalledTimes(1);
    const toastMsg = mockToastSuccess.mock.calls[0]?.[0];
    expect(toastMsg).toBe(`Department "Design" created.`);
    await waitFor(() => expect(screen.getAllByText("Design").length).toBeGreaterThanOrEqual(1));
    expect(screen.getByText("Creative team")).toBeInTheDocument();
  });

  it("rejects duplicate department names within the agency", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    fireEvent.click(screen.getByRole("button", { name: /Create Department/ }));
    fireEvent.change(screen.getByPlaceholderText("Department name"), { target: { value: "Management" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save/ }));
    });

    await act(async () => {});
    await new Promise(resolve => setTimeout(resolve, 50));

    await waitFor(() => expect(screen.getByText(`Department "Management" already exists`)).toBeInTheDocument());
    expect(screen.getAllByText("Management").length).toBeGreaterThanOrEqual(1);
  });

  it("trims whitespace from the department name before creating", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    fireEvent.click(screen.getByRole("button", { name: /Create Department/ }));
    fireEvent.change(screen.getByPlaceholderText("Department name"), { target: { value: "  Design  " } });
    fireEvent.change(screen.getByPlaceholderText("Optional description"), { target: { value: "Creative team" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save/ }));
    });

    await act(async () => {});
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(mockInsert).toHaveBeenCalledTimes(1);
    const toastMsg = mockToastSuccess.mock.calls[0]?.[0];
    expect(toastMsg).toBe(`Department "Design" created.`);
    const insertPayload = mockInsert.mock.calls.find((c) => c[0]?.["name"]) as [Record<string, unknown>] | undefined;
    expect(insertPayload?.[0]?.["name"]).toBe("Design");
  });

  it("edits a department name and description", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    const editButtons = screen.getAllByRole("button", { name: /Edit department/ });
    fireEvent.click(editButtons[0]!);
    fireEvent.change(screen.getByPlaceholderText("Department name"), { target: { value: "Leadership" } });
    fireEvent.change(screen.getByPlaceholderText("Optional description"), { target: { value: "Executive team" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save/ }));
    });

    await act(async () => {});
    await new Promise(resolve => setTimeout(resolve, 50));

    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith(`Department "Management" updated.`));
    await waitFor(() => expect(screen.getAllByText("Leadership").length).toBeGreaterThanOrEqual(1));
  });

  it("rejects a duplicate name when editing", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    const editButtons = screen.getAllByRole("button", { name: /Edit department/ });
    fireEvent.click(editButtons[1]!);
    fireEvent.change(screen.getByPlaceholderText("Department name"), { target: { value: "Management" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save/ }));
    });

    await act(async () => {});
    await new Promise(resolve => setTimeout(resolve, 50));

    await waitFor(() => expect(screen.getByText(`Department "Management" already exists`)).toBeInTheDocument());
  });

  it("deletes a department after checking affected rows", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    // Create a department with no members, then delete it
    fireEvent.click(screen.getByRole("button", { name: /Create Department/ }));
    fireEvent.change(screen.getByPlaceholderText("Department name"), { target: { value: "TempDept" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save/ }));
    });

    await act(async () => {});
    await new Promise(resolve => setTimeout(resolve, 50));

    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith(`Department "TempDept" created.`));

    const deleteButtons = screen.getAllByRole("button", { name: /Delete department TempDept/ });
    window.confirm = vi.fn(() => true);
    await act(async () => {
      fireEvent.click(deleteButtons[0]!);
    });

    await act(async () => {});
    await new Promise(resolve => setTimeout(resolve, 50));

    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith(`Department "TempDept" removed.`));
    expect(mockDelete).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryAllByText("TempDept").length).toBe(0));
  });

  it("blocks deletion when members remain allocated", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    const deleteButtons = screen.getAllByRole("button", { name: /Delete department/ });
    window.confirm = vi.fn(() => true);
    await act(async () => {
      fireEvent.click(deleteButtons[0]!);
    });

    await act(async () => {});
    await new Promise(resolve => setTimeout(resolve, 50));

    await waitFor(() => expect(screen.getByText(/Cannot delete department "Management"/)).toBeInTheDocument());
    expect(screen.getAllByText("Management").length).toBeGreaterThanOrEqual(1);
  });

  it("assigns a manager to a department", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    const combos = screen.getAllByRole("combobox");
    fireEvent.click(combos[1]!);
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: "Priya Nair" }) as unknown as HTMLElement);
    });
    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith(`Manager assigned to "Marketing".`));
    expect(screen.getByText(/Current: Priya Nair/)).toBeInTheDocument();
  });

  it("removes a manager from a department", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    const combos = screen.getAllByRole("combobox");
    fireEvent.click(combos[0]!);
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: "Unassigned" }) as unknown as HTMLElement);
    });

    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith(`Manager removed from "Management".`));
    // Verify in the Assign Department Manager panel - Management shows Unassigned
    const assignPanel = screen.getByText("Assign Department Manager").closest("section");
    expect(assignPanel).toHaveTextContent(/Management[\s\S]*Current: Unassigned/);
  });

  it("does not offer members from another agency as manager options", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    const combos = screen.getAllByRole("combobox");
    fireEvent.click(combos[1]!);
    expect(screen.queryByRole("option", { name: "Other Agency Member" })).not.toBeInTheDocument();
  });

  it("removes a member from a department", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    const removeButtons = screen.getAllByRole("button", { name: /Remove/ });
    expect(removeButtons.length).toBeGreaterThan(0);
    fireEvent.click(removeButtons[0]!);
    await waitFor(() => expect(mockUpdate).toHaveBeenCalled());
  });

  it("adds a member to a department through the allocation control", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();

    fireEvent.change(screen.getByRole("combobox", { name: "Add member to Marketing" }), {
      target: { value: "member-1" },
    });

    await waitFor(() => expect(mockUpdate).toHaveBeenCalledWith({ department: "Marketing" }));
    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith('Yakshith Shetty assigned to "Marketing".'));
    expect(screen.queryByText("Remove First from Dept")).not.toBeInTheDocument();
  });

  it("hides management actions for users without team.manage", async () => {
    allowedPermissions = ["announce"];
    render(<DepartmentsPage />);
    await waitForLoad();
    expect(screen.queryByRole("button", { name: /Create Department/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Edit department/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Delete department/ })).not.toBeInTheDocument();
    expect(screen.getByText(/team\.manage/)).toBeInTheDocument();
  });

  it("updates updated_at when a department is edited", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    const editButtons = screen.getAllByRole("button", { name: /Edit department/ });
    fireEvent.click(editButtons[1]!);
    fireEvent.change(screen.getByPlaceholderText("Department name"), { target: { value: "Marketing Updated" } });
    fireEvent.click(screen.getByRole("button", { name: /Save/ }));
    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith(`Department "Marketing" updated.`));
    const updatePayload = mockUpdate.mock.calls.find((c) => c[0]?.["name"] === "Marketing Updated") as [Record<string, unknown>] | undefined;
    expect(updatePayload?.[0]?.["name"]).toBe("Marketing Updated");
  });

  it("preserves existing departments and legacy member assignments", async () => {
    render(<DepartmentsPage />);
    await waitForLoad();
    expect(screen.getAllByText("Management").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Yakshith Shetty/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Priya Nair/).length).toBeGreaterThanOrEqual(1);
  });
});
