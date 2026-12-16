import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useMarkRead, useNotifications } from "./useNotifications";
import type { NormalizedNotification } from "./model";

vi.mock("./read", () => ({
  fetchNotifications: vi.fn(),
  fetchUnreadCount: vi.fn(),
  createNotificationsSubscription: vi.fn(() => vi.fn()),
}));

vi.mock("./write", () => ({
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

import { fetchNotifications, fetchUnreadCount } from "./read";
import { markAllNotificationsRead } from "./write";

describe("notifications hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchNotifications).mockResolvedValue({ data: [], error: null });
    vi.mocked(fetchUnreadCount).mockResolvedValue({ data: 0, error: null });
  });

  it("loads notifications with categories and the live unread count", async () => {
    const notifications: NormalizedNotification[] = [
      {
        id: "notification-1",
        agencyId: "agency-1",
        userId: "user-1",
        title: "Approval requested",
        body: "Review this submission",
        link: null,
        read: false,
        createdAt: "2026-11-21T10:00:00Z",
      },
    ];
    vi.mocked(fetchNotifications).mockResolvedValue({ data: notifications, error: null });
    vi.mocked(fetchUnreadCount).mockResolvedValue({ data: 1, error: null });

    const { result } = renderHook(() => useNotifications("agency-1", "user-1"));

    await waitFor(() => expect(result.current.loaded).toBe(true));

    expect(result.current.notifications[0]?.category).toBe("Approval");
    expect(result.current.unreadCount).toBe(1);
    expect(result.current.error).toBeNull();
  });

  it("surfaces unread-count failures instead of hiding them", async () => {
    vi.mocked(fetchUnreadCount).mockResolvedValue({
      data: null,
      error: new Error("unread count denied"),
    });

    const { result } = renderHook(() => useNotifications("agency-1", "user-1"));

    await waitFor(() => expect(result.current.loaded).toBe(true));

    expect(result.current.error).toBe("unread count denied");
    expect(result.current.unreadCount).toBe(0);
  });

  it("marks all unread items through the scoped update operation", async () => {
    vi.mocked(markAllNotificationsRead).mockResolvedValue({
      success: true,
      data: [],
      error: null,
      rlsBlocked: false,
    });

    const { result } = renderHook(() => useMarkRead("agency-1", "user-1"));
    let response: Awaited<ReturnType<typeof result.current.markAllRead>> | undefined;

    await act(async () => {
      response = await result.current.markAllRead();
    });

    expect(response?.success).toBe(true);
    expect(markAllNotificationsRead).toHaveBeenCalledWith("agency-1", "user-1");
    expect(result.current.error).toBeNull();
  });
});
