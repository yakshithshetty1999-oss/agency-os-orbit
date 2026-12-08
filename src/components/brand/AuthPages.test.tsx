import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { AuthPage } from "./AuthPages";

const signInWithPassword = vi.fn();
const resetPasswordForEmail = vi.fn();
const signInWithOAuth = vi.fn();
const refresh = vi.fn();
const navigate = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithPassword: (...args: unknown[]) => signInWithPassword(...args),
      resetPasswordForEmail: (...args: unknown[]) => resetPasswordForEmail(...args),
    },
  },
}));

vi.mock("@/integrations/lovable/index", () => ({
  lovable: { auth: { signInWithOAuth: (...args: unknown[]) => signInWithOAuth(...args) } },
}));

vi.mock("./account", () => ({
  useBrandAccount: () => ({ user: null, profile: null, loading: false, recovery: false, refresh: vi.fn() }),
}));

vi.mock("@/components/auth/CrmAuth", () => ({
  useCrmAuth: () => ({ user: null, agencies: [], brands: [], refresh, loading: false, error: "" }),
}));

vi.mock("@/components/brand/useBrand", () => ({ useBrand: () => ({}) }));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...rest }: { children: ReactNode; to: string } & Record<string, unknown>) => (
    <a href={to} {...rest}>{children}</a>
  ),
  useNavigate: () => navigate,
}));

describe("Brand OS authentication", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signInWithPassword.mockResolvedValue({ error: null });
    refresh.mockResolvedValue({ agencies: [], brands: [] });
  });

  it("no longer exposes a registration form", () => {
    render(<AuthPage />);
    expect(screen.queryByRole("heading", { name: /create your brand account/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /create account/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /create an account/i })).toBeNull();
  });

  it("points new visitors at the central Account Setup page", () => {
    render(<AuthPage />);
    const link = screen.getByRole("link", { name: /request access to OR-E/i }) as HTMLAnchorElement;
    expect(link.getAttribute("href")).toBe("/account-setup");
  });

  it("signs an existing authorised member in without creating an account", async () => {
    refresh.mockResolvedValue({ agencies: [], brands: [{ id: "b1", name: "Brand", role: "Brand Owner" }] });
    const { container } = render(<AuthPage />);
    fireEvent.change(container.querySelector('input[name="email"]')!, { target: { value: "owner@brand.com" } });
    fireEvent.change(container.querySelector('input[name="password"]')!, { target: { value: "secret" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
    });
    expect(signInWithPassword).toHaveBeenCalledWith({ email: "owner@brand.com", password: "secret" });
    expect(navigate).toHaveBeenCalledWith({ to: "/brand/onboarding" });
  });

  it("sends a brand new identity to Account Setup so no access is granted", async () => {
    refresh.mockResolvedValue({ agencies: [], brands: [] });
    const { container } = render(<AuthPage />);
    fireEvent.change(container.querySelector('input[name="email"]')!, { target: { value: "new@brand.com" } });
    fireEvent.change(container.querySelector('input[name="password"]')!, { target: { value: "secret" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
    });
    expect(navigate).toHaveBeenCalledWith({ to: "/account-setup" });
  });

  it("keeps password recovery working", async () => {
    const { container } = render(<AuthPage mode="forgot" />);
    fireEvent.change(container.querySelector('input[name="email"]')!, { target: { value: "owner@brand.com" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));
    });
    expect(resetPasswordForEmail).toHaveBeenCalledWith("owner@brand.com", {
      redirectTo: expect.stringContaining("/reset-password"),
    });
  });
});
