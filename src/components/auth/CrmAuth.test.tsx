import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CrmAuthProvider, useCrmAuth } from "./CrmAuth";

const mocks = vi.hoisted(() => ({
  cancelQueries: vi.fn(async () => {}),
  clear: vi.fn(),
  signOut: vi.fn(async () => ({ error: null })),
  navigate: vi.fn(),
  from: vi.fn(),
  getUser: vi.fn(async (): Promise<{ data: { user: { id: string } | null }; error: null }> => ({ data: { user: null }, error: null })),
  authChanged: (_event: string, _session: { user: { id: string } } | null) => {},
}));

vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => mocks }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mocks.navigate }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from, auth: {
    getUser: mocks.getUser,
    onAuthStateChange: vi.fn((callback: typeof mocks.authChanged) => {
      mocks.authChanged = callback;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    }),
    signOut: mocks.signOut,
  } },
}));

function SignOutControl() {
  const { signOut } = useCrmAuth();
  return <button onClick={() => void signOut()}>Sign Out</button>;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
});

describe("Agency sign-out", () => {
  it("clears protected queries and signs out before replacing history with agency sign-in", async () => {
    render(<CrmAuthProvider><SignOutControl /></CrmAuthProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Sign Out" }));
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/agency-login", replace: true }));
    expect(mocks.navigate).toHaveBeenCalledTimes(1);
    expect(mocks.cancelQueries.mock.invocationCallOrder[0]).toBeLessThan(mocks.clear.mock.invocationCallOrder[0]!);
    expect(mocks.clear.mock.invocationCallOrder[0]).toBeLessThan(mocks.signOut.mock.invocationCallOrder[0]!);
    expect(mocks.signOut.mock.invocationCallOrder[0]).toBeLessThan(mocks.navigate.mock.invocationCallOrder[0]!);
  });
});

function WorkspaceControl() {
  const auth = useCrmAuth();
  return auth.loading ? <p>Loading</p> : <input aria-label="Unfinished edit" />;
}

it("keeps the mounted workspace and its edits on a same-user focus sign-in event", async () => {
  mocks.getUser.mockResolvedValue({ data: { user: { id: "member-1" } }, error: null });
  mocks.from.mockImplementation((table: string) => {
    const result = { data: table === "profiles" ? null : [], error: null };
    const query = {
      select: () => query, eq: () => query, limit: () => query,
      maybeSingle: async () => ({ data: null, error: null }),
      then: (resolve: (r: typeof result) => unknown) => Promise.resolve(result).then(resolve),
    };
    return query;
  });
  render(<CrmAuthProvider><WorkspaceControl /></CrmAuthProvider>);
  const input = await screen.findByLabelText("Unfinished edit");
  fireEvent.change(input, { target: { value: "keep this text" } });
  const checks = mocks.getUser.mock.calls.length;
  act(() => { mocks.authChanged("SIGNED_IN", { user: { id: "member-1" } }); });
  expect(screen.getByLabelText("Unfinished edit")).toBe(input);
  expect(input).toHaveValue("keep this text");
  expect(mocks.getUser.mock.calls.length).toBe(checks);
});
