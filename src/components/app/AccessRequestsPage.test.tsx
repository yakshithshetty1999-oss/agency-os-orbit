import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { AccessRequestsPage } from "./AccessRequestsPage";

const listAccessRequests = vi.fn();
const reviewAccessRequest = vi.fn();

vi.mock("@/lib/waitlist/functions", () => ({
  listAccessRequests: (args: unknown) => listAccessRequests(args),
  reviewAccessRequest: (args: unknown) => reviewAccessRequest(args),
}));

const toastSuccess = vi.fn();

vi.mock("sonner", () => ({ toast: { success: (...args: unknown[]) => toastSuccess(...args), error: vi.fn() } }));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a href="#">{children}</a>,
  useNavigate: () => vi.fn(),
}));

const request = {
  id: "11111111-1111-4111-8111-111111111111",
  full_name: "Ada Lovelace",
  email: "ada@example.com",
  normalized_email: "ada@example.com",
  company_name: "Analytical Engines",
  intended_use: "Run a marketing / growth agency",
  operational_challenge: "Managing multiple clients and brands",
  other_challenge: null,
  status: "pending",
  previous_status: null,
  submitted_at: "2026-12-08T10:00:00.000Z",
  reviewed_at: null,
  reviewed_by: null,
  admin_note: "",
  approved_product: null,
  approved_workspace_id: null,
  approved_role_id: null,
  approved_brand_role: null,
  provisioned_at: null,
  provisioned_user_id: null,
  created_at: "2026-12-08T10:00:00.000Z",
};

const console = {
  requests: [request],
  agencies: [{ id: "agency-1", name: "Northwind", roles: [{ id: "role-1", name: "Marketing Manager" }] }],
  brandWorkspaces: [{ id: "brand-1", name: "Lumen Goods" }],
};

describe("Access Requests console", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listAccessRequests.mockResolvedValue({ ok: true, value: console });
    reviewAccessRequest.mockResolvedValue({ ok: true, value: { ok: true, status: "approved" } });
  });

  it("shows the summary cards and the application table to the owner", async () => {
    render(<AccessRequestsPage />);
    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("Total Requests")).toBeInTheDocument();
    expect(screen.getAllByText("Pending").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Approved").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Rejected").length).toBeGreaterThan(0);
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(screen.getByText("Analytical Engines")).toBeInTheDocument();
  });

  it("refuses to render the queue when the caller is not a platform administrator", async () => {
    listAccessRequests.mockResolvedValue({
      ok: false,
      error: "Only an OR-E platform administrator can review access requests.",
    });
    render(<AccessRequestsPage />);
    expect(await screen.findByText("Access requests unavailable")).toBeInTheDocument();
    expect(
      screen.getByText("Only an OR-E platform administrator can review access requests."),
    ).toBeInTheDocument();
  });

  it("approves with the chosen product, workspace and role", async () => {
    render(<AccessRequestsPage />);
    await screen.findByText("Ada Lovelace");
    fireEvent.click(screen.getByRole("button", { name: /open/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    });
    const call = reviewAccessRequest.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect(call.data["action"]).toBe("approve");
    expect(call.data["product"]).toBe("agency");
    expect(call.data["workspaceId"]).toBe("agency-1");
    expect(call.data["roleId"]).toBe("role-1");
  });

  it("rejects without provisioning anything", async () => {
    render(<AccessRequestsPage />);
    await screen.findByText("Ada Lovelace");
    fireEvent.click(screen.getByRole("button", { name: /open/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    });
    const call = reviewAccessRequest.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect(call.data["action"]).toBe("reject");
    expect(call.data["product"]).toBeUndefined();
    expect(call.data["workspaceId"]).toBeUndefined();
  });

  it("keeps a request pending and stores the internal note", async () => {
    render(<AccessRequestsPage />);
    await screen.findByText("Ada Lovelace");
    fireEvent.click(screen.getByRole("button", { name: /open/i }));
    fireEvent.change(screen.getByLabelText("Internal note"), { target: { value: "Waiting for the budget" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Keep pending" }));
    });
    const call = reviewAccessRequest.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect(call.data["action"]).toBe("keep_pending");
    expect(call.data["adminNote"]).toBe("Waiting for the budget");
  });

  it("treats a repeated approval as already provisioned instead of failing", async () => {
    reviewAccessRequest.mockResolvedValue({
      ok: true,
      value: { ok: true, status: "approved", alreadyProvisioned: true, userId: "user-1" },
    });
    render(<AccessRequestsPage />);
    await screen.findByText("Ada Lovelace");
    fireEvent.click(screen.getByRole("button", { name: /open/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    });
    expect(toastSuccess).toHaveBeenCalledWith("Access approved and provisioned");
    expect(reviewAccessRequest).toHaveBeenCalledTimes(1);
  });
});
