// Communications write tests — mocks Supabase client.

import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  insertClientMessage,
  insertTeamMessage,
  canInsertClientMessage,
  canInsertTeamMessage,
} from "./write";

// Mock the supabase client
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(),
      eq: vi.fn().mockReturnThis(),
    })),
  },
}));

import { supabase } from "@/integrations/supabase/client";

describe("communications/write", () => {
  const mockFrom = vi.mocked(supabase.from);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("insertClientMessage", () => {
    it("validates required fields", async () => {
      const result = await insertClientMessage({
        agency_id: "",
        client_id: "client-1",
        body: "Test",
        channel: "Email",
        direction: "outbound",
        sender_name: "John",
        created_by: "user-1",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("agency_id is required");
      expect(result.rlsBlocked).toBe(false);
    });

    it("validates body is not empty", async () => {
      const result = await insertClientMessage({
        agency_id: "agency-1",
        client_id: "client-1",
        body: "   ",
        channel: "Email",
        direction: "outbound",
        sender_name: "John",
        created_by: "user-1",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("body is required");
    });

    it("validates channel", async () => {
      const result = await insertClientMessage({
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Test",
        channel: "",
        direction: "outbound",
        sender_name: "John",
        created_by: "user-1",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("channel is required");
    });

    it("validates direction", async () => {
      const result = await insertClientMessage({
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Test",
        channel: "Email",
        direction: "" as "inbound" | "outbound", // empty string should fail validation
        sender_name: "John",
        created_by: "user-1",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("direction is required");
    });

    it("validates sender_name", async () => {
      const result = await insertClientMessage({
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Test",
        channel: "Email",
        direction: "outbound",
        sender_name: "",
        created_by: "user-1",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("sender_name is required");
    });

    it("validates created_by", async () => {
      const result = await insertClientMessage({
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Test",
        channel: "Email",
        direction: "outbound",
        sender_name: "John",
        created_by: "",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("created_by is required");
    });

    it("inserts successfully with all valid fields", async () => {
      const mockInserted = {
        id: "msg-1",
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Test message",
        channel: "Email",
        direction: "outbound",
        sender_name: "John Doe",
        created_by: "user-1",
        status: "Awaiting reply",
        created_at: "2026-11-21T10:00:00Z",
        updated_at: "2026-11-21T10:00:00Z",
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockInserted, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await insertClientMessage({
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Test message",
        channel: "Email",
        direction: "outbound",
        sender_name: "John Doe",
        created_by: "user-1",
        status: "Awaiting reply",
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockInserted);
      expect(result.error).toBeNull();
      expect(result.rlsBlocked).toBe(false);
      expect(mockChain.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          agency_id: "agency-1",
          client_id: "client-1",
          body: "Test message",
          channel: "Email",
          direction: "outbound",
          sender_name: "John Doe",
          created_by: "user-1",
          status: "Awaiting reply",
        }),
      );
    });

    it("handles RLS blocked error", async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({
          data: null,
          error: { code: "42501", message: "row-level security policy violation" },
        }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await insertClientMessage({
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Test",
        channel: "Email",
        direction: "outbound",
        sender_name: "John",
        created_by: "user-1",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeInstanceOf(Error);
      expect(result.rlsBlocked).toBe(true);
    });

    it("handles generic database error", async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({
          data: null,
          error: { code: "23505", message: "duplicate key value" },
        }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await insertClientMessage({
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Test",
        channel: "Email",
        direction: "outbound",
        sender_name: "John",
        created_by: "user-1",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("duplicate key value");
      expect(result.rlsBlocked).toBe(false);
    });
  });

  describe("insertTeamMessage", () => {
    it("validates required fields", async () => {
      const result = await insertTeamMessage({
        agency_id: "",
        author_id: "user-1",
        body: "Test",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("agency_id is required");
    });

    it("validates author_id", async () => {
      const result = await insertTeamMessage({
        agency_id: "agency-1",
        author_id: "",
        body: "Test",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("author_id is required");
    });

    it("validates body", async () => {
      const result = await insertTeamMessage({
        agency_id: "agency-1",
        author_id: "user-1",
        body: "   ",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toBe("body is required");
    });

    it("validates kind", async () => {
      const result = await insertTeamMessage({
        agency_id: "agency-1",
        author_id: "user-1",
        body: "Test",
        kind: "invalid_kind",
      });

      expect(result.success).toBe(false);
      expect(result.error?.message).toContain("Invalid kind");
    });

    it("inserts successfully with defaults", async () => {
      const mockInserted = {
        id: "team-1",
        agency_id: "agency-1",
        author_id: "user-1",
        body: "Team update",
        kind: "message",
        title: null,
        mentions: [],
        project_id: null,
        task_id: null,
        created_at: "2026-11-21T10:00:00Z",
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockInserted, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await insertTeamMessage({
        agency_id: "agency-1",
        author_id: "user-1",
        body: "Team update",
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockInserted);
      expect(mockChain.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          agency_id: "agency-1",
          author_id: "user-1",
          body: "Team update",
          kind: "message",
          title: null,
          mentions: [],
          project_id: null,
          task_id: null,
        }),
      );
    });

    it("inserts announcement with title", async () => {
      const mockInserted = {
        id: "team-2",
        agency_id: "agency-1",
        author_id: "user-1",
        body: "Big news",
        kind: "announcement",
        title: "Important!",
        mentions: [],
        project_id: null,
        task_id: null,
        created_at: "2026-11-21T10:00:00Z",
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockInserted, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await insertTeamMessage({
        agency_id: "agency-1",
        author_id: "user-1",
        body: "Big news",
        kind: "announcement",
        title: "Important!",
      });

      expect(result.success).toBe(true);
      expect(result.data?.kind).toBe("announcement");
      expect(result.data?.title).toBe("Important!");
    });

    it("handles RLS blocked error", async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({
          data: null,
          error: { message: "policy violation", code: "42501" },
        }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await insertTeamMessage({
        agency_id: "agency-1",
        author_id: "user-1",
        body: "Test",
      });

      expect(result.success).toBe(false);
      expect(result.rlsBlocked).toBe(true);
    });
  });

  describe("canInsertClientMessage", () => {
    it("returns true when user is agency member", async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: { id: "member-1" }, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await canInsertClientMessage("agency-1", "user-1");

      expect(result).toBe(true);
      expect(mockFrom).toHaveBeenCalledWith("agency_members");
    });

    it("returns false when user is not agency member", async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await canInsertClientMessage("agency-1", "user-999");

      expect(result).toBe(false);
    });
  });

  describe("canInsertTeamMessage", () => {
    it("returns true when user is agency member", async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: { id: "member-1" }, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await canInsertTeamMessage("agency-1", "user-1");

      expect(result).toBe(true);
    });

    it("returns false when user is not agency member", async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      mockFrom.mockReturnValue(mockChain as unknown);

      const result = await canInsertTeamMessage("agency-1", "user-999");

      expect(result).toBe(false);
    });
  });
});
