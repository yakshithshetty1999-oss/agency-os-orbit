import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { CrmLoginPage } from "./CrmLoginPage";

const signInWithPassword = vi.fn();
const resetPasswordForEmail = vi.fn();
const navigate = vi.fn();
const refresh = vi.fn(async () => ({
  id: "user-1",
  name: "Test User",
  role: "Agency Owner",
  permissions: [],
  agencies: [{ id: "agency-1", name: "Orbit Demo Agency", role: "Agency Owner", permissions: [] }],
  brands: [],
  profile: null,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithPassword: (...args: unknown[]) => signInWithPassword(...args),
      resetPasswordForEmail: (...args: unknown[]) => resetPasswordForEmail(...args),
    },
  },
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, hash, activeProps: _activeProps, activeOptions: _activeOptions, ...rest }: {
    children: ReactNode;
    to: string;
    hash?: string;
    activeProps?: Record<string, unknown>;
    activeOptions?: Record<string, unknown>;
  } & Record<string, unknown>) => (
    <a href={`${to}${hash ? `#${hash}` : ""}`} {...rest}>{children}</a>
  ),
  useNavigate: () => navigate,
  useRouterState: () => "/login",
  useRouter: () => ({ history: { canGoBack: () => false, back: vi.fn() }, navigate }),
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ cancelQueries: vi.fn(), clear: vi.fn() }),
}));

vi.mock("./CrmAuth", () => ({
  useCrmAuth: () => ({ refresh }),
}));

describe("Agency OS sign-in page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signInWithPassword.mockResolvedValue({ error: null });
    resetPasswordForEmail.mockResolvedValue({ error: null });
  });

  it("no longer exposes demo quick-login actions", () => {
    render(<CrmLoginPage />);
    expect(screen.queryByText(/login as /i)).toBeNull();
    expect(screen.queryByText(/demo accounts/i)).toBeNull();
    expect(screen.queryByText(/protected demo password/i)).toBeNull();
    expect(screen.queryByRole("button", { name: /demo/i })).toBeNull();
  });

  it("no longer offers Brand OS self-registration and points new visitors to Account Setup", () => {
    render(<CrmLoginPage />);
    expect(screen.queryByRole("link", { name: /create a brand account/i })).toBeNull();
    const request = screen.getByRole("link", { name: "Request access" }) as HTMLAnchorElement;
    expect(request.getAttribute("href")).toBe("/account-setup");
  });

  it("requires a manually entered email and password", () => {
    render(<CrmLoginPage />);
    expect(screen.getByLabelText("Work email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /show password/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /forgot password/i })).toBeInTheDocument();
  });

  it("signs in with the credentials the user typed", async () => {
    render(<CrmLoginPage />);
    fireEvent.change(screen.getByLabelText("Work email"), { target: { value: " owner@example.com " } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "correct horse" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));
    });
    expect(signInWithPassword).toHaveBeenCalledWith({ email: "owner@example.com", password: "correct horse" });
    expect(refresh).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith({ to: "/", replace: true });
  });

  it("shows the authentication error and keeps manual sign-in available", async () => {
    signInWithPassword.mockResolvedValue({ error: new Error("Invalid login credentials") });
    render(<CrmLoginPage />);
    fireEvent.change(screen.getByLabelText("Work email"), { target: { value: "owner@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "wrong" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid login credentials");
  });

  it("keeps the password visibility toggle working", () => {
    render(<CrmLoginPage />);
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: /show password/i }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
  });

  it("requests a password reset link for a manually entered email", async () => {
    render(<CrmLoginPage mode="forgot" />);
    fireEvent.change(screen.getByLabelText("Work email"), { target: { value: "owner@example.com" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));
    });
    expect(resetPasswordForEmail).toHaveBeenCalledWith("owner@example.com", { redirectTo: expect.stringContaining("/reset-password") });
    expect(screen.getByText(/check your email/i)).toBeInTheDocument();
  });
});
