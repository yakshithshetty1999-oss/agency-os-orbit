import { createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { TTask, TProject, TMember } from "./useTeam";
import { TaskListView } from "./TaskListView";

const { mockSearch } = vi.hoisted(() => ({
  mockSearch: { q: "" },
}));

vi.mock("@/lib/demo/store", () => ({
  useDemo: (selector: (state: { clients: { id: string; name: string }[] }) => unknown) => {
    const state = {
      clients: [{ id: "client-1", name: "Internal" }],
    };
    return typeof selector === "function" ? selector(state) : state;
  },
}));

vi.mock("./useTeam", () => ({
  today: () => "2026-01-20",
}));

vi.mock("@/lib/team/model", () => ({
  isOverdue: (task: { deadline: string | null; status: string }, todayStr: string) => {
    if (!task.deadline) return false;
    const terminalStatuses = ["Completed", "Cancelled", "Approved"];
    return !terminalStatuses.includes(task.status) && task.deadline < todayStr;
  },
}));

vi.mock("@tanstack/react-router", () => ({
  useSearch: () => mockSearch,
}));

const mockProjects = [
  {
    id: "project-1",
    name: "Project Alpha",
    agency_id: "agency-1",
    client_id: "client-1",
    created_at: "",
    created_by: "",
    deadline: null,
    deliverables: "",
    description: "",
    member_ids: [],
    owner_id: "",
    priority: "Medium",
    start_date: null,
    status: "Active",
    updated_at: "",
  },
  {
    id: "project-2",
    name: "Project Beta",
    agency_id: "agency-1",
    client_id: "client-1",
    created_at: "",
    created_by: "",
    deadline: null,
    deliverables: "",
    description: "",
    member_ids: [],
    owner_id: "",
    priority: "Medium",
    start_date: null,
    status: "Active",
    updated_at: "",
  },
] as TProject[];

const mockMembers = [
  {
    id: "member-1",
    user_id: "user-1",
    agency_id: "agency-1",
    display_name: "Alice Smith",
    email: "alice@example.com",
    role_id: "role-1",
    capacity_hours: 40,
    client_ids: [],
    created_at: "",
    department: "Design",
  },
  {
    id: "member-2",
    user_id: "user-2",
    agency_id: "agency-1",
    display_name: "Bob Jones",
    email: "bob@example.com",
    role_id: "role-1",
    capacity_hours: 40,
    client_ids: [],
    created_at: "",
    department: "Engineering",
  },
  {
    id: "member-3",
    user_id: "user-3",
    agency_id: "agency-1",
    display_name: "Carol White",
    email: "carol@example.com",
    role_id: "role-1",
    capacity_hours: 40,
    client_ids: [],
    created_at: "",
    department: "Marketing",
  },
] as TMember[];

function createMockTask(overrides: Partial<TTask> = {}): TTask {
  return {
    id: "task-1",
    title: "Test Task",
    status: "To Do",
    priority: "Medium",
    client_id: "client-1",
    project_id: "project-1",
    assignee_id: "user-1",
    reviewer_id: "user-2",
    start_date: "2026-01-15",
    deadline: "2026-01-30",
    description: "",
    approval_status: "Not submitted",
    created_by: "user-1",
    completed_at: null,
    estimate_hours: 0,
    version: 0,
    ...overrides,
  } as TTask;
}

const defaultTasks = [
  createMockTask({
    id: "task-1",
    title: "Design homepage",
    status: "In Progress",
    priority: "High",
    deadline: "2026-01-20",
    project_id: "project-1",
    assignee_id: "user-1",
    reviewer_id: "user-2",
  }),
  createMockTask({
    id: "task-2",
    title: "Write API docs",
    status: "To Do",
    priority: "Medium",
    deadline: "2026-01-25",
    project_id: "project-2",
    assignee_id: "user-2",
    reviewer_id: "user-3",
  }),
  createMockTask({
    id: "task-3",
    title: "Fix login bug",
    status: "Review",
    priority: "Urgent",
    deadline: "2026-01-18",
    project_id: "project-1",
    assignee_id: "user-3",
    reviewer_id: "user-1",
  }),
];

const defaultProps = {
  tasks: defaultTasks,
  onTaskSelect: vi.fn(),
  projects: mockProjects,
  members: mockMembers,
};

function getBodyRows(): HTMLElement[] {
  return screen.getAllByRole("row").slice(1) as HTMLElement[];
}

describe("TaskListView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearch.q = "";
  });

  it("renders all ten required columns", () => {
    render(createElement(TaskListView, defaultProps));

    const headers = screen.getAllByRole("columnheader");
    expect(headers).toHaveLength(10);

    [
      "Title",
      "Status",
      "Priority",
      "Client / Brand",
      "Project",
      "Assignee",
      "Reviewer",
      "Start",
      "Deadline",
      "Overdue",
    ].forEach((label) => {
      expect(
        screen.getByRole("columnheader", { name: new RegExp(label, "i") }),
      ).toBeInTheDocument();
    });
  });

  it("renders all supplied tasks", () => {
    render(createElement(TaskListView, defaultProps));

    expect(screen.getByText("Design homepage")).toBeInTheDocument();
    expect(screen.getByText("Write API docs")).toBeInTheDocument();
    expect(screen.getByText("Fix login bug")).toBeInTheDocument();
  });

  it("renders actual stored task statuses", () => {
    render(createElement(TaskListView, defaultProps));

    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("To Do")).toBeInTheDocument();
    expect(screen.getByText("Review")).toBeInTheDocument();
  });

  it("renders priority badges", () => {
    render(createElement(TaskListView, defaultProps));

    expect(screen.getByText("Urgent")).toBeInTheDocument();
    expect(screen.getByText("High")).toBeInTheDocument();
    expect(screen.getByText("Medium")).toBeInTheDocument();
  });

  it("sorts by deadline ascending by default", () => {
    render(createElement(TaskListView, defaultProps));

    const rows = getBodyRows();

    expect(within(rows[0]!).getByText("Fix login bug")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("Design homepage")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("Write API docs")).toBeInTheDocument();
  });

  it("sorts by title when the Title header is clicked", () => {
    render(createElement(TaskListView, defaultProps));

    fireEvent.click(screen.getByRole("columnheader", { name: /Title/i }));

    const rows = getBodyRows();

    expect(within(rows[0]!).getByText("Design homepage")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("Fix login bug")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("Write API docs")).toBeInTheDocument();
  });

  it("toggles sort direction when the same header is clicked again", () => {
    render(createElement(TaskListView, defaultProps));

    const titleHeader = screen.getByRole("columnheader", { name: /Title/i });

    fireEvent.click(titleHeader);
    fireEvent.click(titleHeader);

    const rows = getBodyRows();

    expect(within(rows[0]!).getByText("Write API docs")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("Design homepage")).toBeInTheDocument();
  });

  it("sorts projects by readable project names", () => {
    const tasks = [
      createMockTask({
        id: "beta-task",
        title: "Beta task",
        project_id: "project-2",
        deadline: "2026-01-15",
      }),
      createMockTask({
        id: "alpha-task",
        title: "Alpha task",
        project_id: "project-1",
        deadline: "2026-01-20",
      }),
    ];

    render(createElement(TaskListView, { ...defaultProps, tasks }));

    fireEvent.click(screen.getByRole("columnheader", { name: /Project/i }));

    const rows = getBodyRows();

    expect(within(rows[0]!).getByText("Alpha task")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("Beta task")).toBeInTheDocument();
  });

  it("sorts assignees by readable member names", () => {
    const tasks = [
      createMockTask({
        id: "bob-task",
        title: "Bob task",
        assignee_id: "user-2",
      }),
      createMockTask({
        id: "alice-task",
        title: "Alice task",
        assignee_id: "user-1",
      }),
    ];

    render(createElement(TaskListView, { ...defaultProps, tasks }));

    fireEvent.click(screen.getByRole("columnheader", { name: /Assignee/i }));

    const rows = getBodyRows();

    expect(within(rows[0]!).getByText("Alice task")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("Bob task")).toBeInTheDocument();
  });

  it("calls onTaskSelect when a task row is clicked", () => {
    const onTaskSelect = vi.fn();

    render(createElement(TaskListView, { ...defaultProps, onTaskSelect }));

    fireEvent.click(getBodyRows()[0]!);

    expect(onTaskSelect).toHaveBeenCalledWith("task-3");
  });

  it("displays project names instead of project UUIDs", () => {
    render(createElement(TaskListView, defaultProps));

    expect(screen.getAllByText("Project Alpha").length).toBeGreaterThan(0);
    expect(screen.getByText("Project Beta")).toBeInTheDocument();
    expect(screen.queryByText("project-1")).not.toBeInTheDocument();
    expect(screen.queryByText("project-2")).not.toBeInTheDocument();
  });

  it("displays the correct assignee name in the Assignee column", () => {
    render(createElement(TaskListView, defaultProps));

    const row = screen.getByRole("row", { name: /Write API docs/i });
    const cells = within(row).getAllByRole("cell");

    expect(cells[5]).toHaveTextContent("Bob Jones");
    expect(screen.queryByText("user-2")).not.toBeInTheDocument();
  });

  it("displays the correct reviewer name in the Reviewer column", () => {
    render(createElement(TaskListView, defaultProps));

    const row = screen.getByRole("row", { name: /Write API docs/i });
    const cells = within(row).getAllByRole("cell");

    expect(cells[6]).toHaveTextContent("Carol White");
    expect(screen.queryByText("user-3")).not.toBeInTheDocument();
  });

  it("handles a task without a project reference", () => {
    render(
      createElement(TaskListView, {
        ...defaultProps,
        tasks: [createMockTask({ id: "no-project", project_id: null })],
      }),
    );

    const row = screen.getByRole("row", { name: /Test Task/i });
    const projectCell = within(row).getAllByRole("cell")[4]!;

    expect(projectCell.textContent?.trim()).not.toBe("");
  });

  it("displays Unassigned when assignee or reviewer is missing", () => {
    render(
      createElement(TaskListView, {
        ...defaultProps,
        tasks: [createMockTask({ assignee_id: null, reviewer_id: null })],
      }),
    );

    expect(screen.getAllByText("Unassigned")).toHaveLength(2);
  });

  it("displays a fallback for an unknown project reference", () => {
    render(
      createElement(TaskListView, {
        ...defaultProps,
        tasks: [createMockTask({ id: "unknown-project-task", project_id: "unknown-project" })],
        projects: [],
      }),
    );

    expect(screen.getByText("Unknown project")).toBeInTheDocument();
    expect(screen.queryByText("unknown-project")).not.toBeInTheDocument();
  });

  it("displays a fallback for unknown member references", () => {
    render(
      createElement(TaskListView, {
        ...defaultProps,
        tasks: [
          createMockTask({
            id: "unknown-member-task",
            assignee_id: "unknown-user",
            reviewer_id: "unknown-reviewer",
          }),
        ],
        members: [],
      }),
    );

    expect(screen.getAllByText("Unknown member")).toHaveLength(2);
    expect(screen.queryByText("unknown-user")).not.toBeInTheDocument();
    expect(screen.queryByText("unknown-reviewer")).not.toBeInTheDocument();
  });

  it("filters tasks using the q search parameter", () => {
    mockSearch.q = "api";

    render(createElement(TaskListView, defaultProps));

    expect(screen.getByText("Write API docs")).toBeInTheDocument();
    expect(screen.queryByText("Design homepage")).not.toBeInTheDocument();
    expect(screen.queryByText("Fix login bug")).not.toBeInTheDocument();
  });

  it("does not render its own duplicate search input", () => {
    render(createElement(TaskListView, defaultProps));

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("shows the overdue indicator for an overdue open task", () => {
    render(
      createElement(TaskListView, {
        ...defaultProps,
        tasks: [
          createMockTask({
            id: "overdue-task",
            title: "Overdue task",
            status: "To Do",
            deadline: "2020-01-01",
          }),
        ],
      }),
    );

    expect(screen.getAllByText("Overdue").length).toBeGreaterThan(1);
  });

  it("does not show an overdue indicator for a completed task", () => {
    render(
      createElement(TaskListView, {
        ...defaultProps,
        tasks: [
          createMockTask({
            id: "completed-task",
            title: "Completed task",
            status: "Completed",
            deadline: "2020-01-01",
          }),
        ],
      }),
    );

    expect(screen.getAllByText("Overdue")).toHaveLength(1);
  });

  it("shows the empty state when no tasks match", () => {
    render(createElement(TaskListView, { ...defaultProps, tasks: [] }));

    expect(screen.getByText("No tasks match the current filters.")).toBeInTheDocument();
  });

  it("renders the horizontal scrolling container", () => {
    render(createElement(TaskListView, defaultProps));

    const table = screen.getByRole("table");

    expect(table.parentElement).toHaveClass("overflow-x-auto");
  });

  it("keeps a minimum table width for horizontal scrolling", () => {
    render(createElement(TaskListView, defaultProps));

    expect(screen.getByRole("table")).toHaveClass("min-w-[900px]");
  });
});