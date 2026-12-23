import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { TeamCollaborationPage } from "./TeamCollaborationPage";
import type { Team, TeamData, TMessage, TNotif } from "./useTeam";

const mockFrom = vi.fn();
const mockInsert = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();
const mockChannel = { on: vi.fn(), subscribe: vi.fn() };
const mockChannelFactory = vi.fn((_name: string) => mockChannel);
const mockRemoveChannel = vi.fn().mockResolvedValue(undefined);

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => mockFrom(table),
    channel: (name: string) => mockChannelFactory(name),
    removeChannel: (channel: unknown) => mockRemoveChannel(channel),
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
  useHydrated: () => true,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useSearch: () => ({}),
  useNavigate: () => vi.fn(),
}));

const MOCK_MEMBERS: TeamData["members"] = [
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
];

const MOCK_ROLE: TeamData["role"] = {
  id: "role-1",
  agency_id: "agency-1",
  name: "Agency Owner",
  permissions: ["team.manage", "announce"],
  is_system: true,
  created_at: "2026-01-01T00:00:00Z",
};

const MOCK_USER: NonNullable<Team["user"]> = {
  id: "user-1",
  email: "yakshith@northwind.agency",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: "2026-01-01T00:00:00Z",
};

const MOCK_TEAM_DATA: TeamData = {
  agency: {
    id: "agency-1",
    name: "Northwind Agency",
    created_at: "2026-01-01T00:00:00Z",
    created_by: "user-1",
  },
  me: MOCK_MEMBERS[0]!,
  role: MOCK_ROLE,
  roles: [MOCK_ROLE],
  members: MOCK_MEMBERS,
  tasks: [],
  projects: [],
  milestones: [],
  notifications: [],
  leave: [],
  announcements: [],
  invites: [],
};

let mockTeamValue: Team;
let allowedPermissions: string[] = ["team.manage", "announce"];
let announcementRows: TMessage[] = [];
let discussionRows: TMessage[] = [];
let notificationRows: TNotif[] = [];
let selectError: string | null = null;
let mutationError: string | null = null;
let mutationResultOverride: { data: unknown; error: { message: string } | null } | null = null;
let selectGate: Promise<void> | null = null;
let releaseSelect: (() => void) | null = null;
let messageSequence = 0;

function makeMessage(overrides: Partial<TMessage> = {}): TMessage {
  const createdAt = overrides.created_at ?? "2026-12-01T10:00:00Z";
  return {
    id: overrides.id ?? `message-${++messageSequence}`,
    agency_id: overrides.agency_id ?? "agency-1",
    author_id: overrides.author_id ?? "user-1",
    body: overrides.body ?? "Message body",
    created_at: createdAt,
    updated_at: overrides.updated_at ?? createdAt,
    kind: overrides.kind ?? "announcement",
    mentions: overrides.mentions ?? [],
    project_id: overrides.project_id ?? null,
    task_id: overrides.task_id ?? null,
    title: overrides.title ?? null,
  };
}

function makeNotification(overrides: Partial<TNotif> = {}): TNotif {
  return {
    id: overrides.id ?? "notification-1",
    agency_id: overrides.agency_id ?? "agency-1",
    body: overrides.body ?? "Notification body",
    created_at: overrides.created_at ?? "2026-12-01T10:00:00Z",
    event_key: overrides.event_key ?? null,
    link: overrides.link ?? "/team-workspace?tab=collaboration",
    read: overrides.read ?? false,
    title: overrides.title ?? "Announcement: Update",
    user_id: overrides.user_id ?? "user-1",
  };
}

function createTeam(): Team {
  return {
    user: MOCK_USER,
    data: MOCK_TEAM_DATA,
    state: "ready",
    error: null,
    can: (permission: string) => allowedPermissions.includes(permission),
    nameOf: (userId: string | null | undefined) =>
      MOCK_MEMBERS.find((member) => member.user_id === userId)?.display_name ??
      (userId ? "Former member" : "Unassigned"),
    reload: vi.fn().mockResolvedValue(undefined),
  };
}

vi.mock("./useTeam", () => ({
  useTeam: () => mockTeamValue,
}));

function selectResult(
  table: string,
  filters: Record<string, unknown>,
): { data: unknown; error: { message: string } | null } {
  if (selectError) return { data: null, error: { message: selectError } };

  if (table === "team_messages" && filters["kind"] === "announcement") {
    return { data: [...announcementRows], error: null };
  }
  if (table === "team_messages" && filters["kind"] === "discussion") {
    return { data: [...discussionRows], error: null };
  }
  if (table === "team_notifications") {
    return { data: [...notificationRows], error: null };
  }
  return { data: [], error: null };
}

function makeSelectBuilder(table: string) {
  const filters: Record<string, unknown> = {};
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn((column: string, value: unknown) => {
      filters[column] = value;
      return builder;
    }),
    is: vi.fn((column: string, value: unknown) => {
      filters[column] = value;
      return builder;
    }),
    order: vi.fn(() => builder),
    limit: vi.fn(() => {
      const result = selectResult(table, filters);
      return selectGate ? selectGate.then(() => result) : Promise.resolve(result);
    }),
  };
  return builder;
}

function applyMutation(
  action: "insert" | "update" | "delete",
  table: string,
  payload: Record<string, unknown> | null,
  filters: Record<string, unknown>,
): { data: unknown; error: { message: string } | null } {
  if (mutationResultOverride) return mutationResultOverride;
  if (mutationError) return { data: null, error: { message: mutationError } };

  if (table === "team_notifications" && action === "update") {
    const notification = notificationRows.find((item) => item.id === filters["id"]);
    if (!notification) return { data: [], error: null };
    notification.read = true;
    return { data: [{ id: notification.id }], error: null };
  }

  if (table === "team_notifications" && action === "delete") {
    const index = notificationRows.findIndex((item) => item.id === filters["id"]);
    if (index < 0) return { data: [], error: null };
    const [removed] = notificationRows.splice(index, 1);
    return { data: removed ? [{ id: removed.id }] : [], error: null };
  }

  if (table === "team_messages") {
    if (action === "insert") {
      const createdAt = new Date().toISOString();
      const message = makeMessage({
        id: `message-${++messageSequence}`,
        agency_id: String(payload?.["agency_id"] ?? "agency-1"),
        author_id: String(payload?.["author_id"] ?? "user-1"),
        body: String(payload?.["body"] ?? ""),
        created_at: createdAt,
        updated_at: createdAt,
        kind: String(payload?.["kind"] ?? "discussion"),
        mentions: Array.isArray(payload?.["mentions"]) ? (payload["mentions"] as string[]) : [],
        project_id: (payload?.["project_id"] as string | null | undefined) ?? null,
        task_id: (payload?.["task_id"] as string | null | undefined) ?? null,
        title: (payload?.["title"] as string | null | undefined) ?? null,
      });

      if (message.kind === "announcement") announcementRows.unshift(message);
      if (message.kind === "discussion") discussionRows.push(message);
      return { data: message, error: null };
    }

    if (action === "update") {
      const message =
        announcementRows.find((item) => item.id === filters["id"]) ??
        discussionRows.find((item) => item.id === filters["id"]);
      if (!message) return { data: null, error: { message: "Message not found" } };

      Object.assign(message, payload, { updated_at: new Date().toISOString() });
      return { data: message, error: null };
    }

    if (action === "delete") {
      const announcementIndex = announcementRows.findIndex((item) => item.id === filters["id"]);
      if (announcementIndex >= 0) {
        const [removed] = announcementRows.splice(announcementIndex, 1);
        return { data: removed ? [{ id: removed.id }] : [], error: null };
      }

      const discussionIndex = discussionRows.findIndex((item) => item.id === filters["id"]);
      if (discussionIndex >= 0) {
        const [removed] = discussionRows.splice(discussionIndex, 1);
        return { data: removed ? [{ id: removed.id }] : [], error: null };
      }

      return { data: [], error: null };
    }
  }

  return { data: null, error: null };
}

function makeMutationBuilder(
  action: "insert" | "update" | "delete",
  table: string,
  payload: Record<string, unknown> | null,
) {
  const filters: Record<string, unknown> = {};
  const resolve = () => applyMutation(action, table, payload, filters);
  const builder = {
    eq: vi.fn((column: string, value: unknown) => {
      filters[column] = value;
      return builder;
    }),
    select: vi.fn(() => builder),
    single: vi.fn(() => Promise.resolve(resolve())),
    then: (onFulfilled: (value: unknown) => unknown, onRejected: (reason: unknown) => unknown) =>
      Promise.resolve(resolve()).then(onFulfilled, onRejected),
  };
  return builder;
}

beforeEach(() => {
  sessionStorage.clear();
  vi.clearAllMocks();
  mockTeamValue = createTeam();
  allowedPermissions = ["team.manage", "announce"];
  announcementRows = [];
  discussionRows = [];
  notificationRows = [];
  selectError = null;
  mutationError = null;
  mutationResultOverride = null;
  selectGate = null;
  releaseSelect = null;
  messageSequence = 0;

  mockChannel.on.mockReturnValue(mockChannel);
  mockChannel.subscribe.mockReturnValue(mockChannel);
  mockChannelFactory.mockReturnValue(mockChannel);

  mockFrom.mockImplementation((table: string) => ({
    select: () => makeSelectBuilder(table),
    insert: (payload: Record<string, unknown>) => {
      mockInsert(payload);
      return makeMutationBuilder("insert", table, payload);
    },
    update: (payload: Record<string, unknown>) => {
      mockUpdate(payload);
      return makeMutationBuilder("update", table, payload);
    },
    delete: () => {
      mockDelete();
      return makeMutationBuilder("delete", table, null);
    },
  }));
});

describe("TeamCollaborationPage", () => {
  it("renders announcement title, body, author attribution and timestamp", async () => {
    announcementRows = [
      makeMessage({
        id: "announcement-1",
        author_id: "user-2",
        title: "Quarterly update",
        body: "Hello team",
      }),
    ];

    render(<TeamCollaborationPage />);

    expect(await screen.findByText("Quarterly update")).toBeInTheDocument();
    expect(screen.getByText("Hello team")).toBeInTheDocument();
    expect(screen.getByText(/By Priya Nair/)).toBeInTheDocument();
    expect(screen.getByText(/Posted/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Edit announcement/ })).not.toBeInTheDocument();
  });

  it("creates an announcement and refreshes the list", async () => {
    render(<TeamCollaborationPage />);
    await screen.findByText("No announcements yet.");

    fireEvent.click(screen.getByRole("button", { name: "New announcement" }));
    fireEvent.change(screen.getByLabelText("Announcement title"), {
      target: { value: "New policy" },
    });
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Please read this" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Publish announcement" }));

    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith("Announcement published"));
    expect(mockInsert).toHaveBeenCalledTimes(1);
    expect(mockInsert.mock.calls[0]?.[0]).toMatchObject({
      agency_id: "agency-1",
      author_id: "user-1",
      kind: "announcement",
      title: "New policy",
      body: "Please read this",
    });
    expect(await screen.findByText("New policy")).toBeInTheDocument();
    expect(screen.queryByLabelText("Announcement title")).not.toBeInTheDocument();
  });

  it("edits an announcement without attempting to change author or agency", async () => {
    announcementRows = [
      makeMessage({
        id: "announcement-1",
        author_id: "user-1",
        title: "Old title",
        body: "Old body",
      }),
    ];

    render(<TeamCollaborationPage />);
    await screen.findByText("Old title");

    fireEvent.click(screen.getByRole("button", { name: /Edit announcement Old title/ }));
    expect(screen.getByLabelText("Announcement title")).toHaveValue("Old title");
    expect(screen.getByLabelText("Message")).toHaveValue("Old body");

    fireEvent.change(screen.getByLabelText("Announcement title"), {
      target: { value: "Updated title" },
    });
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Updated body" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update announcement" }));

    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith("Announcement updated"));
    const payload = mockUpdate.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(payload).toMatchObject({ title: "Updated title", body: "Updated body" });
    expect(payload).not.toHaveProperty("author_id");
    expect(payload).not.toHaveProperty("agency_id");
    expect(await screen.findByText("Updated title")).toBeInTheDocument();
    expect(screen.getByText(/· Updated /)).toBeInTheDocument();
  });

  it("deletes an announcement after checking the affected row", async () => {
    announcementRows = [
      makeMessage({
        id: "announcement-1",
        author_id: "user-1",
        title: "Delete me",
        body: "Temporary",
      }),
    ];

    render(<TeamCollaborationPage />);
    await screen.findByText("Delete me");

    fireEvent.click(screen.getByRole("button", { name: /Delete announcement Delete me/ }));
    // Confirm in the alert dialog
    fireEvent.click(await screen.findByRole("button", { name: /^Delete$/ }));

    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith("Announcement deleted"));
    expect(mockDelete).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText("Delete me")).not.toBeInTheDocument());
  });

  it("reports an error and keeps the announcement when delete affects no row", async () => {
    announcementRows = [
      makeMessage({
        id: "announcement-1",
        author_id: "user-1",
        title: "Still here",
        body: "Temporary",
      }),
    ];
    mutationResultOverride = { data: [], error: null };

    render(<TeamCollaborationPage />);
    await screen.findByText("Still here");

    fireEvent.click(screen.getByRole("button", { name: /Delete announcement Still here/ }));
    // Confirm in the alert dialog
    fireEvent.click(await screen.findByRole("button", { name: /^Delete$/ }));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith("Only the author can delete this announcement"),
    );
    expect(mockToastSuccess).not.toHaveBeenCalledWith("Announcement deleted");
    expect(screen.getByText("Still here")).toBeInTheDocument();
  });

  it("only shows create, edit and delete actions allowed by permission and authorship", async () => {
    allowedPermissions = ["team.manage"];
    announcementRows = [
      makeMessage({ id: "own", author_id: "user-1", title: "Mine", body: "Own body" }),
      makeMessage({ id: "other", author_id: "user-2", title: "Theirs", body: "Other body" }),
    ];

    render(<TeamCollaborationPage />);
    await screen.findByText("Mine");

    expect(screen.queryByRole("button", { name: "New announcement" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Edit announcement/ })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /Delete announcement/ })).toHaveLength(1);
    expect(screen.getByRole("button", { name: /Edit announcement Mine/ })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Edit announcement Theirs/ }),
    ).not.toBeInTheDocument();
  });

  it("shows query errors and recovers on retry", async () => {
    selectError = "Network down";

    render(<TeamCollaborationPage />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Network down");

    selectError = null;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("No announcements yet.")).toBeInTheDocument();
  });

  it("shows mutation errors and keeps the form open", async () => {
    mutationError = "permission denied";

    render(<TeamCollaborationPage />);
    await screen.findByText("No announcements yet.");

    fireEvent.click(screen.getByRole("button", { name: "New announcement" }));
    fireEvent.change(screen.getByLabelText("Announcement title"), {
      target: { value: "Blocked" },
    });
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Should fail" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Publish announcement" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("permission denied");
    expect(mockToastError).toHaveBeenCalledWith("permission denied");
    expect(screen.getByLabelText("Announcement title")).toBeInTheDocument();
  });

  it("removes the realtime channel when the page unmounts", async () => {
    const { unmount } = render(<TeamCollaborationPage />);
    await screen.findByText("No announcements yet.");

    unmount();

    expect(mockRemoveChannel).toHaveBeenCalledTimes(1);
  });

  it("shows loading and empty states for announcements, discussions and notifications", async () => {
    selectGate = new Promise<void>((resolve) => {
      releaseSelect = resolve;
    });

    render(<TeamCollaborationPage />);

    expect(screen.getByText("Loading announcements...")).toBeInTheDocument();
    expect(screen.getByText("Loading discussions...")).toBeInTheDocument();
    expect(screen.getByText("Loading notifications...")).toBeInTheDocument();

    await act(async () => {
      releaseSelect?.();
    });

    expect(await screen.findByText("No announcements yet.")).toBeInTheDocument();
    expect(screen.getByText("No discussion posts yet.")).toBeInTheDocument();
    expect(screen.getByText("No new notifications.")).toBeInTheDocument();
  });

  it("marks an unread notification as read only after the update succeeds", async () => {
    notificationRows = [
      makeNotification({
        id: "notification-1",
        title: "Announcement: New policy",
        body: "Please read",
        read: false,
      }),
    ];

    render(<TeamCollaborationPage />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: /Mark notification as read: Announcement: New policy/,
      }),
    );

    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith("Marked as read"));
    expect(
      await screen.findByRole("button", {
        name: /Notification read: Announcement: New policy/,
      }),
    ).toBeDisabled();
  });

  it("reports an error instead of success when mark-as-read affects no row", async () => {
    notificationRows = [
      makeNotification({
        id: "notification-1",
        title: "Announcement: New policy",
        read: false,
      }),
    ];
    mutationResultOverride = { data: [], error: null };

    render(<TeamCollaborationPage />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: /Mark notification as read: Announcement: New policy/,
      }),
    );

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith("That notification is no longer available"),
    );
    expect(mockToastSuccess).not.toHaveBeenCalledWith("Marked as read");
  });

  it("deletes a notification only after the delete succeeds", async () => {
    notificationRows = [
      makeNotification({
        id: "notification-1",
        title: "Announcement: New policy",
        body: "Please read",
      }),
    ];

    render(<TeamCollaborationPage />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: /Delete notification: Announcement: New policy/,
      }),
    );
    // Confirm in the alert dialog
    fireEvent.click(await screen.findByRole("button", { name: /^Delete$/ }));

    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith("Notification deleted"));
    expect(screen.queryByText("Announcement: New policy")).not.toBeInTheDocument();
  });

  it("reports an error instead of success when notification delete affects no row", async () => {
    notificationRows = [
      makeNotification({
        id: "notification-1",
        title: "Announcement: New policy",
      }),
    ];
    mutationResultOverride = { data: [], error: null };

    render(<TeamCollaborationPage />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: /Delete notification: Announcement: New policy/,
      }),
    );
    // Confirm in the alert dialog
    fireEvent.click(await screen.findByRole("button", { name: /^Delete$/ }));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith("That notification is no longer available"),
    );
    expect(mockToastSuccess).not.toHaveBeenCalledWith("Notification deleted");
  });

  it("posts and deletes a workspace discussion message without touching task or project records", async () => {
    render(<TeamCollaborationPage />);
    await screen.findByText("No discussion posts yet.");

    fireEvent.change(screen.getByLabelText("Discussion message"), {
      target: { value: "Hello @Priya Nair" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post message" }));

    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith("Message posted"));
    expect(mockInsert).toHaveBeenCalledTimes(1);
    expect(mockInsert.mock.calls[0]?.[0]).toMatchObject({
      agency_id: "agency-1",
      author_id: "user-1",
      kind: "discussion",
      body: "Hello @Priya Nair",
      mentions: ["user-2"],
      project_id: null,
      task_id: null,
    });
    expect(await screen.findByText("Hello @Priya Nair")).toBeInTheDocument();
    expect(screen.getByText(/Yakshith Shetty/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete discussion message" }));
    // Confirm in the alert dialog
    fireEvent.click(await screen.findByRole("button", { name: /^Delete$/ }));

    await waitFor(() =>
      expect(mockToastSuccess).toHaveBeenCalledWith("Discussion message deleted"),
    );
    await waitFor(() => expect(screen.queryByText("Hello @Priya Nair")).not.toBeInTheDocument());
  });
});