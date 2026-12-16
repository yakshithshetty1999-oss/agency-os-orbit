// Notifications write tests — mocks Supabase client.

import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  markNotificationRead,
  markAllNotificationsRead,
  insertNotification,
  canUpdateNotification,
} from "./write";

// Mock the supabase client
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(),
    })),
  },
}));

import { supabase } from "@/integrations/supabase/client";

type MockSupabaseChain = {
  update?: ReturnType<typeof vi.fn>;
  eq?: ReturnType<typeof vi.fn>;
  select?: ReturnType<typeof vi.fn>;
  insert?: ReturnType<typeof vi.fn>;
  maybeSingle?: ReturnType<typeof vi.fn>;
};

describe("notifications/write", () => {
  const mockFrom = vi.mocked(supabase.from);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("markNotificationRead", () => {
    it("validates notificationId is required", async () => {
      const result = await markNotificationRead("agency-1", "", "user-1");
      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("notificationId is required");
    });

    it("updates notification as read", async () => {
      const mockUpdated = {
        id: "notif-1",
        agency_id: "agency-1",
        user_id: "user-1",
        title: "Test",
        body: "Body",
        link: null,
        read: true,
        created_at: "2026-11-21T10:00:00Z",
      };

      const mockChain: MockSupabaseChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockUpdated, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown as ReturnType<typeof supabase.from>);

      const result = await markNotificationRead("agency-1", "notif-1", "user-1");

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockUpdated);
      expect(mockChain.update).toHaveBeenCalledWith({ read: true });
      expect(mockChain.eq).toHaveBeenCalledWith("agency_id", "agency-1");
      expect(mockChain.eq).toHaveBeenCalledWith("id", "notif-1");
      expect(mockChain.eq).toHaveBeenCalledWith("user_id", "user-1");
    });

    it("handles RLS errors", async () => {
      const mockChain: MockSupabaseChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        maybeSingle: vi
          .fn()
          .mockResolvedValue({ data: null, error: { message: "policy violation", code: "42501" } }),
      };

      mockFrom.mockReturnValue(mockChain as unknown as ReturnType<typeof supabase.from>);

      const result = await markNotificationRead("agency-1", "notif-1", "user-1");

      expect(result.success).toBe(false);
      expect(result.rlsBlocked).toBe(true);
    });
  });

  describe("markAllNotificationsRead", () => {
    it("marks all unread notifications as read", async () => {
      const mockUpdated = [
        {
          id: "1",
          agency_id: "agency-1",
          user_id: "user-1",
          title: "Test 1",
          body: "Body",
          link: null,
          read: true,
          created_at: "2026-11-21T10:00:00Z",
        },
        {
          id: "2",
          agency_id: "agency-1",
          user_id: "user-1",
          title: "Test 2",
          body: "Body",
          link: null,
          read: true,
          created_at: "2026-11-21T11:00:00Z",
        },
      ];

      const mockChain: MockSupabaseChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockResolvedValue({ data: mockUpdated, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown as ReturnType<typeof supabase.from>);

      const result = await markAllNotificationsRead("agency-1", "user-1");

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(mockChain.update).toHaveBeenCalledWith({ read: true });
      expect(mockChain.eq).toHaveBeenCalledWith("agency_id", "agency-1");
      expect(mockChain.eq).toHaveBeenCalledWith("user_id", "user-1");
      expect(mockChain.eq).toHaveBeenCalledWith("read", false);
    });

    it("handles RLS errors", async () => {
      const mockChain: MockSupabaseChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi
          .fn()
          .mockResolvedValue({ data: null, error: { message: "policy violation", code: "42501" } }),
      };

      mockFrom.mockReturnValue(mockChain as unknown as ReturnType<typeof supabase.from>);

      const result = await markAllNotificationsRead("agency-1", "user-1");

      expect(result.success).toBe(false);
      expect(result.rlsBlocked).toBe(true);
    });
  });

  describe("insertNotification", () => {
    it("validates required fields", async () => {
      const result = await insertNotification({
        agency_id: "",
        user_id: "user-1",
        title: "Test",
        body: "Body",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("agency_id is required");
    });

    it("validates title is not empty", async () => {
      const result = await insertNotification({
        agency_id: "agency-1",
        user_id: "user-1",
        title: "   ",
        body: "Body",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("title is required");
    });

    it("refuses client-side inserts because notifications are created by trusted workflows", async () => {
      const result = await insertNotification({
        agency_id: "agency-1",
        user_id: "user-1",
        title: "Test notification",
        body: "Test body",
        link: "https://example.com",
      });

      expect(result.success).toBe(false);
      expect(result.data).toBeNull();
      expect(result.error?.message).toBe(
        "Notifications are generated by trusted database workflows.",
      );
      expect(mockFrom).not.toHaveBeenCalled();
    });

    it("does not attempt a database insert for a valid payload", async () => {
      const result = await insertNotification({
        agency_id: "agency-1",
        user_id: "user-1",
        title: "Test",
        body: "Body",
      });

      expect(result.success).toBe(false);
      expect(result.rlsBlocked).toBe(false);
      expect(mockFrom).not.toHaveBeenCalled();
    });
  });

  describe("canUpdateNotification", () => {
    it("returns true when user owns the notification", async () => {
      const mockChain: MockSupabaseChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: { id: "notif-1" }, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown as ReturnType<typeof supabase.from>);

      const result = await canUpdateNotification("agency-1", "user-1", "notif-1");

      expect(result).toBe(true);
    });

    it("returns false when notification not found", async () => {
      const mockChain: MockSupabaseChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown as ReturnType<typeof supabase.from>);

      const result = await canUpdateNotification("agency-1", "user-1", "notif-999");

      expect(result).toBe(false);
    });
  });
});
