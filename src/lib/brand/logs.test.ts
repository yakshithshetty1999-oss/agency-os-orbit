import { describe, expect, it } from "vitest";
import { makeBrandMessageLogs } from "./logs";

describe("Brand OS message logs", () => {
  it("includes an agency conversation with its author, agency and message text", () => {
    const rows = makeBrandMessageLogs("brand-1", [{
      id: "message-1",
      agencyId: "agency-1",
      author: "Ananya Mehta",
      text: "Please share the launch report",
      at: "2026-11-22T12:00:00Z",
      attachments: [],
      read: true,
    }], [{ id: "agency-1", name: "Northwind Growth Co." }]);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      workspaceId: "brand-1",
      actor: "Ananya Mehta",
      action: "message",
      detail: "Northwind Growth Co. · Please share the launch report",
      path: "/brand/communication/messages",
      demo: true,
    });
  });
});
