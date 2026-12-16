// Communications model tests — pure logic, no side effects.

import { describe, it, expect } from "vitest";
import {
  normalizeClientMessage,
  normalizeTeamMessage,
  groupClientMessagesByClient,
  getClientConversationLatestMessage,
  hasUnreadClientMessages,
  isAnnouncement,
  type NormalizedClientMessage,
  type NormalizedTeamMessage,
} from "./model";

describe("communications/model", () => {
  describe("normalizeClientMessage", () => {
    it("normalizes a client message row correctly", () => {
      const row = {
        id: "msg-1",
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Hello world",
        channel: "Email",
        direction: "inbound",
        sender_name: "John Doe",
        created_by: "user-1",
        status: "Awaiting reply",
        created_at: "2026-11-21T10:00:00Z",
        updated_at: "2026-11-21T10:00:00Z",
      };

      const result = normalizeClientMessage(row);

      expect(result).toEqual({
        id: "msg-1",
        clientId: "client-1",
        agencyId: "agency-1",
        body: "Hello world",
        channel: "Email",
        direction: "inbound",
        senderName: "John Doe",
        createdBy: "user-1",
        status: "Awaiting reply",
        createdAt: "2026-11-21T10:00:00Z",
        updatedAt: "2026-11-21T10:00:00Z",
      });
    });

    it("normalizes outbound direction correctly", () => {
      const row = {
        id: "msg-2",
        agency_id: "agency-1",
        client_id: "client-1",
        body: "Reply",
        channel: "Portal",
        direction: "outbound",
        sender_name: "Agency User",
        created_by: "user-2",
        status: "Replied",
        created_at: "2026-11-21T11:00:00Z",
        updated_at: "2026-11-21T11:00:00Z",
      };

      const result = normalizeClientMessage(row);
      expect(result.direction).toBe("outbound");
    });
  });

  describe("normalizeTeamMessage", () => {
    it("normalizes a team message row correctly", () => {
      const row = {
        id: "team-1",
        agency_id: "agency-1",
        author_id: "user-1",
        body: "Team update",
        kind: "message",
        title: null,
        mentions: ["user-2"],
        project_id: "proj-1",
        task_id: "task-1",
        created_at: "2026-11-21T12:00:00Z",
        updated_at: "2026-11-21T12:00:00Z",
      };

      const result = normalizeTeamMessage(row);

      expect(result).toEqual({
        id: "team-1",
        agencyId: "agency-1",
        authorId: "user-1",
        body: "Team update",
        kind: "message",
        title: null,
        mentions: ["user-2"],
        projectId: "proj-1",
        taskId: "task-1",
        createdAt: "2026-11-21T12:00:00Z",
      });
    });

    it("handles missing optional fields", () => {
      const row = {
        id: "team-2",
        agency_id: "agency-1",
        author_id: "user-1",
        body: "Simple message",
        kind: "announcement",
        title: "Important!",
        mentions: [],
        project_id: null,
        task_id: null,
        created_at: "2026-11-21T13:00:00Z",
        updated_at: "2026-11-21T13:00:00Z",
      };

      const result = normalizeTeamMessage(row);

      expect(result.mentions).toEqual([]);
      expect(result.projectId).toBeNull();
      expect(result.taskId).toBeNull();
      expect(result.title).toBe("Important!");
    });
  });

  describe("groupClientMessagesByClient", () => {
    it("groups messages by client ID", () => {
      const messages: NormalizedClientMessage[] = [
        {
          id: "1",
          clientId: "client-1",
          agencyId: "a1",
          body: "A1",
          channel: "Email",
          direction: "inbound",
          senderName: "X",
          createdBy: "u1",
          status: "New",
          createdAt: "2026-11-21T10:00:00Z",
          updatedAt: "2026-11-21T10:00:00Z",
        },
        {
          id: "2",
          clientId: "client-2",
          agencyId: "a1",
          body: "B1",
          channel: "Email",
          direction: "inbound",
          senderName: "Y",
          createdBy: "u2",
          status: "New",
          createdAt: "2026-11-21T11:00:00Z",
          updatedAt: "2026-11-21T11:00:00Z",
        },
        {
          id: "3",
          clientId: "client-1",
          agencyId: "a1",
          body: "A2",
          channel: "Email",
          direction: "outbound",
          senderName: "Z",
          createdBy: "u3",
          status: "New",
          createdAt: "2026-11-21T12:00:00Z",
          updatedAt: "2026-11-21T12:00:00Z",
        },
      ];

      const groups = groupClientMessagesByClient(messages);

      expect(groups.size).toBe(2);
      expect(groups.get("client-1")?.length).toBe(2);
      expect(groups.get("client-2")?.length).toBe(1);
    });

    it("sorts messages chronologically within each group", () => {
      const messages: NormalizedClientMessage[] = [
        {
          id: "1",
          clientId: "client-1",
          agencyId: "a1",
          body: "First",
          channel: "Email",
          direction: "inbound",
          senderName: "X",
          createdBy: "u1",
          status: "New",
          createdAt: "2026-11-21T12:00:00Z",
          updatedAt: "2026-11-21T12:00:00Z",
        },
        {
          id: "2",
          clientId: "client-1",
          agencyId: "a1",
          body: "Last",
          channel: "Email",
          direction: "inbound",
          senderName: "Y",
          createdBy: "u2",
          status: "New",
          createdAt: "2026-11-21T10:00:00Z",
          updatedAt: "2026-11-21T10:00:00Z",
        },
        {
          id: "3",
          clientId: "client-1",
          agencyId: "a1",
          body: "Middle",
          channel: "Email",
          direction: "inbound",
          senderName: "Z",
          createdBy: "u3",
          status: "New",
          createdAt: "2026-11-21T11:00:00Z",
          updatedAt: "2026-11-21T11:00:00Z",
        },
      ];

      const groups = groupClientMessagesByClient(messages);
      const client1Messages = groups.get("client-1") ?? [];

      expect(client1Messages[0]?.body).toBe("Last"); // earliest first
      expect(client1Messages[1]?.body).toBe("Middle");
      expect(client1Messages[2]?.body).toBe("First"); // latest last
    });
  });

  describe("getClientConversationLatestMessage", () => {
    it("returns the latest message for a client", () => {
      const messages: NormalizedClientMessage[] = [
        {
          id: "1",
          clientId: "client-1",
          agencyId: "a1",
          body: "First",
          channel: "Email",
          direction: "inbound",
          senderName: "X",
          createdBy: "u1",
          status: "New",
          createdAt: "2026-11-21T10:00:00Z",
          updatedAt: "2026-11-21T10:00:00Z",
        },
        {
          id: "2",
          clientId: "client-1",
          agencyId: "a1",
          body: "Last",
          channel: "Email",
          direction: "inbound",
          senderName: "Y",
          createdBy: "u2",
          status: "New",
          createdAt: "2026-11-21T12:00:00Z",
          updatedAt: "2026-11-21T12:00:00Z",
        },
      ];

      const groups = groupClientMessagesByClient(messages);
      const latest = getClientConversationLatestMessage(groups, "client-1");

      expect(latest?.body).toBe("Last");
    });

    it("returns undefined for non-existent client", () => {
      const groups = new Map<string, NormalizedClientMessage[]>();
      const latest = getClientConversationLatestMessage(groups, "client-999");
      expect(latest).toBeUndefined();
    });
  });

  describe("hasUnreadClientMessages", () => {
    it("always returns false (no per-user read state in schema)", () => {
      const messages: NormalizedClientMessage[] = [
        {
          id: "1",
          clientId: "client-1",
          agencyId: "a1",
          body: "Test",
          channel: "Email",
          direction: "inbound",
          senderName: "X",
          createdBy: "u1",
          status: "New",
          createdAt: "2026-11-21T10:00:00Z",
          updatedAt: "2026-11-21T10:00:00Z",
        },
      ];

      const groups = groupClientMessagesByClient(messages);
      const result = hasUnreadClientMessages(groups, "client-1", "user-1");

      expect(result).toBe(false);
    });
  });

  describe("isAnnouncement", () => {
    it("returns true for announcement kind", () => {
      expect(isAnnouncement("announcement")).toBe(true);
    });

    it("returns false for other kinds", () => {
      expect(isAnnouncement("message")).toBe(false);
      expect(isAnnouncement("task")).toBe(false);
      expect(isAnnouncement("project")).toBe(false);
      expect(isAnnouncement("unknown")).toBe(false);
    });
  });
});
