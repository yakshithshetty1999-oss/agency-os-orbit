import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useClientMessages } from "./useCommunications";
import type { ClientMessage } from "./model";

vi.mock("./read", () => ({
  fetchClientMessages: vi.fn(),
  fetchTeamMessages: vi.fn(),
  fetchTeamAnnouncements: vi.fn(),
  fetchTeamMessagesByProject: vi.fn(),
  fetchTeamMessagesByTask: vi.fn(),
  createClientMessagesSubscription: vi.fn(() => vi.fn()),
  createTeamMessagesSubscription: vi.fn(() => vi.fn()),
}));

import { createClientMessagesSubscription, fetchClientMessages } from "./read";

describe("communications hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("normalizes messages, groups conversations, and cleans up realtime subscriptions", async () => {
    const cleanup = vi.fn();
    vi.mocked(createClientMessagesSubscription).mockReturnValue(cleanup);
    const rows = [
      {
        id: "later",
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Later",
        channel: "Email",
        direction: "inbound",
        sender_name: "Client",
        created_by: "user-1",
        status: "Awaiting reply",
        created_at: "2026-11-21T12:00:00Z",
        updated_at: "2026-11-21T12:00:00Z",
      },
      {
        id: "earlier",
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Earlier",
        channel: "Email",
        direction: "outbound",
        sender_name: "Agency",
        created_by: "user-1",
        status: "Replied",
        created_at: "2026-11-21T10:00:00Z",
        updated_at: "2026-11-21T10:00:00Z",
      },
    ] as unknown as ClientMessage[];
    vi.mocked(fetchClientMessages).mockResolvedValue({ data: rows, error: null });

    const { result, unmount } = renderHook(() => useClientMessages("agency-1"));

    await waitFor(() => expect(result.current.loaded).toBe(true));

    expect(result.current.messages).toHaveLength(2);
    expect(result.current.groups.get("client-1")?.map((message) => message.id)).toEqual([
      "earlier",
      "later",
    ]);
    unmount();
    expect(cleanup).toHaveBeenCalledOnce();
  });

  it("surfaces read errors and keeps a stable empty result", async () => {
    vi.mocked(fetchClientMessages).mockResolvedValue({
      data: null,
      error: new Error("message access denied"),
    });

    const { result } = renderHook(() => useClientMessages("agency-1"));

    await waitFor(() => expect(result.current.loaded).toBe(true));

    expect(result.current.error).toBe("message access denied");
    expect(result.current.messages).toEqual([]);
    expect(result.current.groups.size).toBe(0);
  });
});
