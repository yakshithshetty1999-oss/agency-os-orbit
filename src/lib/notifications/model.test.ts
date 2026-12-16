// Notifications model tests — pure logic, no side effects.

import { describe, it, expect } from "vitest";
import {
  normalizeNotification,
  classifyNotification,
  getCategoryLabel,
  getCategoryIcon,
} from "./model";
import type { NormalizedNotification } from "./model";

const createBaseNotification = (
  overrides: Partial<NormalizedNotification> = {},
): NormalizedNotification => ({
  id: "notif-1",
  agencyId: "agency-1",
  userId: "user-1",
  title: "Test",
  body: "Test body",
  read: false,
  createdAt: "2026-11-21T10:00:00Z",
  link: null,
  ...overrides,
});

describe("notifications/model", () => {
  describe("normalizeNotification", () => {
    it("normalizes a notification row correctly", () => {
      const row = {
        id: "notif-1",
        agency_id: "agency-1",
        user_id: "user-1",
        title: "Test notification",
        body: "This is a test notification body",
        link: "https://example.com",
        read: false,
        created_at: "2026-11-21T10:00:00Z",
        event_key: null,
      };

      const result = normalizeNotification(row);

      expect(result).toEqual({
        id: "notif-1",
        agencyId: "agency-1",
        userId: "user-1",
        title: "Test notification",
        body: "This is a test notification body",
        link: "https://example.com",
        read: false,
        createdAt: "2026-11-21T10:00:00Z",
      });
    });

    it("handles null link", () => {
      const row = {
        id: "notif-2",
        agency_id: "agency-1",
        user_id: "user-1",
        title: "Test",
        body: "Body",
        link: null,
        read: true,
        created_at: "2026-11-21T11:00:00Z",
        event_key: null,
      };

      const result = normalizeNotification(row);
      expect(result.link).toBeNull();
      expect(result.read).toBe(true);
    });
  });

  describe("classifyNotification", () => {
    it("classifies task-related notifications", () => {
      expect(
        classifyNotification(
          createBaseNotification({
            title: "Task assigned",
            body: "You have a new task assignment",
          }),
        ),
      ).toBe("Task");
      expect(
        classifyNotification(
          createBaseNotification({
            title: "Deadline approaching",
            body: "Your task deadline is tomorrow",
          }),
        ),
      ).toBe("Task");
    });

    it("classifies approval-related notifications", () => {
      expect(
        classifyNotification(
          createBaseNotification({ title: "Approval requested", body: "Please approve this item" }),
        ),
      ).toBe("Approval");
      expect(
        classifyNotification(
          createBaseNotification({ title: "Pending review", body: "Waiting for your approval" }),
        ),
      ).toBe("Approval");
    });

    it("classifies marketing-related notifications", () => {
      expect(
        classifyNotification(
          createBaseNotification({ title: "Marketing insight", body: "New insight available" }),
        ),
      ).toBe("Marketing");
      expect(
        classifyNotification(
          createBaseNotification({
            title: "Campaign report",
            body: "Monthly campaign report ready",
          }),
        ),
      ).toBe("Marketing");
    });

    it("classifies system-related notifications", () => {
      expect(
        classifyNotification(
          createBaseNotification({ title: "System maintenance", body: "Scheduled maintenance" }),
        ),
      ).toBe("System");
      expect(
        classifyNotification(
          createBaseNotification({ title: "Update available", body: "System update required" }),
        ),
      ).toBe("System");
    });

    it("defaults to General for unrecognized notifications", () => {
      expect(
        classifyNotification(
          createBaseNotification({ title: "Random notification", body: "Just a random message" }),
        ),
      ).toBe("General");
    });
  });

  describe("getCategoryLabel", () => {
    it("returns the category name", () => {
      expect(getCategoryLabel("Task")).toBe("Task");
      expect(getCategoryLabel("Approval")).toBe("Approval");
      expect(getCategoryLabel("Marketing")).toBe("Marketing");
    });
  });

  describe("getCategoryIcon", () => {
    it("returns the correct icon component", () => {
      expect(getCategoryIcon("Task")).toBeDefined();
      expect(getCategoryIcon("Approval")).toBeDefined();
      expect(getCategoryIcon("Marketing")).toBeDefined();
      expect(getCategoryIcon("System")).toBeDefined();
      expect(getCategoryIcon("General")).toBeDefined();
    });
  });
});
