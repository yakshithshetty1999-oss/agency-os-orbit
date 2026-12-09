import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MyTasksView } from "./MyTasksView";
import type { Json } from "@/integrations/supabase/types";

let useSearchMock = { scope: "mine", mode: "my-tasks" };
let navigateMock = vi.fn();

const mockProjects = [
  { id: "project-1", name: "Project Alpha", agency_id: "agency-1", client_id: "client-1", created_at: "", created_by: "", deadline: null, deliverables: "", description: "", member_ids: [], owner_id: "", priority: "Medium", start_date: null, status: "Active", updated_at: "" },
  { id: "project-2", name: "Project Beta", agency_id: "agency-1", client_id: "client-1", created_at: "", created_by: "", deadline: null, deliverables: "", description: "", member_ids: [], owner_id: "", priority: "Medium", start_date: null, status: "Active", updated_at: "" },
];

const mockMembers = [
  { id: "member-1", user_id: "user-1", agency_id: "agency-1", display_name: "Alice Smith", email: "alice@example.com", role_id: "role-1", capacity_hours: 40, client_ids: [], created_at: "", department: "Design" },
  { id: "member-2", user_id: "user-2", agency_id: "agency-1", display_name: "Bob Jones", email: "bob@example.com", role_id: "role-1", capacity_hours: 40, client_ids: [], created_at: "", department: "Engineering" },
  { id: "member-3", user_id: "user-3", agency_id: "agency-1", display_name: "Carol White", email: "carol@example.com", role_id: "role-1", capacity_hours: 40, client_ids: [], created_at: "", department: "Marketing" },
  { id: "member-4", user_id: "user-4", agency_id: "agency-1", display_name: "David Brown", email: "david@example.com", role_id: "role-1", capacity_hours: 40, client_ids: [], created_at: "", department: "Design" },
  { id: "member-5", user_id: "user-5", agency_id: "agency-1", display_name: "Eve Green", email: "eve@example.com", role_id: "role-1", capacity_hours: 40, client_ids: [], created_at: "", department: "Engineering" },
  { id: "member-6", user_id: "user-6", agency_id: "agency-1", display_name: "Frank Black", email: "frank@example.com", role_id: "role-1", capacity_hours: 40, client_ids: [], created_at: "", department: "Marketing" },
  { id: "member-7", user_id: "user-7", agency_id: "agency-1", display_name: "Grace Blue", email: "grace@example.com", role_id: "role-1", capacity_hours: 40, client_ids: [], created_at: "", department: "Design" },
];

type MockSearch = (
  current: Record<string, unknown>,
) => Record<string, unknown>;

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    search,
    replace,
    ...rest
  }: { children: ReactNode; to: string; search?: MockSearch; replace?: boolean } & Record<
    string,
    unknown
  >) => {
    let href = to;
    if (search) {
      const params = new URLSearchParams();
      Object.entries(search({})).forEach(([k, v]) => params.set(k, String(v)));
      href += `?${params.toString()}`;
    }
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
  useNavigate: () => navigateMock,
  useSearch: () => useSearchMock,
}));

vi.mock("@/lib/demo/store", () => ({
  useDemo: (selector: ((state: { clients: { id: string; name: string }[] }) => unknown) | undefined) => {
    if (typeof selector === "function") {
      return selector({ clients: [{ id: "client-1", name: "Internal" }] });
    }
    return { clients: [{ id: "client-1", name: "Internal" }] };
  },
}));

function createMockTask(
  overrides: Partial<{
    id: string;
    title: string;
    status: string;
    priority: string;
    client_id: string | null;
    project_id: string | null;
    assignee_id: string | null;
    reviewer_id: string | null;
    start_date: string | null;
    deadline: string | null;
    description: string;
    agency_id: string;
    checklist: NonNullable<Json>;
    created_at: string;
    shared_with_brand: boolean;
    updated_at: string;
  }> = {},
) {
  return {
    id: overrides.id ?? "task-1",
    title: overrides.title ?? "Test Task",
    status: overrides.status ?? "To Do",
    priority: overrides.priority ?? "Medium",
    client_id: overrides.client_id ?? "client-1",
    project_id: overrides.project_id ?? "project-1",
    assignee_id: overrides.assignee_id ?? "user-1",
    reviewer_id: overrides.reviewer_id ?? "user-2",
    start_date: overrides.start_date ?? "2026-01-15",
    deadline: overrides.deadline ?? "2026-01-30",
    description: overrides.description ?? "",
    approval_status: "Not submitted",
    created_by: "user-1",
    completed_at: null,
    estimate_hours: 0,
    version: 0,
    agency_id: overrides.agency_id ?? "agency-1",
    checklist: (overrides.checklist ?? []) as NonNullable<Json>,
    created_at: overrides.created_at ?? "2026-01-01T00:00:00Z",
    shared_with_brand: overrides.shared_with_brand ?? false,
    updated_at: overrides.updated_at ?? "2026-01-01T00:00:00Z",
  };
}

describe("MyTasksView", () => {
  const currentUserId = "user-1";

  const mockTasks = [
    createMockTask({
      id: "task-1",
      title: "My assigned task",
      assignee_id: "user-1",
      reviewer_id: "user-2",
      project_id: "project-1",
    }),
    createMockTask({
      id: "task-2",
      title: "Another assigned",
      assignee_id: "user-1",
      reviewer_id: "user-3",
      project_id: "project-2",
    }),
    createMockTask({
      id: "task-3",
      title: "Task I review",
      assignee_id: "user-4",
      reviewer_id: "user-1",
      project_id: "project-1",
    }),
    createMockTask({
      id: "task-4",
      title: "Another review",
      assignee_id: "user-5",
      reviewer_id: "user-1",
      project_id: "project-2",
    }),
    createMockTask({
      id: "task-5",
      title: "Unrelated task",
      assignee_id: "user-6",
      reviewer_id: "user-7",
      project_id: "project-1",
    }),
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    navigateMock = vi.fn();
    useSearchMock = { scope: "mine", mode: "my-tasks" };
  });

  it("renders both tab buttons with correct counts", () => {
    render(<MyTasksView tasks={mockTasks} currentUserId={currentUserId} onTaskSelect={vi.fn()} projects={mockProjects} members={mockMembers} />);
    expect(screen.getByText("Assigned to Me (2)")).toBeInTheDocument();
    expect(screen.getByText("I'm Reviewing (2)")).toBeInTheDocument();
  });

  it("defaults to Assigned to Me tab", () => {
    render(<MyTasksView tasks={mockTasks} currentUserId={currentUserId} onTaskSelect={vi.fn()} projects={mockProjects} members={mockMembers} />);
    expect(screen.getByText("My assigned task")).toBeInTheDocument();
    expect(screen.getByText("Another assigned")).toBeInTheDocument();
    expect(screen.queryByText("Task I review")).not.toBeInTheDocument();
  });

  it("shows reviewing tasks when scope=review", () => {
    useSearchMock = { scope: "review", mode: "my-tasks" };
    render(<MyTasksView tasks={mockTasks} currentUserId={currentUserId} onTaskSelect={vi.fn()} projects={mockProjects} members={mockMembers} />);
    expect(screen.getByText("Task I review")).toBeInTheDocument();
    expect(screen.getByText("Another review")).toBeInTheDocument();
    expect(screen.queryByText("My assigned task")).not.toBeInTheDocument();
  });

  it("switches to reviewing tab when clicked", () => {
    render(<MyTasksView tasks={mockTasks} currentUserId={currentUserId} onTaskSelect={vi.fn()} projects={mockProjects} members={mockMembers} />);
    const reviewTab = screen.getByText("I'm Reviewing (2)");
    fireEvent.click(reviewTab);
    expect(navigateMock).toHaveBeenCalled();
  });

  it("calls onTaskSelect when task row clicked", () => {
    const onTaskSelect = vi.fn();
    render(
      <MyTasksView tasks={mockTasks} currentUserId={currentUserId} onTaskSelect={onTaskSelect} projects={mockProjects} members={mockMembers} />,
    );
    const firstRow = screen.getByText("My assigned task").closest("tr");
    fireEvent.click(firstRow!);
    expect(onTaskSelect).toHaveBeenCalledWith("task-1");
  });

  it("shows empty state for assigned when no assigned tasks", () => {
    const noAssignedTasks = [
      createMockTask({
        id: "task-3",
        title: "Task I review",
        assignee_id: "user-4",
        reviewer_id: "user-1",
        project_id: "project-1",
      }),
    ];
    render(
      <MyTasksView tasks={noAssignedTasks} currentUserId={currentUserId} onTaskSelect={vi.fn()} projects={mockProjects} members={mockMembers} />,
    );
    expect(screen.getByText("No tasks assigned to you")).toBeInTheDocument();
  });

  it("shows empty state for reviewing when no reviewing tasks", () => {
    const noReviewTasks = [
      createMockTask({
        id: "task-1",
        title: "My assigned task",
        assignee_id: "user-1",
        reviewer_id: "user-2",
        project_id: "project-1",
      }),
    ];
    useSearchMock = { scope: "review", mode: "my-tasks" };
    render(
      <MyTasksView tasks={noReviewTasks} currentUserId={currentUserId} onTaskSelect={vi.fn()} projects={mockProjects} members={mockMembers} />,
    );
    expect(screen.getByText("No tasks awaiting your review")).toBeInTheDocument();
  });

  it("never shows scope=all tab even for managers", () => {
    render(<MyTasksView tasks={mockTasks} currentUserId={currentUserId} onTaskSelect={vi.fn()} projects={mockProjects} members={mockMembers} />);
    expect(screen.queryByText("All team tasks")).not.toBeInTheDocument();
  });

  it("filters out tasks where user is neither assignee nor reviewer", () => {
    render(<MyTasksView tasks={mockTasks} currentUserId={currentUserId} onTaskSelect={vi.fn()} projects={mockProjects} members={mockMembers} />);
    expect(screen.queryByText("Unrelated task")).not.toBeInTheDocument();
  });

  it("shows project name in task list", () => {
    render(<MyTasksView tasks={mockTasks} currentUserId={currentUserId} onTaskSelect={vi.fn()} projects={mockProjects} members={mockMembers} />);
    // Project Alpha should be visible in the project column
    const projectCells = screen.getAllByText("Project Alpha").filter(el => el.closest("td"));
    expect(projectCells.length).toBeGreaterThanOrEqual(1);
    // UUID should not appear in project column
    expect(screen.queryByText("project-1")).not.toBeInTheDocument();
  });

  it("shows assignee name in task list", () => {
    render(<MyTasksView tasks={mockTasks} currentUserId={currentUserId} onTaskSelect={vi.fn()} projects={mockProjects} members={mockMembers} />);
    // Alice Smith should be visible in the assignee column
    const assigneeCells = screen.getAllByText("Alice Smith").filter(el => el.closest("td"));
    expect(assigneeCells.length).toBeGreaterThanOrEqual(1);
    // UUID should not appear in assignee column
    expect(screen.queryByText("user-1")).not.toBeInTheDocument();
  });

  it("shows reviewer name in task list", () => {
    render(<MyTasksView tasks={mockTasks} currentUserId={currentUserId} onTaskSelect={vi.fn()} projects={mockProjects} members={mockMembers} />);
    // Bob Jones should be visible in the reviewer column
    const reviewerCells = screen.getAllByText("Bob Jones").filter(el => el.closest("td"));
    expect(reviewerCells.length).toBeGreaterThanOrEqual(1);
    // UUID should not appear in reviewer column
    expect(screen.queryByText("user-2")).not.toBeInTheDocument();
  });
});