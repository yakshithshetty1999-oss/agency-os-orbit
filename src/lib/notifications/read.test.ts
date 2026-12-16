// Notifications read tests — mocks Supabase client.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchNotifications, fetchUnreadCount } from "./read";

// Mock the supabase client
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      range: vi.fn().mockReturnThis(),
    })),
  },
}));

import { supabase } from "@/integrations/supabase/client";

type MockSupabaseChain = {
  select: ReturnType<typeof vi.fn>;
  eq: ReturnType<typeof vi.fn>;
  order: ReturnType<typeof vi.fn>;
  limit: ReturnType<typeof vi.fn>;
  range: ReturnType<typeof vi.fn>;
};

describe("notifications/read", () => {
  const mockFrom = vi.mocked(supabase.from);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("fetchNotifications", () => {
    it("calls supabase with correct filters", async () => {
      const mockData = [
        {
          id: "1",
          agency_id: "agency-1",
          user_id: "user-1",
          title: "Test",
          body: "Body",
          link: null,
          read: false,
          created_at: "2026-11-21T10:00:00Z",
        },
      ];

      const mockChain: MockSupabaseChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue({ data: mockData, error: null }),
        range: vi.fn().mockResolvedValue({ data: mockData, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown as ReturnType<typeof supabase.from>);

      const result = await fetchNotifications("agency-1", { userId: "user-1", limit: 50 });

      expect(result.data).toHaveLength(1);
      const firstNotification = result.data?.[0];
      expect(firstNotification).toBeDefined();
      expect(firstNotification!.title).toBe("Test");
      expect(result.error).toBeNull();
      expect(mockFrom).toHaveBeenCalledWith("team_notifications");
      expect(mockChain.select).toHaveBeenCalledWith("*");
      expect(mockChain.eq).toHaveBeenCalledWith("agency_id", "agency-1");
      expect(mockChain.eq).toHaveBeenCalledWith("user_id", "user-1");
      expect(mockChain.order).toHaveBeenCalledWith("created_at", { ascending: false });
      expect(mockChain.limit).toHaveBeenCalledWith(50);
    });

    it("handles errors", async () => {
      const mockError = { message: "Permission denied", code: "42501", details: "", hint: "" };
      const mockLimit = vi.fn().mockResolvedValue({ data: null, error: mockError });
      const mockRange = vi.fn().mockResolvedValue({ data: null, error: mockError });
      const mockChain: MockSupabaseChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: mockLimit,
        range: mockRange,
      };

      mockFrom.mockReturnValue(mockChain as unknown as ReturnType<typeof supabase.from>);

      const result = await fetchNotifications("agency-1", { limit: 100 });

      expect(result.data ?? null).toBeNull();
      expect(result.error).toBeInstanceOf(Error);
      expect(result.error?.message).toBe("Permission denied");
      expect(mockLimit).toHaveBeenCalled();
    });
  });

  describe("fetchUnreadCount", () => {
    it("returns the unread count", async () => {
      // Create a chain that supports multiple .eq() calls and is awaitable
      const mockEq = vi.fn().mockReturnThis();
      const mockPromise = Promise.resolve({ count: 5, error: null });

      const mockSelect = vi.fn().mockReturnValue({
        eq: mockEq,
        then: mockPromise.then.bind(mockPromise),
      });

      mockFrom.mockReturnValue({ select: mockSelect } as unknown as ReturnType<
        typeof supabase.from
      >);

      const result = await fetchUnreadCount("agency-1", "user-1");

      expect(result.data).toBe(5);
      expect(result.error).toBeNull();
      expect(mockFrom).toHaveBeenCalledWith("team_notifications");
      expect(mockSelect).toHaveBeenCalledWith("*", { count: "exact", head: true });
      expect(mockEq).toHaveBeenCalledTimes(3);
      expect(mockEq).toHaveBeenCalledWith("agency_id", "agency-1");
      expect(mockEq).toHaveBeenCalledWith("user_id", "user-1");
      expect(mockEq).toHaveBeenCalledWith("read", false);
    });

    it("handles errors", async () => {
      const mockError = { message: "Permission denied", code: "42501", details: "", hint: "" };
      const mockPromise = Promise.resolve({ count: null, error: mockError });

      const mockSelect = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnThis(),
        then: mockPromise.then.bind(mockPromise),
      });

      mockFrom.mockReturnValue({ select: mockSelect } as unknown as ReturnType<
        typeof supabase.from
      >);

      const result = await fetchUnreadCount("agency-1", "user-1");

      expect(result.data).toBeNull();
      expect(result.error).toBeInstanceOf(Error);
      expect(result.error?.message).toBe("Permission denied");
    });
  });
});
