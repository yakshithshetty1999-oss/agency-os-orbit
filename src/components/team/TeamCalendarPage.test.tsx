import { describe, expect, it, vi, beforeEach } from "vitest";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { TeamCalendarPage } from "./TeamCalendarPage";

const MOCK_MEETINGS = [
  {
    id: "m1",
    title: "ROZ Health weekly sync",
    clientId: "roz-health",
    type: "Client",
    date: "2026-11-23",
    time: "11:00",
    participants: ["Priya Nair", "Neha Kulkarni"],
    notes: "BFCM pacing, budget increase approval.",
    followUps: ["Send pacing sheet"],
  },
  {
    id: "m2",
    title: "Aora Spectrum QBR",
    clientId: "aora-spectrum",
    type: "Client",
    date: "2026-11-26",
    time: "15:30",
    participants: ["Arjun Rao", "Yakshith Shetty"],
    notes: "",
    followUps: [],
  },
  {
    id: "m3",
    title: "Creative standup",
    type: "Internal",
    date: "2026-11-24",
    time: "10:00",
    participants: ["Zoya Khan", "Neha Kulkarni", "Rahul Verma"],
    notes: "Review winning hooks across accounts.",
    followUps: [],
  },
  {
    id: "m4",
    title: "The Gut Odos - CPA escalation",
    clientId: "gut-odos",
    type: "Client",
    date: "2026-11-22",
    time: "12:00",
    participants: ["Arjun Rao", "Rahul Verma", "Yakshith Shetty"],
    notes: "",
    followUps: ["Share checkout funnel analysis"],
  },
  {
    id: "m5",
    title: "Kaveri Naturals kickoff",
    clientId: "kaveri-naturals",
    type: "Client",
    date: "2026-11-04",
    time: "14:00",
    participants: ["Neha Kulkarni", "Divya Menon"],
    notes: "Agreed on 60-day test budget 1.5L/month. Pixel setup pending.",
    followUps: ["Pixel & CAPI verification"],
  },
  {
    id: "m6",
    title: "Monthly finance review",
    type: "Internal",
    date: "2026-11-28",
    time: "17:00",
    participants: ["Yakshith Shetty", "Karthik Iyer"],
    notes: "",
    followUps: [],
  },
  {
    id: "m7",
    title: "Evolving Apes creative review",
    clientId: "evolving-apes",
    type: "Client",
    date: "2026-11-25",
    time: "16:00",
    participants: ["Zoya Khan", "Priya Nair"],
    notes: "",
    followUps: [],
  },
];

const MOCK_CLIENTS = [
  {
    id: "roz-health",
    name: "ROZ Health",
    industry: "Nutrition & Supplements",
    status: "Active",
    manager: "Priya Nair",
    services: ["Meta Ads", "Google Ads", "Creative", "Email"],
    retainer: 150000,
    adBudget: 700000,
    spend: 650000,
    revenue: 1950000,
    purchases: 1625,
    impressions: 5900000,
    clicks: 70800,
    contractStart: "2025-06-01",
    contractEnd: "2027-05-31",
    website: "rozhealth.in",
    city: "Gurugram",
    color: "oklch(0.55 0.12 150)",
    contacts: [
      { name: "Kabir Sethi", role: "CEO", email: "kabir@rozhealth.in", phone: "+91 98110 90876" },
      {
        name: "Ananya Das",
        role: "Growth Manager",
        email: "ananya@rozhealth.in",
        phone: "+91 97170 22109",
      },
    ],
    costs: { employee: 71000, software: 9000, other: 6000 },
    notes: [
      "Largest account. Weekly sync on Mondays 11am.",
      "Considering expansion to quick-commerce ads.",
    ],
  },
  {
    id: "aora-spectrum",
    name: "Aora Spectrum",
    industry: "Skincare",
    status: "Active",
    manager: "Arjun Rao",
    services: ["Meta Ads", "Google Ads", "Reporting"],
    retainer: 85000,
    adBudget: 320000,
    spend: 280000,
    revenue: 812000,
    purchases: 580,
    impressions: 2410000,
    clicks: 31330,
    contractStart: "2025-11-15",
    contractEnd: "2026-12-14",
    website: "aoraspectrum.com",
    city: "Mumbai",
    color: "oklch(0.55 0.12 300)",
    contacts: [
      {
        name: "Meera Iyer",
        role: "CMO",
        email: "meera@aoraspectrum.com",
        phone: "+91 98200 55667",
      },
    ],
    costs: { employee: 38000, software: 6000, other: 4000 },
    notes: [
      "Contract renewal due 14 Dec - prepare QBR deck.",
      "Strong on Google Shopping; test Advantage+ on Meta.",
    ],
  },
];

const MOCK_TASKS = [
  {
    id: "t1",
    title: "Meta Ads account audit",
    client_id: "kaveri-naturals",
    assignee_id: "user-4",
    reviewer_id: "user-1",
    status: "In Progress",
    priority: "High",
    deadline: "2026-11-23",
    project_id: "project-3",
  },
  {
    id: "t2",
    title: "Creative research - winter drop",
    client_id: "evolving-apes",
    assignee_id: "user-6",
    reviewer_id: "user-1",
    status: "In Progress",
    priority: "High",
    deadline: "2026-11-24",
    project_id: "project-1",
  },
  {
    id: "t3",
    title: "Campaign launch - Black Friday",
    client_id: "roz-health",
    assignee_id: "user-2",
    reviewer_id: "user-1",
    status: "Review",
    priority: "Urgent",
    deadline: "2026-11-25",
    project_id: "project-2",
  },
  {
    id: "t4",
    title: "Weekly performance report",
    client_id: "aora-spectrum",
    assignee_id: "user-3",
    reviewer_id: "user-2",
    status: "Not Started",
    priority: "Medium",
    deadline: "2026-11-24",
    project_id: null,
  },
  {
    id: "t5",
    title: "Landing page review",
    client_id: "gut-odos",
    assignee_id: "user-5",
    reviewer_id: "user-1",
    status: "Not Started",
    priority: "High",
    deadline: "2026-11-19",
    project_id: null,
  },
  {
    id: "t6",
    title: "Client meeting - QBR prep",
    client_id: "aora-spectrum",
    assignee_id: "user-3",
    reviewer_id: "user-2",
    status: "In Progress",
    priority: "Medium",
    deadline: "2026-11-27",
    project_id: null,
  },
  {
    id: "t7",
    title: "Retargeting campaign setup",
    client_id: "evolving-apes",
    assignee_id: "user-2",
    reviewer_id: "user-1",
    status: "Not Started",
    priority: "High",
    deadline: "2026-11-20",
    project_id: "project-1",
  },
  {
    id: "t8",
    title: "UGC script batch #4",
    client_id: "roz-health",
    assignee_id: "user-6",
    reviewer_id: "user-2",
    status: "Completed",
    priority: "Medium",
    deadline: "2026-11-18",
    project_id: "project-2",
  },
  {
    id: "t9",
    title: "Monthly performance report",
    client_id: "roz-health",
    assignee_id: "user-2",
    reviewer_id: "user-1",
    status: "Not Started",
    priority: "Medium",
    deadline: "2026-12-02",
    project_id: null,
  },
  {
    id: "t10",
    title: "Checkout funnel analysis",
    client_id: "gut-odos",
    assignee_id: "user-5",
    reviewer_id: "user-1",
    status: "Review",
    priority: "High",
    deadline: "2026-11-22",
    project_id: null,
  },
  {
    id: "t11",
    title: "Pixel & CAPI verification",
    client_id: "kaveri-naturals",
    assignee_id: "user-8",
    reviewer_id: "user-1",
    status: "Not Started",
    priority: "Urgent",
    deadline: "2026-11-21",
    project_id: "project-3",
  },
  {
    id: "t12",
    title: "Static ad variations - serum",
    client_id: "aora-spectrum",
    assignee_id: "user-6",
    reviewer_id: "user-3",
    status: "Completed",
    priority: "Low",
    deadline: "2026-11-15",
    project_id: null,
  },
  {
    id: "tc1",
    title: "Cancelled campaign analysis",
    client_id: "kaveri-naturals",
    assignee_id: "user-1",
    reviewer_id: "user-1",
    status: "Cancelled",
    priority: "Medium",
    deadline: "2026-11-20",
    project_id: null,
  },
];

const MOCK_PROJECTS = [
  {
    id: "project-1",
    name: "Q4 Creative Refresh",
    agency_id: "agency-1",
    client_id: "evolving-apes",
    created_at: "2026-10-01",
    created_by: "user-1",
    deadline: "2026-12-31",
    deliverables: "6 static ads, 4 reels, 2 carousel ads",
    description: "Winter creative refresh for Evolving Apes",
    member_ids: ["user-1", "user-2", "user-6"],
    owner_id: "user-1",
    priority: "High",
    start_date: "2026-10-15",
    status: "Active",
    updated_at: "2026-11-01",
  },
  {
    id: "project-2",
    name: "BFCM 2026",
    agency_id: "agency-1",
    client_id: "roz-health",
    created_at: "2026-10-01",
    created_by: "user-2",
    deadline: "2026-11-30",
    deliverables: "BFCM campaign assets",
    description: "Black Friday Cyber Monday campaign",
    member_ids: ["user-2", "user-4"],
    owner_id: "user-2",
    priority: "Urgent",
    start_date: "2026-11-01",
    status: "Active",
    updated_at: "2026-11-01",
  },
  {
    id: "project-3",
    name: "Onboarding",
    agency_id: "agency-1",
    client_id: "kaveri-naturals",
    created_at: "2026-11-01",
    created_by: "user-4",
    deadline: "2026-12-31",
    deliverables: "Onboarding tasks",
    description: "Onboarding project",
    member_ids: ["user-4", "user-8"],
    owner_id: "user-4",
    priority: "High",
    start_date: "2026-11-01",
    status: "Active",
    updated_at: "2026-11-01",
  },
];

const MOCK_MILESTONES = [
  {
    id: "ms1",
    title: "Creative concepts approved",
    project_id: "project-1",
    due: "2026-11-20",
    description: "All creative concepts approved by client",
    status: "Completed",
    done: true,
    agency_id: "agency-1",
  },
  {
    id: "ms2",
    title: "Creative production complete",
    project_id: "project-1",
    due: "2026-11-25",
    description: "All creative assets produced and reviewed",
    status: "In Progress",
    done: false,
    agency_id: "agency-1",
  },
  {
    id: "ms3",
    title: "BFCM campaign launch",
    project_id: "project-2",
    due: "2026-11-25",
    description: "BFCM campaign goes live",
    status: "Not Started",
    done: false,
    agency_id: "agency-1",
  },
  {
    id: "ms4",
    title: "Client onboarding complete",
    project_id: "project-3",
    due: "2026-11-10",
    description: "Kaveri Naturals onboarding complete",
    status: "Completed",
    done: true,
    agency_id: "agency-1",
  },
  {
    id: "ms5",
    title: "Unrelated project milestone",
    project_id: "project-99",
    due: "2026-11-22",
    description: "Unrelated milestone",
    status: "In Progress",
    done: false,
    agency_id: "agency-1",
  },
];

// The calendar must only receive the approved availability projection:
// user_id + dates. No private category or note fields exist here.
const MOCK_LEAVE_AVAILABILITY = [
  {
    user_id: "user-1",
    start_date: "2026-11-20",
    end_date: "2026-11-22",
  },
  {
    user_id: "user-2",
    start_date: "2026-11-25",
    end_date: "2026-11-26",
  },
  {
    user_id: "user-3",
    start_date: "2026-11-20",
    end_date: "2026-11-22",
  },
];

const MOCK_MEMBERS = [
  {
    id: "m1",
    user_id: "user-1",
    agency_id: "agency-1",
    display_name: "Yakshith Shetty",
    email: "yakshith@northwind.agency",
    role_id: "role-1",
    capacity_hours: 55,
    score: 94,
    monthlyCost: 0,
    client_ids: ["evolving-apes", "aora-spectrum", "roz-health", "gut-odos", "kaveri-naturals"],
    created_at: "",
    department: "Management",
  },
  {
    id: "m2",
    user_id: "user-2",
    agency_id: "agency-1",
    display_name: "Priya Nair",
    email: "priya@northwind.agency",
    role_id: "role-2",
    capacity_hours: 88,
    score: 91,
    monthlyCost: 140000,
    client_ids: ["evolving-apes", "roz-health"],
    created_at: "",
    department: "Marketing",
  },
  {
    id: "m3",
    user_id: "user-3",
    agency_id: "agency-1",
    display_name: "Arjun Rao",
    email: "arjun@northwind.agency",
    role_id: "role-3",
    capacity_hours: 76,
    score: 84,
    monthlyCost: 95000,
    client_ids: ["aora-spectrum", "gut-odos"],
    created_at: "",
    department: "Account Management",
  },
  {
    id: "m4",
    user_id: "user-4",
    agency_id: "agency-1",
    display_name: "Neha Kulkarni",
    email: "neha@northwind.agency",
    role_id: "role-4",
    capacity_hours: 92,
    score: 89,
    monthlyCost: 110000,
    client_ids: ["roz-health", "kaveri-naturals", "evolving-apes"],
    created_at: "",
    department: "Performance Marketing",
  },
  {
    id: "m5",
    user_id: "user-5",
    agency_id: "agency-1",
    display_name: "Rahul Verma",
    email: "rahul@northwind.agency",
    role_id: "role-5",
    capacity_hours: 64,
    score: 80,
    monthlyCost: 90000,
    client_ids: ["aora-spectrum", "gut-odos"],
    created_at: "",
    department: "Performance Marketing",
  },
  {
    id: "m6",
    user_id: "user-6",
    agency_id: "agency-1",
    display_name: "Zoya Khan",
    email: "zoya@northwind.agency",
    role_id: "role-6",
    capacity_hours: 81,
    score: 93,
    monthlyCost: 100000,
    client_ids: ["evolving-apes", "aora-spectrum", "roz-health"],
    created_at: "",
    department: "Creative",
  },
  {
    id: "m7",
    user_id: "user-7",
    agency_id: "agency-1",
    display_name: "Karthik Iyer",
    email: "karthik@northwind.agency",
    role_id: "role-7",
    capacity_hours: 45,
    score: 88,
    monthlyCost: 85000,
    client_ids: [],
    created_at: "",
    department: "Finance",
  },
  {
    id: "m8",
    user_id: "user-8",
    agency_id: "agency-1",
    display_name: "Divya Menon",
    email: "divya@northwind.agency",
    role_id: "role-8",
    capacity_hours: 50,
    score: 86,
    monthlyCost: 60000,
    client_ids: ["kaveri-naturals"],
    created_at: "",
    department: "Admin",
  },
];

const MOCK_ROLE = {
  id: "role-1",
  agency_id: "agency-1",
  name: "Agency Owner",
  permissions: [
    "tasks.view_all",
    "dashboard.view",
    "projects.manage",
    "tasks.create_any",
    "tasks.review",
  ],
  is_system: true,
  created_at: "2026-01-01",
};

const MOCK_AGENCY = {
  id: "agency-1",
  name: "Northwind Agency",
  created_at: "2026-01-01",
};

const NAME_MAP: Record<string, string> = {
  "user-1": "Yakshith Shetty",
  "user-2": "Priya Nair",
  "user-3": "Arjun Rao",
  "user-4": "Neha Kulkarni",
  "user-5": "Rahul Verma",
  "user-6": "Zoya Khan",
  "user-7": "Karthik Iyer",
  "user-8": "Divya Menon",
};

function getNameOf(id: string) {
  return NAME_MAP[id] || (id ? "Former member" : "Unassigned");
}

const MOCK_TEAM_DATA = {
  agency: MOCK_AGENCY,
  me: MOCK_MEMBERS[0],
  role: MOCK_ROLE,
  roles: [MOCK_ROLE],
  members: MOCK_MEMBERS,
  tasks: MOCK_TASKS,
  projects: MOCK_PROJECTS,
  milestones: MOCK_MILESTONES,
  leave: [],
  leaveAvailability: MOCK_LEAVE_AVAILABILITY,
  notifications: [],
  announcements: [],
  invites: [],
};

const mockUseTeam = {
  user: { id: "user-1", email: "yakshith@northwind.agency" },
  data: MOCK_TEAM_DATA,
  state: "ready",
  error: null,
  reload: vi.fn(),
  can: (p: string) =>
    [
      "tasks.view_all",
      "dashboard.view",
      "projects.manage",
      "tasks.create_any",
      "tasks.review",
    ].includes(p),
  nameOf: getNameOf,
};

let mockUseTeamValue = mockUseTeam;

type DemoMockState = {
  meetings: typeof MOCK_MEETINGS;
  clients: typeof MOCK_CLIENTS;
};

vi.mock("@/lib/demo/store", () => ({
  useDemo: <T,>(selector: (state: DemoMockState) => T): T =>
    selector({ meetings: MOCK_MEETINGS, clients: MOCK_CLIENTS }),
}));

vi.mock("./useTeam", () => ({
  today: () => "2026-11-20",
  weekStart: () => "2026-11-16",
  useTeam: () => mockUseTeamValue,
}));

vi.mock("@/lib/team/model", () => ({
  TASK_STATUSES: [
    "To Do",
    "In Progress",
    "Review",
    "Revision Required",
    "Approved",
    "Completed",
    "Blocked",
    "Cancelled",
  ],
  PRIORITIES: ["Low", "Medium", "High", "Urgent"],
  isOverdue: (task: { deadline: string | null; status: string }, todayStr: string) => {
    if (!task.deadline) return false;
    const open = !["Completed", "Cancelled", "Approved"].includes(task.status);
    return open && task.deadline < todayStr;
  },
}));

type MockSearchUpdater = (previous: Record<string, unknown>) => Record<string, unknown>;

type MockLinkProps = {
  children: ReactNode;
  to: string;
  search?: MockSearchUpdater;
  replace?: boolean;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children">;

vi.mock("@tanstack/react-router", () => ({
  useSearch: () => ({}),
  useNavigate: () => vi.fn(),
  Link: ({ children, to, search, replace, ...rest }: MockLinkProps) => {
    let href = to;
    if (search) {
      const params = new URLSearchParams();
      Object.entries(search({})).forEach(([key, value]) => {
        params.set(key, String(value));
      });
      href += `?${params.toString()}`;
    }
    // The mock uses a native anchor; replace is intentionally not simulated.
    void replace;
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

// Helper to find the Team view button in the header (not WorkspaceNav)
function getHeaderTeamViewButton(): HTMLElement {
  const buttons = screen.getAllByRole("button", { name: /Team view/i });
  const button =
    buttons.find(
      (candidate) =>
        candidate.className.includes("bg-primary") || candidate.className.includes("border-input"),
    ) ?? buttons[0];

  if (!button) {
    throw new Error("Team View button not found");
  }

  return button;
}

function getHeaderMyCalendarButton(): HTMLElement {
  const buttons = screen.getAllByRole("button", { name: /My calendar/i });
  const button =
    buttons.find(
      (candidate) =>
        candidate.className.includes("bg-primary") || candidate.className.includes("border-input"),
    ) ?? buttons[0];

  if (!button) {
    throw new Error("My Calendar button not found");
  }

  return button;
}

describe("TeamCalendarPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseTeamValue = mockUseTeam;
  });

  describe("My Calendar view", () => {
    it("shows tasks assigned to the current user", () => {
      render(<TeamCalendarPage />);
      expect(screen.getAllByText(/Meta Ads account audit/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Creative research - winter drop/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Campaign launch - Black Friday/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Landing page review/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Retargeting campaign setup/).length).toBeGreaterThan(0);
    });

    it("shows tasks where the current user is the reviewer", () => {
      render(<TeamCalendarPage />);
      expect(screen.getAllByText(/Campaign launch - Black Friday/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Checkout funnel analysis/).length).toBeGreaterThan(0);
    });

    it("excludes unrelated users' tasks", () => {
      render(<TeamCalendarPage />);
      expect(screen.queryByText(/UGC script batch #4/)).not.toBeInTheDocument();
      expect(screen.queryByText(/Weekly performance report/)).not.toBeInTheDocument();
    });

    it("excludes cancelled tasks from My Calendar and Team View", () => {
      render(<TeamCalendarPage />);

      // The fixture is assigned to and reviewed by the current user, so it
      // would be visible in My Calendar unless Cancelled tasks are excluded.
      expect(screen.queryByText(/Cancelled campaign analysis/)).not.toBeInTheDocument();

      // Team View must exclude the same Cancelled task as well.
      fireEvent.click(getHeaderTeamViewButton());
      expect(screen.queryByText(/Cancelled campaign analysis/)).not.toBeInTheDocument();
    });

    it("shows milestones for projects owned by the current user", () => {
      render(<TeamCalendarPage />);
      expect(screen.getAllByText("◆ Creative concepts approved").length).toBeGreaterThan(0);
      expect(screen.getAllByText("◆ Creative production complete").length).toBeGreaterThan(0);
    });

    it("shows milestones for projects where the current user is a member", () => {
      render(<TeamCalendarPage />);
      expect(screen.getAllByText("◆ Creative concepts approved").length).toBeGreaterThan(0);
      expect(screen.getAllByText("◆ Creative production complete").length).toBeGreaterThan(0);
    });

    it("excludes milestones belonging to unrelated projects", () => {
      render(<TeamCalendarPage />);
      expect(screen.queryByText("◆ Unrelated project milestone")).not.toBeInTheDocument();
    });

    it("shows meetings involving the current user", () => {
      render(<TeamCalendarPage />);
      expect(screen.getByText("Aora Spectrum QBR")).toBeInTheDocument();
      expect(screen.getByText("The Gut Odos - CPA escalation")).toBeInTheDocument();
      expect(screen.getByText("Monthly finance review")).toBeInTheDocument();
    });

    it("excludes meetings not involving the current user", () => {
      render(<TeamCalendarPage />);
      expect(screen.queryByText("ROZ Health weekly sync")).not.toBeInTheDocument();
      expect(screen.queryByText("Creative standup")).not.toBeInTheDocument();
      expect(screen.queryByText("Kaveri Naturals kickoff")).not.toBeInTheDocument();
      expect(screen.queryByText("Evolving Apes creative review")).not.toBeInTheDocument();
    });

    it("shows only the current user's approved availability", () => {
      render(<TeamCalendarPage />);
      expect(screen.getAllByText(/Yakshith Shetty.*On leave/).length).toBeGreaterThan(0);
      expect(screen.queryByText(/Priya Nair.*On leave/)).not.toBeInTheDocument();
      expect(screen.queryByText(/Arjun Rao.*On leave/)).not.toBeInTheDocument();
      // Private categories and notes must never reach either calendar scope.
      // ("Sick leave" and "Holiday" remain visible only as options in the request form.)
      expect(screen.queryByText(/Priya Nair.*Sick leave/)).not.toBeInTheDocument();
      expect(screen.queryByText(/Personal leave/)).not.toBeInTheDocument();
      expect(screen.queryByText(/Arjun Rao.*Holiday/)).not.toBeInTheDocument();
    });

    it("does not show monthly summary panel", () => {
      render(<TeamCalendarPage />);
      expect(screen.queryByText("Monthly Summary")).not.toBeInTheDocument();
    });

    it("does not show member filter", () => {
      render(<TeamCalendarPage />);
      expect(screen.queryByLabelText("Filter events by team member")).not.toBeInTheDocument();
    });
  });

  describe("Team View", () => {
    beforeEach(() => {
      render(<TeamCalendarPage />);
      const teamViewButton = getHeaderTeamViewButton();
      fireEvent.click(teamViewButton);
    });

    it("shows team-wide heading", () => {
      expect(screen.getByText("Team Calendar")).toBeInTheDocument();
    });

    it("shows monthly summary panel with four metrics", () => {
      expect(screen.getByText("Monthly Summary")).toBeInTheDocument();
      expect(screen.getByText("Tasks")).toBeInTheDocument();
      expect(screen.getByText("Milestones")).toBeInTheDocument();
      expect(screen.getByText("Meetings")).toBeInTheDocument();
      expect(screen.getByText("Leave / Unavailability")).toBeInTheDocument();
    });

    it("monthly summary counts match filtered events for November 2026", () => {
      const tasksCard = screen.getByText("Tasks").closest("div");
      expect(tasksCard).toHaveTextContent("11");

      const milestonesCard = screen.getByText("Milestones").closest("div");
      expect(milestonesCard).toHaveTextContent("4");

      const meetingsCard = screen.getByText("Meetings").closest("div");
      expect(meetingsCard).toHaveTextContent("7");

      const leaveCard = screen.getByText("Leave / Unavailability").closest("div");
      expect(leaveCard).toHaveTextContent("8");
    });

    it("shows member filter with all team members", () => {
      expect(screen.getByLabelText("Filter events by team member")).toBeInTheDocument();
      const select = screen.getByLabelText("Filter events by team member");
      fireEvent.click(select);
      const dropdown = screen.getByRole("listbox");
      expect(within(dropdown).getByText("All members")).toBeInTheDocument();
      expect(within(dropdown).getByText("Yakshith Shetty")).toBeInTheDocument();
      expect(within(dropdown).getByText("Priya Nair")).toBeInTheDocument();
      expect(within(dropdown).getByText("Arjun Rao")).toBeInTheDocument();
      expect(within(dropdown).getByText("Neha Kulkarni")).toBeInTheDocument();
      expect(within(dropdown).getByText("Rahul Verma")).toBeInTheDocument();
      expect(within(dropdown).getByText("Zoya Khan")).toBeInTheDocument();
      expect(within(dropdown).getByText("Karthik Iyer")).toBeInTheDocument();
      expect(within(dropdown).getByText("Divya Menon")).toBeInTheDocument();
    });

    it("shows all authorised team tasks due in the selected month, excluding cancelled tasks", () => {
      expect(screen.getAllByText(/Meta Ads account audit/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Creative research - winter drop/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Campaign launch - Black Friday/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Weekly performance report/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Landing page review/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Retargeting campaign setup/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/UGC script batch #4/).length).toBeGreaterThan(0);
      expect(screen.queryByText(/Monthly performance report/)).not.toBeInTheDocument();
      expect(screen.getAllByText(/Checkout funnel analysis/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Pixel & CAPI verification/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Static ad variations - serum/).length).toBeGreaterThan(0);
    });

    it("shows all authorised agency milestones with due dates", () => {
      expect(screen.getAllByText("◆ Creative concepts approved").length).toBeGreaterThan(0);
      expect(screen.getAllByText("◆ Creative production complete").length).toBeGreaterThan(0);
      expect(screen.getAllByText("◆ BFCM campaign launch").length).toBeGreaterThan(0);
      expect(screen.getAllByText("◆ Client onboarding complete").length).toBeGreaterThan(0);
    });

    it("shows all authorised team meetings", () => {
      expect(screen.getByText("ROZ Health weekly sync")).toBeInTheDocument();
      expect(screen.getByText("Aora Spectrum QBR")).toBeInTheDocument();
      expect(screen.getByText("Creative standup")).toBeInTheDocument();
      expect(screen.getByText("The Gut Odos - CPA escalation")).toBeInTheDocument();
      expect(screen.getByText("Kaveri Naturals kickoff")).toBeInTheDocument();
      expect(screen.getByText("Monthly finance review")).toBeInTheDocument();
      expect(screen.getByText("Evolving Apes creative review")).toBeInTheDocument();
    });

    it("shows all authorised approved team availability", () => {
      expect(screen.getAllByText(/Yakshith Shetty.*On leave/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Priya Nair.*On leave/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Arjun Rao.*On leave/).length).toBeGreaterThan(0);
      expect(screen.queryByText(/Priya Nair.*Sick leave/)).not.toBeInTheDocument();
      expect(screen.queryByText(/Personal leave/)).not.toBeInTheDocument();
      expect(screen.queryByText(/Arjun Rao.*Holiday/)).not.toBeInTheDocument();
    });

    it("the Team View control is available when the user has tasks.view_all", () => {
      render(<TeamCalendarPage />);
      const teamViewButton = getHeaderTeamViewButton();
      expect(teamViewButton).toBeInTheDocument();
    });
  });

  describe("Member filtering in Team View", () => {
    beforeEach(() => {
      render(<TeamCalendarPage />);
      const teamViewButton = getHeaderTeamViewButton();
      fireEvent.click(teamViewButton);
    });

    it("All Members displays all team events", () => {
      expect(screen.getAllByText(/Meta Ads account audit/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Weekly performance report/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/UGC script batch #4/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Priya Nair.*On leave/).length).toBeGreaterThan(0);
      expect(screen.getByText("ROZ Health weekly sync")).toBeInTheDocument();
      expect(screen.getAllByText("◆ Creative concepts approved").length).toBeGreaterThan(0);
    });

    it("selecting one member filters relevant tasks (assignee_id or reviewer_id)", () => {
      const memberFilter = screen.getByLabelText("Filter events by team member");
      fireEvent.click(memberFilter);
      const dropdown = screen.getByRole("listbox");
      const priyaOption = within(dropdown).getByText("Priya Nair");
      fireEvent.click(priyaOption);

      // Priya Nair (user-2) is assignee for t3, t7, t9(Dec) = 2 in Nov
      // and reviewer for t4, t6, t8 = 3 in Nov
      // Unique tasks in Nov: t3, t4, t6, t7, t8 = 5 tasks
      const taskTitles = [
        "Campaign launch - Black Friday",
        "Weekly performance report",
        "Client meeting - QBR prep",
        "Retargeting campaign setup",
        "UGC script batch #4",
      ];

      const unrelatedTaskTitles = [
        "Meta Ads account audit",
        "Creative research - winter drop",
        "Landing page review",
        "Checkout funnel analysis",
        "Pixel & CAPI verification",
        "Static ad variations - serum",
        "Monthly performance report", // t9 is due in December, outside the November view.
      ];

      for (const title of taskTitles) {
        expect(screen.getAllByText(new RegExp(title)).length).toBeGreaterThan(0);
      }

      for (const title of unrelatedTaskTitles) {
        expect(screen.queryAllByText(new RegExp(title))).toHaveLength(0);
      }
    });

    it("selecting one member filters their leave", () => {
      const memberFilter = screen.getByLabelText("Filter events by team member");
      fireEvent.click(memberFilter);
      const dropdown = screen.getByRole("listbox");
      const arjunOption = within(dropdown).getByText("Arjun Rao");
      fireEvent.click(arjunOption);

      expect(screen.getAllByText(/Arjun Rao.*On leave/).length).toBeGreaterThan(0);
      expect(screen.queryByText(/Yakshith Shetty.*On leave/)).not.toBeInTheDocument();
      expect(screen.queryByText(/Priya Nair.*On leave/)).not.toBeInTheDocument();
    });

    it("meeting participant filtering works", () => {
      const memberFilter = screen.getByLabelText("Filter events by team member");
      fireEvent.click(memberFilter);

      const dropdown = screen.getByRole("listbox");
      const nehaOption = within(dropdown).getByText("Neha Kulkarni");
      fireEvent.click(nehaOption);

      const meetingTitles = [
        "ROZ Health weekly sync",
        "Creative standup",
        "Kaveri Naturals kickoff",
      ];

      const unrelatedMeetingTitles = [
        "Evolving Apes creative review",
        "Aora Spectrum QBR",
        "The Gut Odos - CPA escalation",
        "Monthly finance review",
      ];

      for (const title of meetingTitles) {
        expect(screen.getAllByText(new RegExp(title)).length).toBeGreaterThan(0);
      }

      for (const title of unrelatedMeetingTitles) {
        expect(screen.queryAllByText(new RegExp(title))).toHaveLength(0);
      }
    });

    it("milestone filtering follows actual project membership", () => {
      const memberFilter = screen.getByLabelText("Filter events by team member");
      fireEvent.click(memberFilter);
      const dropdown = screen.getByRole("listbox");
      const nehaOption = within(dropdown).getByText("Neha Kulkarni");
      fireEvent.click(nehaOption);

      // Neha Kulkarni (user-4) is member of project-2 (BFCM 2026) and project-3 (Onboarding)
      // Milestones: ms3 (project-2), ms4 (project-3)
      expect(screen.getAllByText("◆ BFCM campaign launch").length).toBeGreaterThan(0);
      expect(screen.getAllByText("◆ Client onboarding complete").length).toBeGreaterThan(0);
      expect(screen.queryByText("◆ Creative concepts approved")).not.toBeInTheDocument();
      expect(screen.queryByText("◆ Creative production complete")).not.toBeInTheDocument();
    });

    it("milestone filtering includes project owner", () => {
      const memberFilter = screen.getByLabelText("Filter events by team member");
      fireEvent.click(memberFilter);
      const dropdown = screen.getByRole("listbox");
      const yakshithOption = within(dropdown).getByText("Yakshith Shetty");
      fireEvent.click(yakshithOption);

      // Yakshith Shetty (user-1) is owner of project-1
      expect(screen.getAllByText("◆ Creative concepts approved").length).toBeGreaterThan(0);
      expect(screen.getAllByText("◆ Creative production complete").length).toBeGreaterThan(0);
    });

    it("summary updates when member filter changes", () => {
      // Default All Members: 11 tasks, 4 milestones, 7 meetings, 8 leave
      expect(screen.getByText("Tasks").closest("div")).toHaveTextContent("11");
      expect(screen.getByText("Milestones").closest("div")).toHaveTextContent("4");
      expect(screen.getByText("Meetings").closest("div")).toHaveTextContent("7");
      expect(screen.getByText("Leave / Unavailability").closest("div")).toHaveTextContent("8");

      // Filter to Priya Nair (user-2)
      const memberFilter = screen.getByLabelText("Filter events by team member");
      fireEvent.click(memberFilter);
      const dropdown = screen.getByRole("listbox");
      const priyaOption = within(dropdown).getByText("Priya Nair");
      fireEvent.click(priyaOption);

      // Priya Nair tasks as assignee in Nov: t3, t7 = 2
      // Priya Nair tasks as reviewer in Nov: t4, t6, t8 = 3
      // Unique tasks in Nov: t3, t4, t6, t7, t8 = 5
      expect(screen.getByText("Tasks").closest("div")).toHaveTextContent("5");

      // Milestones: Priya owns project-2, member of project-1
      expect(screen.getByText("Milestones").closest("div")).toHaveTextContent("3"); // ms1, ms2, ms3

      // Meetings: Priya in m1, m7 = 2 (NOT m2 - Aora Spectrum QBR has Arjun & Yakshith)
      expect(screen.getByText("Meetings").closest("div")).toHaveTextContent("2");

      // Leave: Priya has l2 (2 days)
      expect(screen.getByText("Leave / Unavailability").closest("div")).toHaveTextContent("2");
    });
  });

  describe("View switching", () => {
    it("switching from My Calendar to Team View changes the event collection", () => {
      render(<TeamCalendarPage />);

      expect(screen.getAllByText(/Meta Ads account audit/).length).toBeGreaterThan(0);
      expect(screen.queryByText(/UGC script batch #4/)).not.toBeInTheDocument();

      const teamViewButton = getHeaderTeamViewButton();
      fireEvent.click(teamViewButton);

      expect(screen.getAllByText(/UGC script batch #4/).length).toBeGreaterThan(0);
    });

    it("switching back restores the personal event scope and clears member filter", () => {
      render(<TeamCalendarPage />);

      const teamViewButton = getHeaderTeamViewButton();
      fireEvent.click(teamViewButton);

      // Apply member filter
      const memberFilter = screen.getByLabelText("Filter events by team member");
      fireEvent.click(memberFilter);
      const dropdown = screen.getByRole("listbox");
      const priyaOption = within(dropdown).getByText("Priya Nair");
      fireEvent.click(priyaOption);

      // Switch back to My Calendar
      const myCalendarButton = getHeaderMyCalendarButton();
      fireEvent.click(myCalendarButton);

      // Personal scope restored
      expect(screen.queryByText(/UGC script batch #4/)).not.toBeInTheDocument();
      expect(screen.getAllByText(/Meta Ads account audit/).length).toBeGreaterThan(0);

      // Member filter cleared (not visible in My Calendar)
      expect(screen.queryByLabelText("Filter events by team member")).not.toBeInTheDocument();

      // Monthly summary not shown in My Calendar
      expect(screen.queryByText("Monthly Summary")).not.toBeInTheDocument();
    });

    it("existing event categories, dates and calendar navigation remain intact", () => {
      render(<TeamCalendarPage />);

      expect(screen.getByLabelText("Previous month")).toBeInTheDocument();
      expect(screen.getByLabelText("Next month")).toBeInTheDocument();

      expect(screen.getAllByText("task").length).toBeGreaterThan(0);
      expect(screen.getAllByText("milestone").length).toBeGreaterThan(0);
      expect(screen.getAllByText("meeting").length).toBeGreaterThan(0);
      expect(screen.getAllByText("leave").length).toBeGreaterThan(0);

      const prevButton = screen.getByLabelText("Previous month");
      fireEvent.click(prevButton);
      expect(screen.getByText("October 2026")).toBeInTheDocument();

      const nextButton = screen.getByLabelText("Next month");
      fireEvent.click(nextButton);
      fireEvent.click(nextButton);
      expect(screen.getByText("December 2026")).toBeInTheDocument();
    });
  });

  describe("Meeting participant identity", () => {
    it("uses participant display names for My Calendar meeting filtering", () => {
      render(<TeamCalendarPage />);

      expect(screen.getByText("Aora Spectrum QBR")).toBeInTheDocument();
      expect(screen.getByText("The Gut Odos - CPA escalation")).toBeInTheDocument();
      expect(screen.getByText("Monthly finance review")).toBeInTheDocument();

      expect(screen.queryByText("ROZ Health weekly sync")).not.toBeInTheDocument();
      expect(screen.queryByText("Creative standup")).not.toBeInTheDocument();
      expect(screen.queryByText("Kaveri Naturals kickoff")).not.toBeInTheDocument();
      expect(screen.queryByText("Evolving Apes creative review")).not.toBeInTheDocument();
    });

    it("handles meetings with display names correctly", () => {
      render(<TeamCalendarPage />);

      expect(screen.getByText("The Gut Odos - CPA escalation")).toBeInTheDocument();
      expect(screen.getByText("Monthly finance review")).toBeInTheDocument();
    });
  });

  describe("Permission boundary", () => {
    it("users without tasks.view_all cannot access Team View", () => {
      const noViewAllMock = {
        ...mockUseTeam,
        data: {
          ...MOCK_TEAM_DATA,
          me: MOCK_MEMBERS[1]!,
          role: {
            id: "role-2",
            agency_id: "agency-1",
            name: "Marketing Manager",
            permissions: ["projects.manage", "tasks.create_any", "tasks.review"],
            is_system: false,
            created_at: "2026-01-01",
          },
          roles: [
            {
              id: "role-2",
              agency_id: "agency-1",
              name: "Marketing Manager",
              permissions: ["projects.manage", "tasks.create_any", "tasks.review"],
              is_system: false,
              created_at: "2026-01-01",
            },
          ],
          members: [MOCK_MEMBERS[0]!, MOCK_MEMBERS[1]!],
          tasks: [],
          projects: [],
          milestones: [],
          notifications: [],
          leave: [],
          leaveAvailability: [],
          announcements: [],
          invites: [],
        },
        can: (p: string) => ["projects.manage", "tasks.create_any", "tasks.review"].includes(p),
      };

      mockUseTeamValue = noViewAllMock;
      render(<TeamCalendarPage />);
      expect(screen.queryByRole("button", { name: /Team view/i })).not.toBeInTheDocument();
      expect(screen.queryByText("Monthly Summary")).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Filter events by team member")).not.toBeInTheDocument();
    });

    it("My Calendar remains accessible without tasks.view_all", () => {
      const noViewAllMock = {
        ...mockUseTeam,
        data: {
          ...MOCK_TEAM_DATA,
          me: MOCK_MEMBERS[1]!,
          role: {
            id: "role-2",
            agency_id: "agency-1",
            name: "Marketing Manager",
            permissions: ["projects.manage", "tasks.create_any", "tasks.review"],
            is_system: false,
            created_at: "2026-01-01",
          },
          roles: [
            {
              id: "role-2",
              agency_id: "agency-1",
              name: "Marketing Manager",
              permissions: ["projects.manage", "tasks.create_any", "tasks.review"],
              is_system: false,
              created_at: "2026-01-01",
            },
          ],
          members: [MOCK_MEMBERS[0]!, MOCK_MEMBERS[1]!],
          tasks: MOCK_TASKS,
          projects: MOCK_PROJECTS,
          milestones: MOCK_MILESTONES,
          notifications: [],
          leave: [],
          leaveAvailability: MOCK_LEAVE_AVAILABILITY,
          announcements: [],
          invites: [],
        },
        can: (p: string) => ["projects.manage", "tasks.create_any", "tasks.review"].includes(p),
      };

      mockUseTeamValue = noViewAllMock;
      render(<TeamCalendarPage />);
      expect(getHeaderMyCalendarButton()).toBeInTheDocument();
      expect(screen.getByText("My Calendar")).toBeInTheDocument();
    });
  });

  describe("Responsive behavior", () => {
    it("summary panel renders on mobile", () => {
      render(<TeamCalendarPage />);
      const teamViewButton = getHeaderTeamViewButton();
      fireEvent.click(teamViewButton);

      expect(screen.getByText("Monthly Summary")).toBeInTheDocument();
      expect(screen.getByText("Tasks")).toBeInTheDocument();
      expect(screen.getByText("Milestones")).toBeInTheDocument();
      expect(screen.getByText("Meetings")).toBeInTheDocument();
      expect(screen.getByText("Leave / Unavailability")).toBeInTheDocument();
    });

    it("member filter works on mobile", () => {
      render(<TeamCalendarPage />);
      const teamViewButton = getHeaderTeamViewButton();
      fireEvent.click(teamViewButton);

      const memberFilter = screen.getByLabelText("Filter events by team member");
      expect(memberFilter).toBeInTheDocument();
    });

    it("agenda view works with member filter", () => {
      render(<TeamCalendarPage />);
      const teamViewButton = getHeaderTeamViewButton();
      fireEvent.click(teamViewButton);

      const memberFilter = screen.getByLabelText("Filter events by team member");
      fireEvent.click(memberFilter);
      const dropdown = screen.getByRole("listbox");
      const arjunOption = within(dropdown).getByText("Arjun Rao");
      fireEvent.click(arjunOption);

      // Check agenda view (mobile) shows filtered events
      // Arjun has leave on Nov 20-22, and meetings on Nov 22, 26
      expect(screen.getAllByText("Arjun Rao · On leave").length).toBeGreaterThan(0);
      expect(screen.getAllByText("The Gut Odos - CPA escalation").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Aora Spectrum QBR").length).toBeGreaterThan(0);
    });
  });
});
