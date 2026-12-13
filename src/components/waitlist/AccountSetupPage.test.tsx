import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { AccountSetupPage } from "./AccountSetupPage";
import { INTENDED_USES, OPERATIONAL_CHALLENGES, WHATSAPP_DISPLAY_NUMBER, WHATSAPP_E164 } from "@/lib/waitlist/model";

const submitAccessRequest = vi.fn();
const signUp = vi.fn();

vi.mock("@/lib/waitlist/functions", () => ({ submitAccessRequest: (args: unknown) => submitAccessRequest(args) }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { signUp: (...args: unknown[]) => signUp(...args) } },
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...rest }: { children: ReactNode; to: string } & Record<string, unknown>) => (
    <a href={to} {...rest}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
  useRouter: () => ({ history: { canGoBack: () => false, back: vi.fn() }, navigate: vi.fn() }),
}));

const fill = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

describe("Account Setup waitlist form", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    submitAccessRequest.mockResolvedValue({ ok: true, data: { id: "request-1", status: "pending" } });
  });

  it("presents the central Account Setup entry point", () => {
    render(<AccountSetupPage />);
    expect(screen.getByRole("heading", { name: "Account Setup" })).toBeInTheDocument();
    expect(screen.getByText("Request access to OR-E and join the waitlist.")).toBeInTheDocument();
  });

  it("offers the approved dropdown options", () => {
    render(<AccountSetupPage />);
    const intended = screen.getByLabelText("How do you plan to use OR-E?") as HTMLSelectElement;
    const challenge = screen.getByLabelText(
      "What is the biggest operational challenge you want OR-E to solve?",
    ) as HTMLSelectElement;
    for (const option of INTENDED_USES) expect(intended.options.length).toBeGreaterThan(0);
    expect(Array.from(intended.options).map((option) => option.value)).toEqual([
      "",
      ...INTENDED_USES,
    ]);
    expect(Array.from(challenge.options).map((option) => option.value)).toEqual([
      "",
      ...OPERATIONAL_CHALLENGES,
    ]);
  });

  it("requires a full name and a valid email", () => {
    render(<AccountSetupPage />);
    fill("Full name", "");
    fill("Email address", "not-an-email");
    fill("How do you plan to use OR-E?", INTENDED_USES[0]);
    fireEvent.click(screen.getByRole("button", { name: "Request Access" }));
    expect(screen.getByText("Enter your full name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(submitAccessRequest).not.toHaveBeenCalled();
  });

  it("reveals the Other field only when Other is selected", () => {
    render(<AccountSetupPage />);
    expect(screen.queryByLabelText("Tell us more")).toBeNull();
    fill(
      "What is the biggest operational challenge you want OR-E to solve?",
      "Managing approvals and team collaboration",
    );
    expect(screen.queryByLabelText("Tell us more")).toBeNull();
    fill("What is the biggest operational challenge you want OR-E to solve?", "Other");
    expect(screen.getByLabelText("Tell us more")).toBeInTheDocument();
  });

  it("submits a waitlist application and confirms it", async () => {
    render(<AccountSetupPage />);
    fill("Full name", "Ada Lovelace");
    fill("Email address", "  Ada@Example.com ");
    fill("Company / agency name", "Analytical Engines");
    fill("How do you plan to use OR-E?", INTENDED_USES[1]);
    fill(
      "What is the biggest operational challenge you want OR-E to solve?",
      "Managing multiple clients and brands",
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Request Access" }));
    });
    expect(submitAccessRequest).toHaveBeenCalledWith({
      data: {
        fullName: "Ada Lovelace",
        email: "ada@example.com",
        companyName: "Analytical Engines",
        intendedUse: INTENDED_USES[1],
        operationalChallenge: "Managing multiple clients and brands",
        otherChallenge: "",
      },
    });
    expect(await screen.findByText("Your request has been received.")).toBeInTheDocument();
    expect(screen.getByText(/now in the OR-E waitlist/)).toBeInTheDocument();
  });

  it("never creates an auth account when a visitor submits", async () => {
    render(<AccountSetupPage />);
    fill("Full name", "Ada Lovelace");
    fill("Email address", "ada@example.com");
    fill("How do you plan to use OR-E?", INTENDED_USES[0]);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Request Access" }));
    });
    expect(signUp).not.toHaveBeenCalled();
  });

  it("surfaces a duplicate pending request", async () => {
    submitAccessRequest.mockResolvedValue({
      ok: false,
      error: "A request for this email is already in the waitlist.",
    });
    render(<AccountSetupPage />);
    fill("Full name", "Ada Lovelace");
    fill("Email address", "ada@example.com");
    fill("How do you plan to use OR-E?", INTENDED_USES[0]);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Request Access" }));
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("already in the waitlist");
  });

  it("offers the WhatsApp contact with the approved number and pre-filled message", () => {
    render(<AccountSetupPage />);
    expect(screen.getByText(WHATSAPP_DISPLAY_NUMBER)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /whatsapp me for access/i }) as HTMLAnchorElement;
    expect(link.href.startsWith(`https://wa.me/${WHATSAPP_E164}?text=`)).toBe(true);
    expect(link.target).toBe("_blank");
    expect(link.rel).toContain("noopener");
    const message = decodeURIComponent(link.href.split("?text=")[1]!);
    expect(message).toContain("I'm interested in getting access to OR-E.");
  });
});
