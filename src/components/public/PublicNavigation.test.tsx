import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PublicNavigation } from "./PublicNavigation";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, hash, activeProps: _activeProps, activeOptions: _activeOptions, ...rest }: {
    children: ReactNode;
    to: string;
    hash?: string;
    activeProps?: Record<string, unknown>;
    activeOptions?: Record<string, unknown>;
  } & Record<string, unknown>) => <a href={`${to}${hash ? `#${hash}` : ""}`} {...rest}>{children}</a>,
  useRouterState: () => "/product",
}));

describe("public website navigation", () => {
  it("keeps the three public destinations in the approved order with Sign in leading to the agency sign-in page", () => {
    const { container } = render(<PublicNavigation />);
    const nav = container.querySelector("nav");
    expect(nav?.textContent?.replace(/\u00a0/g, " ")).toBe("ProductAboutContact Developer");
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/agency-login");
    expect(screen.queryByRole("link", { name: /request access/i })).toBeNull();
  });

  it("opens on click and lists exactly six implemented modules", () => {
    render(<PublicNavigation />);
    fireEvent.click(screen.getByRole("button", { name: /product/i }));
    const menu = screen.getByLabelText("Product modules");
    expect(menu.querySelectorAll("a")).toHaveLength(6);
    expect(screen.getByRole("link", { name: /Agency OS Manage clients/ })).toHaveAttribute("href", "/product#agency-os");
    expect(screen.getByRole("link", { name: /Team Workspace Manage team/ })).toHaveAttribute("href", "/product#team-workspace");
  });

  it("closes after selecting a module", () => {
    render(<PublicNavigation />);
    fireEvent.click(screen.getByRole("button", { name: /product/i }));
    const destination = screen.getByRole("link", { name: /Brand OS Organise brand/ });
    destination.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(destination);
    expect(screen.queryByLabelText("Product modules")).toBeNull();
  });

  it("closes when clicking outside", () => {
    render(<PublicNavigation />);
    fireEvent.click(screen.getByRole("button", { name: /product/i }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByLabelText("Product modules")).toBeNull();
  });

  it("closes with Escape and returns focus to the Product button", () => {
    render(<PublicNavigation />);
    const product = screen.getByRole("button", { name: /product/i });
    fireEvent.click(product);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByLabelText("Product modules")).toBeNull();
    expect(product).toHaveFocus();
  });
});
