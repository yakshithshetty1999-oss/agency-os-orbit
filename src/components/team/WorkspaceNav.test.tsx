import { describe, expect, it } from "vitest";
import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { WorkspaceNav } from "./WorkspaceNav";

type MockSearch = (
  current: Record<string, unknown>,
) => Record<string, unknown>;

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    search,
    replace,
    ...rest
  }: { children: ReactNode; to: string; search?: MockSearch; replace?: boolean } & Record<
    string,
    unknown
  >) => {
    let href = to;
    if (search) {
      const params = new URLSearchParams();
      Object.entries(search({})).forEach(([k, v]) => params.set(k, String(v)));
      href += `?${params.toString()}`;
    }
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

describe("WorkspaceNav", () => {
  it("renders all five navigation items", () => {
    render(<WorkspaceNav active="board" />);
    expect(screen.getByText("Board")).toBeInTheDocument();
    expect(screen.getByText("List")).toBeInTheDocument();
    expect(screen.getByText("My Tasks")).toBeInTheDocument();
    expect(screen.getByText("Calendar")).toBeInTheDocument();
    expect(screen.getByText("Team Workload")).toBeInTheDocument();
  });

  it("highlights Board as active by default", () => {
    render(<WorkspaceNav active="board" />);
    const boardLink = screen.getByText("Board").closest("a");
    expect(boardLink).toHaveAttribute("aria-current", "page");
    expect(boardLink).toHaveClass("bg-background");
  });

  it("highlights List when active", () => {
    render(<WorkspaceNav active="list" />);
    const listLink = screen.getByText("List").closest("a");
    expect(listLink).toHaveAttribute("aria-current", "page");
  });

  it("highlights My Tasks when active", () => {
    render(<WorkspaceNav active="my-tasks" />);
    const myTasksLink = screen.getByText("My Tasks").closest("a");
    expect(myTasksLink).toHaveAttribute("aria-current", "page");
  });

  it("highlights Calendar when active", () => {
    render(<WorkspaceNav active="calendar" />);
    const calendarLink = screen.getByText("Calendar").closest("a");
    expect(calendarLink).toHaveAttribute("aria-current", "page");
  });

  it("highlights Team Workload when active", () => {
    render(<WorkspaceNav active="workload" />);
    const workloadLink = screen.getByText("Team Workload").closest("a");
    expect(workloadLink).toHaveAttribute("aria-current", "page");
  });

  it("Board, List, My Tasks links point to /team-tasks with mode search param", () => {
    render(<WorkspaceNav active="board" />);
    const boardLink = screen.getByText("Board").closest("a");
    const listLink = screen.getByText("List").closest("a");
    const myTasksLink = screen.getByText("My Tasks").closest("a");

    expect(boardLink).toHaveAttribute("href", "/team-tasks?mode=board");
    expect(listLink).toHaveAttribute("href", "/team-tasks?mode=list");
    expect(myTasksLink).toHaveAttribute("href", "/team-tasks?mode=my-tasks");
  });

  it("Calendar link points to /team-calendar", () => {
    render(<WorkspaceNav active="calendar" />);
    const calendarLink = screen.getByText("Calendar").closest("a");
    expect(calendarLink).toHaveAttribute("href", "/team-calendar");
  });

  it("Team Workload link points to /team-dashboard", () => {
    render(<WorkspaceNav active="workload" />);
    const workloadLink = screen.getByText("Team Workload").closest("a");
    expect(workloadLink).toHaveAttribute("href", "/team-dashboard");
  });

  it("has correct ARIA label", () => {
    render(<WorkspaceNav active="board" />);
    expect(screen.getByRole("navigation")).toHaveAttribute("aria-label", "Task workspace views");
  });

  it("icons are present for each item", () => {
    render(<WorkspaceNav active="board" />);
    const svgs = screen.getAllByTestId("icon");
    expect(svgs.length).toBe(5);
  });
});