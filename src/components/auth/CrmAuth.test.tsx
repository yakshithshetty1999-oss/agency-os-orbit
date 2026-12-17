import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CrmAuthProvider, useCrmAuth } from "./CrmAuth";

const mocks = vi.hoisted(() => ({
  cancelQueries: vi.fn(async () => {}),
  clear: vi.fn(),
  signOut: vi.fn(async () => ({ error: null })),
  navigate: vi.fn(),
}));

vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => mocks }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mocks.navigate }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: {
    getUser: vi.fn(async () => ({ data: { user: null }, error: null })),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    signOut: mocks.signOut,
  } },
}));

function SignOutControl() {
  const { signOut } = useCrmAuth();
  return <button onClick={() => void signOut()}>Sign Out</button>;
}

describe("Agency sign-out", () => {
  it("clears protected queries and signs out before replacing history with agency sign-in", async () => {
    render(<CrmAuthProvider><SignOutControl /></CrmAuthProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Sign Out", exact: true }));
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/agency-login", replace: true }));
    expect(mocks.navigate).toHaveBeenCalledTimes(1);
    expect(mocks.cancelQueries.mock.invocationCallOrder[0]).toBeLessThan(mocks.clear.mock.invocationCallOrder[0]!);
    expect(mocks.clear.mock.invocationCallOrder[0]).toBeLessThan(mocks.signOut.mock.invocationCallOrder[0]!);
    expect(mocks.signOut.mock.invocationCallOrder[0]).toBeLessThan(mocks.navigate.mock.invocationCallOrder[0]!);
  });
});