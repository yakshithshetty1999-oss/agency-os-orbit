import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ContactDeveloperPage } from "./ContactDeveloperPage";

vi.mock("./PublicPageShell", () => ({
  PublicPageShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
  PublicEyebrow: ({ children }: { children: ReactNode }) => <p>{children}</p>,
}));

describe("Contact Developer links", () => {
  it("uses the verified phone destination", () => {
    render(<ContactDeveloperPage />);
    expect(screen.getByRole("link", { name: /Phone 8904450145/ })).toHaveAttribute("href", "tel:+918904450145");
  });

  it("uses the supplied valid email destination without altering it", () => {
    render(<ContactDeveloperPage />);
    expect(screen.getByRole("link", { name: /Email yakshith\.shetty99@gmail\.com/ })).toHaveAttribute("href", "mailto:yakshith.shetty99@gmail.com");
  });

  it("opens the supplied WhatsApp destination safely", () => {
    render(<ContactDeveloperPage />);
    const link = screen.getByRole("link", { name: /WhatsApp Chat with Yakshith Shetty/ });
    expect(link).toHaveAttribute("href", "https://wa.me/918904450145");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("opens the supplied LinkedIn destination safely", () => {
    render(<ContactDeveloperPage />);
    const link = screen.getByRole("link", { name: /LinkedIn Connect with Yakshith Shetty/ });
    expect(link).toHaveAttribute("href", "https://www.linkedin.com/in/yakshith-shetty-9bb531332/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
