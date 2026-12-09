import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { BoardView } from "./TeamTasksPage";
import { toast, type ExternalToast } from "sonner";
import { getDragTargets, resolveDragTarget, BOARD_COLUMNS, BoardColumnId } from "@/lib/team/model";
import type { TTask } from "./useTeam";
import type { Tables } from "@/integrations/supabase/types";
import type { User } from "@supabase/supabase-js";
import type { TeamData } from "./useTeam";
import { useTeam } from "./useTeam";

// Mock supabase client - must be defined before vi.mock due to hoisting
const mockSupabaseFrom = vi.fn();
const mockSupabaseUpdate = vi.fn();
const mockSupabaseEq = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    get from() { return mockSupabaseFrom; },
  },
}));

// Create a properly typed mock task factory
function createMockTask(overrides: Partial<Tables<"team_tasks">> = {}): Tables<"team_tasks"> {
  return {
    id: "t1",
    title: "Task 1",
    status: "To Do",
    priority: "High",
    client_id: "c1",
    assignee_id: "user-1",
    reviewer_id: "user-2",
    deadline: "2026-12-01",
    project_id: "p1",
    created_by: "user-1",
    agency_id: "agency-1",
    approval_status: "Not submitted",
    checklist: [],
    completed_at: null,
    created_at: "2026-11-01T00:00:00Z",
    description: "",
    estimate_hours: 0,
    shared_with_brand: false,
    start_date: null,
    updated_at: "2026-11-01T00:00:00Z",
    version: 0,
    ...overrides,
  };
}

const mockTasks = [
  createMockTask({ id: "t1", title: "Task 1", status: "To Do", priority: "High", deadline: "2026-12-01" }),
  createMockTask({ id: "t2", title: "Task 2", status: "In Progress", priority: "Medium", deadline: "2026-12-05" }),
  createMockTask({ id: "t3", title: "Task 3", status: "Review", priority: "High", deadline: "2026-12-10" }),
  createMockTask({ id: "t4", title: "Task 4", status: "Approved", priority: "Medium", deadline: "2026-12-15" }),
  createMockTask({ id: "t5", title: "Task 5", status: "Completed", priority: "Low", deadline: "2026-12-20" }),
  createMockTask({ id: "t6", title: "Task 6", status: "Blocked", priority: "Urgent", reviewer_id: null, deadline: "2026-12-25" }),
  createMockTask({ id: "t7", title: "Task 7", status: "Revision Required", priority: "High", deadline: "2026-12-30" }),
  createMockTask({ id: "t8", title: "Task 8", status: "Cancelled", priority: "Low", reviewer_id: null, deadline: "2026-12-31" }),
];

// Base team data - complete TeamData object matching the exact type
const baseTeamData: TeamData = {
  agency: { id: "agency-1", name: "Test Agency", created_at: "2026-01-01T00:00:00Z", created_by: "user-1" },
  me: { id: "user-1", user_id: "user-1", display_name: "Alice", email: "alice@test.com", role_id: "role-1", agency_id: "agency-1", capacity_hours: 40, client_ids: [], created_at: "2026-01-01T00:00:00Z", department: "" },
  role: { id: "role-1", agency_id: "agency-1", name: "Owner", permissions: ["tasks.view_all", "tasks.create_any"], is_system: true, created_at: "2026-01-01T00:00:00Z" },
  roles: [{ id: "role-1", agency_id: "agency-1", name: "Owner", permissions: ["tasks.view_all", "tasks.create_any"], is_system: true, created_at: "2026-01-01T00:00:00Z" }],
  members: [
    { id: "user-1", user_id: "user-1", display_name: "Alice", email: "alice@test.com", role_id: "role-1", agency_id: "agency-1", capacity_hours: 40, client_ids: [], created_at: "2026-01-01T00:00:00Z", department: "" },
    { id: "user-2", user_id: "user-2", display_name: "Bob", email: "bob@test.com", role_id: "role-1", agency_id: "agency-1", capacity_hours: 40, client_ids: [], created_at: "2026-01-01T00:00:00Z", department: "" },
  ],
  tasks: [],
  projects: [{ id: "p1", name: "Project Alpha", agency_id: "agency-1", client_id: null, created_at: "2026-01-01T00:00:00Z", created_by: "user-1", deadline: null, deliverables: "", description: "", member_ids: [], owner_id: "user-1", priority: "High", start_date: null, status: "Active", updated_at: "2026-01-01T00:00:00Z" }],
  milestones: [],
  notifications: [],
  leave: [],
  announcements: [],
  invites: [],
};

// Create a properly typed mock user
const mockUser: User = {
  id: "user-1",
  email: "alice@test.com",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: "2026-01-01T00:00:00Z",
};

function createMockTeam(overrides: {
  data?: {
    me?: { id: string; user_id: string; display_name: string; email: string; role_id: string; agency_id: string; capacity_hours: number; client_ids: string[]; created_at: string; department: string };
    members?: { id: string; user_id: string; display_name: string; email: string; role_id: string; agency_id: string; capacity_hours: number; client_ids: string[]; created_at: string; department: string }[];
    projects?: { id: string; name: string; agency_id: string; client_id: string | null; created_at: string; created_by: string; deadline: string | null; deliverables: string; description: string; member_ids: string[]; owner_id: string; priority: string; start_date: string | null; status: string; updated_at: string }[];
  };
  can?: (p: string) => boolean;
  nameOf?: (id: string | null | undefined) => string;
  reload?: () => Promise<void>;
} = {}): ReturnType<typeof useTeam> {
  const baseData = baseTeamData;
  const mergedData: TeamData = {
    agency: baseTeamData.agency,
    me: overrides.data?.me ?? baseTeamData.me,
    role: baseTeamData.role,
    roles: baseTeamData.roles,
    members: overrides.data?.members ?? baseTeamData.members,
    tasks: baseTeamData.tasks,
    projects: overrides.data?.projects ?? baseTeamData.projects,
    milestones: baseTeamData.milestones,
    notifications: baseTeamData.notifications,
    leave: baseTeamData.leave,
    announcements: baseTeamData.announcements,
    invites: baseTeamData.invites,
  };

  const teamReturn: ReturnType<typeof useTeam> = {
    user: mockUser,
    data: mergedData,
    state: "ready" as const,
    error: null,
    can: (p: string) => ["tasks.create_any", "tasks.view_all"].includes(p),
    nameOf: (id: string | null | undefined) => id === "user-1" ? "Alice" : id === "user-2" ? "Bob" : id ? "Former member" : "Unassigned",
    reload: vi.fn().mockResolvedValue(undefined),
  };
  // Apply overrides after base properties to maintain full type
  Object.assign(teamReturn, overrides);
  return teamReturn;
}

const mockSetFilter = vi.fn();

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn<(message: string, data?: unknown) => string>().mockImplementation((message: string) => message),
    success: vi.fn<(message: string, data?: unknown) => string>().mockImplementation((message: string) => message),
  },
}));

vi.mock("@/lib/demo/store", () => ({
  useDemo: (selector: (s: { clients: { id: string; name: string }[] }) => unknown) => selector({ clients: [{ id: "c1", name: "Test Client" }] }),
}));

vi.mock("@/lib/team/useTeam", () => ({
  today: () => "2026-11-20",
  weekStart: () => "2026-11-16",
  useTeam: () => createMockTeam(),
}));

vi.mock("@/lib/team/model", async (importOriginal) => {
  const actual = await importOriginal() as Record<string, unknown>;
  return {
    ...actual,
    TASK_STATUSES: ["To Do", "In Progress", "Review", "Revision Required", "Approved", "Completed", "Blocked", "Cancelled"],
    isOverdue: (task: { deadline: string | null; status: string }, todayStr: string) => {
      if (!task.deadline) return false;
      const open = !["Completed", "Cancelled", "Approved"].includes(task.status);
      return open && task.deadline < todayStr;
    },
  };
});

vi.mock("@tanstack/react-router", () => ({
  useSearch: () => ({}),
  useNavigate: () => vi.fn(),
}));

describe("BoardView - Component Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("TC-01: renders five board columns with correct grouping", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    expect(screen.getAllByText("To Do").length).toBeGreaterThan(0);
    expect(screen.getAllByText("In Progress").length).toBeGreaterThan(0);
    expect(screen.getAllByText("In Review").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Completed").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Blocked").length).toBeGreaterThan(0);
    expect(screen.queryByText("Cancelled")).not.toBeInTheDocument();
  });

  it("TC-02: excludes Cancelled tasks from board columns", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    expect(screen.queryByText("Cancelled")).not.toBeInTheDocument();
    expect(screen.queryByText("Task 8")).not.toBeInTheDocument();
  });

  it("TC-03: groups statuses correctly in In Progress and In Review columns", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    const inProgressSection = screen.getByLabelText("In Progress, 2 tasks").closest("section");
    expect(inProgressSection).toBeInTheDocument();
    expect(screen.getByText("Task 2")).toBeInTheDocument();
    expect(screen.getByText("Task 7")).toBeInTheDocument();

    const inReviewSection = screen.getByLabelText("In Review, 2 tasks").closest("section");
    expect(inReviewSection).toBeInTheDocument();
    expect(screen.getByText("Task 3")).toBeInTheDocument();
    expect(screen.getByText("Task 4")).toBeInTheDocument();
  });

  it("TC-04: task cards are not draggable (native drag-and-drop is deferred)", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    const taskCard = screen.getByText("Task 1").closest("button");
    expect(taskCard).toBeInTheDocument();
    expect(taskCard).not.toHaveAttribute("draggable", "true");
  });

  it("TC-05: In Progress task cards are not draggable", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    const taskCard = screen.getByText("Task 2").closest("button");
    expect(taskCard).toBeInTheDocument();
    expect(taskCard).not.toHaveAttribute("draggable", "true");
  });

  it("TC-06: In Progress task cards without reviewer are not draggable", () => {
    const tasksNoReviewer = [
      createMockTask({ ...mockTasks[1], reviewer_id: null }),
    ];
    render(<BoardView tasks={tasksNoReviewer} team={createMockTeam()} setFilter={mockSetFilter} />);

    const taskCard = screen.getByText("Task 2").closest("button");
    expect(taskCard).toBeInTheDocument();
    expect(taskCard).not.toHaveAttribute("draggable", "true");
  });

  it("TC-07: Approved task cards are not draggable", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    const taskCard = screen.getByText("Task 4").closest("button");
    expect(taskCard).toBeInTheDocument();
    expect(taskCard).not.toHaveAttribute("draggable", "true");
  });

  it("TC-08: Blocked task cards are not draggable", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    const taskCard = screen.getByText("Task 6").closest("button");
    expect(taskCard).toBeInTheDocument();
    expect(taskCard).not.toHaveAttribute("draggable", "true");
  });

  it("TC-09: task cards in all eligible columns are not draggable", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    const todoCard = screen.getByText("Task 1").closest("button");
    const inProgressCard = screen.getByText("Task 2").closest("button");
    const reviewCard = screen.getByText("Task 3").closest("button");
    const approvedCard = screen.getByText("Task 4").closest("button");

    expect(todoCard).not.toHaveAttribute("draggable", "true");
    expect(inProgressCard).not.toHaveAttribute("draggable", "true");
    expect(reviewCard).not.toHaveAttribute("draggable", "true");
    expect(approvedCard).not.toHaveAttribute("draggable", "true");
  });

  it("TC-10: In Progress without reviewer task cards are not draggable", () => {
    const tasksNoReviewer = [
      createMockTask({ ...mockTasks[1], reviewer_id: null }),
    ];
    render(<BoardView tasks={tasksNoReviewer} team={createMockTeam()} setFilter={mockSetFilter} />);

    const taskCard = screen.getByText("Task 2").closest("button");
    expect(taskCard).toBeInTheDocument();
    expect(taskCard).not.toHaveAttribute("draggable", "true");
  });

  it("TC-11: To Do task cards are not draggable", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    const todoCard = screen.getByText("Task 1").closest("button");
    expect(todoCard).not.toHaveAttribute("draggable", "true");
  });

  it("TC-12: In Review column renders correctly", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    const inReviewColumn = screen.getByText("In Review").closest("section");
    expect(inReviewColumn).toBeInTheDocument();
  });

  it("TC-13: Non-assignee/non-manager task cards are not draggable", () => {
    const nonAssigneeTeam = createMockTeam({
      data: {
        me: { id: "user-3", user_id: "user-3", display_name: "Charlie", email: "charlie@test.com", role_id: "role-1", agency_id: "agency-1", capacity_hours: 40, client_ids: [], created_at: "2026-01-01T00:00:00Z", department: "" },
        projects: [{ id: "p1", name: "Project Alpha", agency_id: "agency-1", client_id: null, created_at: "2026-01-01T00:00:00Z", created_by: "user-1", deadline: null, deliverables: "", description: "", member_ids: [], owner_id: "user-1", priority: "High", start_date: null, status: "Active", updated_at: "2026-01-01T00:00:00Z" }],
        members: [
          { id: "user-1", user_id: "user-1", display_name: "Alice", email: "alice@test.com", role_id: "role-1", agency_id: "agency-1", capacity_hours: 40, client_ids: [], created_at: "2026-01-01T00:00:00Z", department: "" },
          { id: "user-2", user_id: "user-2", display_name: "Bob", email: "bob@test.com", role_id: "role-1", agency_id: "agency-1", capacity_hours: 40, client_ids: [], created_at: "2026-01-01T00:00:00Z", department: "" },
        ],
      },
      can: () => false,
    });
    render(<BoardView tasks={mockTasks} team={nonAssigneeTeam} setFilter={mockSetFilter} />);

    const taskCard = screen.getByText("Task 1").closest("button");
    expect(taskCard).not.toHaveAttribute("draggable", "true");
  });

  it("TC-14: Revision Required task cards are not draggable", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    const revReqCard = screen.getByText("Task 7").closest("button");
    expect(revReqCard).not.toHaveAttribute("draggable", "true");
  });

  it("TC-15: Review task cards are not draggable", () => {
    render(<BoardView tasks={mockTasks} team={createMockTeam()} setFilter={mockSetFilter} />);

    const reviewCard = screen.getByText("Task 3").closest("button");
    expect(reviewCard).not.toHaveAttribute("draggable", "true");
  });
});

describe("Transition Resolution - Pure Function Tests", () => {
  const assigneeUser = { isAssignee: true, isReviewer: false, isManager: false };
  const managerUser = { isAssignee: false, isReviewer: false, isManager: true };
  const reviewerOnlyUser = { isAssignee: false, isReviewer: true, isManager: false };
  const unauthorizedUser = { isAssignee: false, isReviewer: false, isManager: false };

  const taskToDo = { status: "To Do", reviewer_id: "user-2", approval_status: "Not submitted" };
  const taskInProgressWithReviewer = { status: "In Progress", reviewer_id: "user-2", approval_status: "Not submitted" };
  const taskInProgressNoReviewer = { status: "In Progress", reviewer_id: null, approval_status: "Not submitted" };
  const taskReview = { status: "Review", reviewer_id: "user-2", approval_status: "Pending" };
  const taskApproved = { status: "Approved", reviewer_id: "user-2", approval_status: "Approved" };
  const taskBlocked = { status: "Blocked", reviewer_id: null, approval_status: "Not submitted" };
  const taskRevisionRequired = { status: "Revision Required", reviewer_id: "user-2", approval_status: "Changes requested" };
  const taskCompleted = { status: "Completed", reviewer_id: "user-2", approval_status: "Approved" };
  const taskCancelled = { status: "Cancelled", reviewer_id: null, approval_status: "Not submitted" };

  it("TC-12: In Progress dropped into In Review resolves to Review, never Approved", () => {
    const result = resolveDragTarget({ status: "In Progress", reviewer_id: "user-2", approval_status: "Not submitted" }, "in-review", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBe("Review");
    expect(result).not.toBe("Approved");
  });

  it("getDragTargets: To Do returns In Progress and Blocked", () => {
    const targets = getDragTargets({ status: "To Do", reviewer_id: "user-2" }, { isAssignee: true, isReviewer: false, isManager: false });
    expect(targets).toContain("in-progress");
    expect(targets).toContain("blocked");
    expect(targets).not.toContain("in-review");
    expect(targets).not.toContain("completed");
  });

  it("getDragTargets: To Do Blocked returns Blocked as valid target", () => {
    const targets = getDragTargets({ status: "To Do", reviewer_id: "user-2" }, { isAssignee: true, isReviewer: false, isManager: false });
    expect(targets).toContain("blocked");
  });

  it("getDragTargets: In Progress with reviewer returns In Review and Blocked", () => {
    const targets = getDragTargets({ status: "In Progress", reviewer_id: "user-2" }, { isAssignee: true, isReviewer: false, isManager: false });
    expect(targets).toContain("in-review");
    expect(targets).toContain("blocked");
    expect(targets).not.toContain("completed");
  });

  it("getDragTargets: In Progress without reviewer returns Completed and Blocked", () => {
    const targets = getDragTargets({ status: "In Progress", reviewer_id: null }, { isAssignee: true, isReviewer: false, isManager: false });
    expect(targets).toContain("completed");
    expect(targets).toContain("blocked");
    expect(targets).not.toContain("in-review");
  });

  it("getDragTargets: Review returns Blocked only", () => {
    const targets = getDragTargets({ status: "Review", reviewer_id: "user-2" }, { isAssignee: true, isReviewer: false, isManager: false });
    expect(targets).toContain("blocked");
    expect(targets).not.toContain("completed");
    expect(targets).not.toContain("in-review");
  });

  it("getDragTargets: Approved returns Completed and Blocked", () => {
    const targets = getDragTargets({ status: "Approved", reviewer_id: "user-2" }, { isAssignee: true, isReviewer: false, isManager: false });
    expect(targets).toContain("completed");
    expect(targets).toContain("blocked");
  });

  it("getDragTargets: Blocked returns In Progress only", () => {
    const targets = getDragTargets({ status: "Blocked", reviewer_id: null }, { isAssignee: true, isReviewer: false, isManager: false });
    expect(targets).toContain("in-progress");
    expect(targets).not.toContain("blocked");
  });

  it("getDragTargets: Revision Required returns empty array", () => {
    const targets = getDragTargets({ status: "Revision Required", reviewer_id: "user-2" }, { isAssignee: true, isReviewer: false, isManager: false });
    expect(targets).toEqual([]);
  });

  it("getDragTargets: Completed returns empty array", () => {
    const targets = getDragTargets({ status: "Completed", reviewer_id: "user-2" }, { isAssignee: true, isReviewer: false, isManager: false });
    expect(targets).toEqual([]);
  });

  it("getDragTargets: Cancelled returns empty array", () => {
    const targets = getDragTargets({ status: "Cancelled", reviewer_id: null }, { isAssignee: true, isReviewer: false, isManager: false });
    expect(targets).toEqual([]);
  });

  it("getDragTargets: Reviewer-only user returns empty array", () => {
    const targets = getDragTargets({ status: "To Do", reviewer_id: "user-2" }, { isAssignee: false, isReviewer: true, isManager: false });
    expect(targets).toEqual([]);
  });

  it("getDragTargets: Unauthorized user returns empty array", () => {
    const targets = getDragTargets({ status: "To Do", reviewer_id: "user-2" }, { isAssignee: false, isReviewer: false, isManager: false });
    expect(targets).toEqual([]);
  });

  it("resolveDragTarget: To Do -> In Progress returns In Progress", () => {
    const result = resolveDragTarget({ status: "To Do", reviewer_id: "user-2", approval_status: "Not submitted" }, "in-progress", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBe("In Progress");
  });

  it("resolveDragTarget: To Do -> Blocked returns Blocked", () => {
    const result = resolveDragTarget({ status: "To Do", reviewer_id: "user-2", approval_status: "Not submitted" }, "blocked", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBe("Blocked");
  });

  it("resolveDragTarget: In Progress with reviewer -> In Review returns Review", () => {
    const result = resolveDragTarget({ status: "In Progress", reviewer_id: "user-2", approval_status: "Not submitted" }, "in-review", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBe("Review");
  });

  it("resolveDragTarget: In Progress with reviewer -> Completed returns null", () => {
    const result = resolveDragTarget({ status: "In Progress", reviewer_id: "user-2", approval_status: "Not submitted" }, "completed", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBeNull();
  });

  it("resolveDragTarget: In Progress without reviewer -> Completed returns Completed", () => {
    const result = resolveDragTarget({ status: "In Progress", reviewer_id: null, approval_status: "Not submitted" }, "completed", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBe("Completed");
  });

  it("resolveDragTarget: Review -> Completed returns null (explicit reviewer action)", () => {
    const result = resolveDragTarget({ status: "Review", reviewer_id: "user-2", approval_status: "Pending" }, "completed", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBeNull();
  });

  it("resolveDragTarget: Review -> Blocked returns Blocked for authorized user", () => {
    const result = resolveDragTarget({ status: "Review", reviewer_id: "user-2", approval_status: "Pending" }, "blocked", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBe("Blocked");
  });

  it("resolveDragTarget: Approved -> Completed returns Completed", () => {
    const result = resolveDragTarget({ status: "Approved", reviewer_id: "user-2", approval_status: "Approved" }, "completed", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBe("Completed");
  });

  it("resolveDragTarget: Blocked -> In Progress returns In Progress", () => {
    const result = resolveDragTarget({ status: "Blocked", reviewer_id: null, approval_status: "Not submitted" }, "in-progress", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBe("In Progress");
  });

  it("resolveDragTarget: Revision Required -> any destination returns null", () => {
    const columns: BoardColumnId[] = ["in-progress", "in-review", "completed", "blocked"];
    for (const col of columns) {
      const result = resolveDragTarget({ status: "Revision Required", reviewer_id: "user-2", approval_status: "Changes requested" }, col, { isAssignee: true, isReviewer: false, isManager: false });
      expect(result).toBeNull();
    }
  });

  it("resolveDragTarget: Completed -> any destination returns null", () => {
    const columns: BoardColumnId[] = ["in-progress", "in-review", "completed", "blocked"];
    for (const col of columns) {
      const result = resolveDragTarget({ status: "Completed", reviewer_id: "user-2", approval_status: "Approved" }, col, { isAssignee: true, isReviewer: false, isManager: false });
      expect(result).toBeNull();
    }
  });

  it("resolveDragTarget: Cancelled -> any destination returns null", () => {
    const columns: BoardColumnId[] = ["in-progress", "in-review", "completed", "blocked"];
    for (const col of columns) {
      const result = resolveDragTarget({ status: "Cancelled", reviewer_id: null, approval_status: "Not submitted" }, col, { isAssignee: true, isReviewer: false, isManager: false });
      expect(result).toBeNull();
    }
  });

  it("resolveDragTarget: Reviewer-only user returns null for work transitions", () => {
    const result = resolveDragTarget({ status: "To Do", reviewer_id: "user-2", approval_status: "Not submitted" }, "in-progress", { isAssignee: false, isReviewer: true, isManager: false });
    expect(result).toBeNull();
  });

  it("resolveDragTarget: Same-column drop returns null", () => {
    const result = resolveDragTarget({ status: "To Do", reviewer_id: "user-2", approval_status: "Not submitted" }, "todo", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBeNull();
  });

  it("resolveDragTarget: Manager user gets same work transitions as assignee", () => {
    const targets = getDragTargets({ status: "To Do", reviewer_id: "user-2" }, { isAssignee: false, isReviewer: false, isManager: true });
    expect(targets).toContain("in-progress");
    expect(targets).toContain("blocked");
  });

  it("resolveDragTarget: Manager can drag to Blocked from eligible statuses", () => {
    const targets = getDragTargets({ status: "To Do", reviewer_id: "user-2" }, { isAssignee: false, isReviewer: false, isManager: true });
    expect(targets).toContain("blocked");
  });

  it("resolveDragTarget: Manager does not get Blocked target from Blocked status", () => {
    const targets = getDragTargets({ status: "Blocked", reviewer_id: null }, { isAssignee: false, isReviewer: false, isManager: true });
    expect(targets).not.toContain("blocked");
  });
});

describe("BoardView - Resolver Logic Tests", () => {
  it("TC-16: Same-column drop is a no-op (resolver returns null, no mutation)", () => {
    const result = resolveDragTarget({ status: "To Do", reviewer_id: "user-2", approval_status: "Not submitted" }, "todo", { isAssignee: true, isReviewer: false, isManager: false });
    expect(result).toBeNull();
  });
});