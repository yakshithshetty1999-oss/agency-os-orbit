import { Link } from "@tanstack/react-router";
import { KanbanSquare, ListTodo, UserCircle, CalendarDays, Gauge } from "lucide-react";
import { cn } from "@/lib/utils";

type ActiveView = "board" | "list" | "my-tasks" | "calendar" | "workload";

interface WorkspaceNavProps {
  active: ActiveView;
}

const navigationItems = [
  {
    key: "board" as const,
    label: "Board",
    icon: KanbanSquare,
    to: "/team-tasks",
    search: { mode: "board" as const },
  },
  {
    key: "list" as const,
    label: "List",
    icon: ListTodo,
    to: "/team-tasks",
    search: { mode: "list" as const },
  },
  {
    key: "my-tasks" as const,
    label: "My Tasks",
    icon: UserCircle,
    to: "/team-tasks",
    search: { mode: "my-tasks" as const },
  },
  { key: "calendar" as const, label: "Calendar", icon: CalendarDays, to: "/team-calendar" },
  { key: "workload" as const, label: "Team Workload", icon: Gauge, to: "/team-dashboard" },
] as const;

export function WorkspaceNav({ active }: WorkspaceNavProps) {
  return (
    <nav
      className="mb-4 flex overflow-x-auto gap-1 p-1 bg-secondary/40 rounded-lg"
      aria-label="Task workspace views"
    >
      {navigationItems.map((item) => {
        const isActive = item.key === active;
        const isTeamTasksRoute = item.to === "/team-tasks";

        if (isTeamTasksRoute && item.search) {
          return (
            <Link
              key={item.key}
              to={item.to}
              search={(prev) => ({ ...prev, ...item.search })}
              replace
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md whitespace-nowrap transition",
                isActive
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <item.icon className="size-4" data-testid="icon" />
              {item.label}
            </Link>
          );
        }

        return (
          <Link
            key={item.key}
            to={item.to}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md whitespace-nowrap transition",
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
            aria-current={isActive ? "page" : undefined}
          >
            <item.icon className="size-4" data-testid="icon" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
