// Communications read tests — mocks Supabase client.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchClientMessages, fetchTeamMessages, fetchTeamAnnouncements } from "./read";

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

describe("communications/read", () => {
  const mockFrom = vi.mocked(supabase.from);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("fetchClientMessages", () => {
    it("calls supabase with correct filters", async () => {
      const mockData = [
        {
          id: "1",
          agency_id: "agency-1",
          client_id: "client-1",
          body: "Test",
          channel: "Email",
          direction: "inbound",
          sender_name: "John",
          created_by: "user-1",
          status: "New",
          created_at: "2026-11-21T10:00:00Z",
          updated_at: "2026-11-21T10:00:00Z",
        },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue({ data: mockData, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await fetchClientMessages("agency-1", {
        clientId: "client-1",
        channel: "Email",
        limit: 50,
      });

      expect(result.data).toEqual(mockData);
      expect(result.error).toBeNull();
      expect(mockFrom).toHaveBeenCalledWith("agency_client_messages");
      expect(mockChain.select).toHaveBeenCalledWith("*");
      expect(mockChain.eq).toHaveBeenCalledWith("agency_id", "agency-1");
      expect(mockChain.eq).toHaveBeenCalledWith("client_id", "client-1");
      expect(mockChain.eq).toHaveBeenCalledWith("channel", "Email");
      expect(mockChain.order).toHaveBeenCalledWith("created_at", { ascending: true });
      expect(mockChain.limit).toHaveBeenCalledWith(50);
    });

    it("handles errors", async () => {
      const mockError = { message: "Permission denied", code: "42501", details: "", hint: "" };
      const mockLimit = vi.fn().mockResolvedValue({ data: null, error: mockError });
      const mockRange = vi.fn().mockResolvedValue({ data: null, error: mockError });
      const mockSelect = vi.fn().mockReturnThis();
      const mockEq = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockReturnThis();
      const mockChain = {
        select: mockSelect,
        eq: mockEq,
        order: mockOrder,
        limit: mockLimit,
        range: mockRange,
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      // Provide a limit so the query chain calls limit()
      const result = await fetchClientMessages("agency-1", { limit: 100 });

      // When error occurs, data can be null or undefined
      expect(result.data ?? null).toBeNull();
      expect(result.error).toBeInstanceOf(Error);
      expect(result.error?.message).toBe("Permission denied");
      expect(mockLimit).toHaveBeenCalled();
    });
  });

  describe("fetchTeamMessages", () => {
    it("calls supabase with correct filters for team messages", async () => {
      const mockData = [
        {
          id: "1",
          agency_id: "agency-1",
          author_id: "user-1",
          body: "Team msg",
          kind: "message",
          title: null,
          mentions: [],
          project_id: null,
          task_id: null,
          created_at: "2026-11-21T10:00:00Z",
        },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue({ data: mockData, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await fetchTeamMessages("agency-1", { kind: "announcement", limit: 100 });

      expect(result.data).toEqual(mockData);
      expect(result.error).toBeNull();
      expect(mockFrom).toHaveBeenCalledWith("team_messages");
      expect(mockChain.eq).toHaveBeenCalledWith("agency_id", "agency-1");
      expect(mockChain.eq).toHaveBeenCalledWith("kind", "announcement");
    });
  });

  describe("fetchTeamAnnouncements", () => {
    it("fetches only announcements", async () => {
      const mockData = [
        {
          id: "1",
          agency_id: "agency-1",
          author_id: "user-1",
          body: "Announcement",
          kind: "announcement",
          title: "Important",
          mentions: [],
          project_id: null,
          task_id: null,
          created_at: "2026-11-21T10:00:00Z",
        },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue({ data: mockData, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await fetchTeamAnnouncements("agency-1", 50);

      expect(result.data).toEqual(mockData);
      expect(mockChain.eq).toHaveBeenCalledWith("kind", "announcement");
      expect(mockChain.limit).toHaveBeenCalledWith(50);
    });
  });
});
