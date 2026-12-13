import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthBackButton } from "./AuthBackButton";

const { canGoBack, back, navigate } = vi.hoisted(() => ({
  canGoBack: vi.fn(), back: vi.fn(), navigate: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  useRouter: () => ({ history: { canGoBack, back }, navigate }),
}));

describe("auth Back navigation", () => {
  beforeEach(() => vi.clearAllMocks());
  it("returns to the previous page when history exists", () => {
    canGoBack.mockReturnValue(true);
    render(<AuthBackButton />);
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(back).toHaveBeenCalledOnce();
    expect(navigate).not.toHaveBeenCalled();
  });
  it("opens Product when there is no previous page", () => {
    canGoBack.mockReturnValue(false);
    render(<AuthBackButton />);
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/product" });
    expect(back).not.toHaveBeenCalled();
  });
});