import { useMemo, useState } from "react";
import { useSearch } from "@tanstack/react-router";
import { ArrowUpDown, ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useDemo } from "@/lib/demo/store";
import type { DemoState } from "@/lib/demo/store";
import { type TTask, type TProject, type TMember } from "./useTeam";
import { isOverdue } from "@/lib/team/model";
import { today } from "./useTeam";

type SortDirection = "asc" | "desc";
type SortColumn =
  | "title"
  | "status"
  | "priority"
  | "client"
  | "project"
  | "assignee"
  | "reviewer"
  | "start_date"
  | "deadline";

interface TaskListViewProps {
  tasks: TTask[];
  onTaskSelect: (taskId: string) => void;
  projects: TProject[];
  members: TMember[];
}

const PRIORITY_ORDER: Record<string, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
const STATUS_ORDER: Record<string, number> = {
  "To Do": 0,
  "In Progress": 1,
  "Revision Required": 2,
  Review: 3,
  Approved: 4,
  Completed: 5,
  Blocked: 6,
  Cancelled: 7,
};

function getClientName(
  clientId: string | null | undefined,
  clients: DemoState["clients"],
) {
  return clients.find((c) => c.id === clientId)?.name ?? "Internal";
}

function getProjectName(
  projectId: string | null | undefined,
  projects: TProject[],
) {
  if (!projectId) return "—";
  return projects.find((p) => p.id === projectId)?.name ?? "Unknown project";
}

function getMemberName(
  userId: string | null | undefined,
  members: TMember[],
) {
  if (!userId) return "Unassigned";
  return members.find((m) => m.user_id === userId)?.display_name ?? "Unknown member";
}

export function TaskListView({ tasks, onTaskSelect, projects, members }: TaskListViewProps) {
  const clients = useDemo((s) => s.clients);
  const search = useSearch({ from: "/team-tasks" });
  const [sortColumn, setSortColumn] = useState<SortColumn>("deadline");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  // Search query is now controlled by URL via FilterBar; read from search param
  const searchQuery = search.q ?? "";

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
  };

  const sortedTasks = useMemo(() => {
    let filtered = tasks;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          getClientName(t.client_id, clients).toLowerCase().includes(q),
      );
    }

    return [...filtered].sort((a, b) => {
      let aVal: string | number = "";
      let bVal: string | number = "";

      switch (sortColumn) {
        case "title":
          aVal = a.title.toLowerCase();
          bVal = b.title.toLowerCase();
          break;
        case "status":
          aVal = STATUS_ORDER[a.status] ?? 99;
          bVal = STATUS_ORDER[b.status] ?? 99;
          break;
        case "priority":
          aVal = PRIORITY_ORDER[a.priority] ?? 99;
          bVal = PRIORITY_ORDER[b.priority] ?? 99;
          break;
        case "client":
          aVal = getClientName(a.client_id, clients).toLowerCase();
          bVal = getClientName(b.client_id, clients).toLowerCase();
          break;
        case "project":
          aVal = getProjectName(a.project_id, projects).toLowerCase();
          bVal = getProjectName(b.project_id, projects).toLowerCase();
          break;
        case "assignee":
          aVal = getMemberName(a.assignee_id, members).toLowerCase();
          bVal = getMemberName(b.assignee_id, members).toLowerCase();
          break;
        case "reviewer":
          aVal = getMemberName(a.reviewer_id, members).toLowerCase();
          bVal = getMemberName(b.reviewer_id, members).toLowerCase();
          break;
        case "start_date":
          aVal = a.start_date ?? "9999-12-31";
          bVal = b.start_date ?? "9999-12-31";
          break;
        case "deadline":
          aVal = a.deadline ?? "9999-12-31";
          bVal = b.deadline ?? "9999-12-31";
          break;
      }

      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [tasks, searchQuery, sortColumn, sortDirection, clients, projects, members]);

  const SortIcon = ({ column }: { column: SortColumn }) => {
    if (sortColumn !== column) return <ArrowUpDown className="size-3.5 text-muted-foreground" />;
    return sortDirection === "asc" ? (
      <ChevronUp className="size-3.5" />
    ) : (
      <ChevronDown className="size-3.5" />
    );
  };

  const PriorityBadge = ({ priority }: { priority: string }) => {
    const variant: "destructive" | "secondary" = priority === "Urgent" || priority === "High" ? "destructive" : "secondary";
    return (
      <Badge variant={variant} className="text-xs">
        {priority}
      </Badge>
    );
  };

  const StatusBadge = ({ status }: { status: string }) => {
    return (
      <Badge variant="outline" className="text-xs">
        {status}
      </Badge>
    );
  };

  const OverdueIndicator = ({
    deadline,
    status,
  }: {
    deadline: TTask["deadline"];
    status: TTask["status"];
  }) => {
    if (!deadline) return null;
    const overdue = isOverdue({ deadline, status }, today());
    return overdue ? <span className="text-destructive text-xs font-medium">Overdue</span> : null;
  };

  return (
    <div className="space-y-3">
      <div className="rounded-md border overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-secondary/50">
            <tr>
              {[
                { key: "title", label: "Title" },
                { key: "status", label: "Status" },
                { key: "priority", label: "Priority" },
                { key: "client", label: "Client / Brand" },
                { key: "project", label: "Project" },
                { key: "assignee", label: "Assignee" },
                { key: "reviewer", label: "Reviewer" },
                { key: "start_date", label: "Start" },
                { key: "deadline", label: "Deadline" },
              ].map((col) => (
                <th
                  key={col.key}
                  className="px-3 py-2 text-left font-medium text-xs uppercase tracking-wider text-muted-foreground hover:bg-secondary/50 cursor-pointer select-none"
                  onClick={() => handleSort(col.key as SortColumn)}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    <SortIcon column={col.key as SortColumn} />
                  </div>
                </th>
              ))}
              <th className="px-3 py-2 text-right font-medium text-xs uppercase tracking-wider text-muted-foreground">
                Overdue
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {sortedTasks.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-3 py-8 text-center text-muted-foreground">
                  No tasks match the current filters.
                </td>
              </tr>
            ) : (
              sortedTasks.map((task) => (
                <tr
                  key={task.id}
                  className="hover:bg-secondary/30 cursor-pointer transition"
                  onClick={() => onTaskSelect(task.id)}
                >
                  <td className="px-3 py-2 font-medium break-words">{task.title}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={task.status} />
                  </td>
                  <td className="px-3 py-2">
                    <PriorityBadge priority={task.priority} />
                  </td>
                  <td className="px-3 py-2">{getClientName(task.client_id, clients)}</td>
                  <td className="px-3 py-2">{getProjectName(task.project_id, projects)}</td>
                  <td className="px-3 py-2">{getMemberName(task.assignee_id, members)}</td>
                  <td className="px-3 py-2">{getMemberName(task.reviewer_id, members)}</td>
                  <td className="px-3 py-2 text-muted-foreground">{task.start_date ?? "—"}</td>
                  <td className="px-3 py-2 text-muted-foreground">{task.deadline ?? "—"}</td>
                  <td className="px-3 py-2 text-right">
                    <OverdueIndicator deadline={task.deadline} status={task.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {sortedTasks.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {sortedTasks.length} task{sortedTasks.length !== 1 ? "s" : ""} • Sorted by {sortColumn} (
          {sortDirection})
        </p>
      )}
    </div>
  );
}
