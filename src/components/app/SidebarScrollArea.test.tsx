import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SidebarScrollArea } from "./SidebarScrollArea";

beforeEach(() => {
  sessionStorage.clear();
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const top = this.tagName === "NAV" ? 0 : 600;
    return { top, bottom: top + (top ? 40 : 300), height: top ? 40 : 300 } as DOMRect;
  });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function menu(key: string, path = "/invoices") {
  return <SidebarScrollArea storageKey={key} activePath={path}><a data-nav-active="true">Invoices</a></SidebarScrollArea>;
}

describe("Side menu position memory", () => {
  it("restores the exact saved position after remount rather than centering the active page", () => {
    sessionStorage.setItem("ore:sidebar-scroll:agency-os", "480");
    const view = render(menu("agency-os"));
    expect(screen.getByRole("navigation").scrollTop).toBe(480);
    screen.getByRole("navigation").scrollTop = 720;
    fireEvent.scroll(screen.getByRole("navigation"));
    view.unmount();
    render(menu("agency-os"));
    expect(screen.getByRole("navigation").scrollTop).toBe(720);
  });
  it("keeps Agency and Brand positions separate", () => {
    sessionStorage.setItem("ore:sidebar-scroll:agency-os", "480");
    sessionStorage.setItem("ore:sidebar-scroll:brand-os", "220");
    render(menu("brand-os"));
    expect(screen.getByRole("navigation").scrollTop).toBe(220);
    fireEvent.scroll(screen.getByRole("navigation"));
    expect(sessionStorage.getItem("ore:sidebar-scroll:agency-os")).toBe("480");
  });
  it("reveals the selected page without saved memory and after a new navigation", () => {
    const view = render(menu("agency-os"));
    expect(screen.getByRole("navigation").scrollTop).toBe(470);
    screen.getByRole("navigation").scrollTop = 0;
    view.rerender(menu("agency-os", "/profile"));
    expect(screen.getByRole("navigation").scrollTop).toBe(470);
  });
  it("does not overwrite memory while the menu is hidden", () => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(0);
    sessionStorage.setItem("ore:sidebar-scroll:agency-os", "720");
    render(menu("agency-os"));
    fireEvent.scroll(screen.getByRole("navigation"));
    expect(sessionStorage.getItem("ore:sidebar-scroll:agency-os")).toBe("720");
  });
});
