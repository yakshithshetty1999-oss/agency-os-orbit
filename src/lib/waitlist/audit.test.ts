import { describe, expect, it } from "vitest";
import {
  AUDIT_EVENT_LABELS,
  AUDIT_EVENT_TYPES,
  auditEventForAction,
  buildAuditEvent,
  isAuditEventType,
} from "./audit";

describe("waitlist audit events", () => {
  it("knows exactly the supported event types", () => {
    expect([...AUDIT_EVENT_TYPES]).toEqual([
      "request_submitted",
      "request_approved",
      "request_rejected",
      "request_kept_pending",
      "admin_note_updated",
      "account_provisioned",
    ]);
  });

  it("rejects unknown event types", () => {
    expect(isAuditEventType("request_approved")).toBe(true);
    expect(isAuditEventType("account_deleted")).toBe(false);
    expect(isAuditEventType("")).toBe(false);
  });

  it("labels every event type for the console", () => {
    for (const type of AUDIT_EVENT_TYPES) {
      expect(AUDIT_EVENT_LABELS[type]).toBeTruthy();
    }
  });

  it("maps a review action to its audit event", () => {
    expect(auditEventForAction("approve")).toBe("request_approved");
    expect(auditEventForAction("reject")).toBe("request_rejected");
    expect(auditEventForAction("keep_pending")).toBe("request_kept_pending");
    expect(auditEventForAction("note")).toBe("admin_note_updated");
  });

  it("trims the note of an audit event", () => {
    const event = buildAuditEvent({
      requestId: "r1",
      eventType: "admin_note_updated",
      actorId: "u1",
      previousStatus: "pending",
      newStatus: "pending",
      adminNote: "  called the applicant  ",
    });
    expect(event.adminNote).toBe("called the applicant");
  });
});
