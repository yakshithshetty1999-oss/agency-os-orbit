import { useMemo } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { type TTask, type TProject, type TMember } from "./useTeam";
import { TaskListView } from "./TaskListView";

interface MyTasksViewProps {
  tasks: TTask[];
  currentUserId: string;
  onTaskSelect: (taskId: string) => void;
  projects: TProject[];
  members: TMember[];
}

export function MyTasksView({ tasks, currentUserId, onTaskSelect, projects, members }: MyTasksViewProps) {
  const navigate = useNavigate({ from: "/team-tasks" });
  const search = useSearch({ from: "/team-tasks" });

  const scope = search.scope === "review" ? "review" : "mine";

  const assignedTasks = useMemo(
    () => tasks.filter((t) => t.assignee_id === currentUserId),
    [tasks, currentUserId],
  );

  const reviewingTasks = useMemo(
    () => tasks.filter((t) => t.reviewer_id === currentUserId),
    [tasks, currentUserId],
  );

  const activeTasks = scope === "review" ? reviewingTasks : assignedTasks;

  const handleScopeChange = (newScope: "mine" | "review") => {
    navigate({
      to: "/team-tasks",
      search: (prev) => {
        const next = { ...prev };
        if (newScope === "review") next.scope = "review";
        else delete next.scope;
        return next;
      },
      replace: true,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 border-b pb-2">
        <Button
          variant={scope === "mine" ? "default" : "outline"}
          size="sm"
          onClick={() => handleScopeChange("mine")}
          className="whitespace-nowrap"
        >
          Assigned to Me ({assignedTasks.length})
        </Button>
        <Button
          variant={scope === "review" ? "default" : "outline"}
          size="sm"
          onClick={() => handleScopeChange("review")}
          className="whitespace-nowrap"
        >
          I'm Reviewing ({reviewingTasks.length})
        </Button>
      </div>

      <TaskListView tasks={activeTasks} onTaskSelect={onTaskSelect} projects={projects} members={members} />

      {activeTasks.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <p className="font-medium">
            {scope === "mine" ? "No tasks assigned to you" : "No tasks awaiting your review"}
          </p>
          <p className="text-sm">
            {scope === "mine"
              ? "Tasks assigned to you will appear here."
              : "Tasks requiring your review will appear here."}
          </p>
        </div>
      )}
    </div>
  );
}
