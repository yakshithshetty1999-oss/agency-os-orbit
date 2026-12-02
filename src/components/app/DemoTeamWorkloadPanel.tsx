import { Panel } from "@/components/app/ui-bits";
import { useDemo } from "@/lib/demo/store";
import { TODAY } from "@/lib/demo/data";
import { aggregateDemoTeamWorkload } from "@/lib/demo/dashboardFilters";

export function DemoTeamWorkloadPanel() {
  const employees = useDemo((state) => state.employees);
  const tasks = useDemo((state) => state.tasks);
  const workload = aggregateDemoTeamWorkload(employees, tasks, TODAY);

  return (
    <Panel className="min-w-0" title="Demo Team Workload" description="Sample task counts by assigned employee. Bars show each employee's share of assigned task volume, not capacity or utilisation." bodyClass="p-3 sm:p-4">
      {workload.members.length === 0 ? (
        <p className="text-sm text-muted-foreground">No demo employees are configured, so task assignments cannot be attributed.</p>
      ) : (
        <>
          {workload.totalAssignedTasks === 0 && <p className="mb-3 text-sm text-muted-foreground">No assigned demo tasks are recorded. Employees are shown with zero counts.</p>}
          {workload.unmatchedTaskCount > 0 && <p role="note" className="mb-3 text-xs text-muted-foreground">{workload.unmatchedTaskCount} task {workload.unmatchedTaskCount === 1 ? "assignment does" : "assignments do"} not match a listed employee and were not attributed.</p>}
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            {workload.members.map(({ employee, assignedTasks, statusCounts, overdueTasks, sharePercent }) => (
              <article key={employee.id} className="min-w-0 rounded-lg border bg-background p-3 sm:p-4">
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0"><h3 className="break-words text-sm font-semibold">{employee.name}</h3><p className="mt-0.5 break-words text-xs text-muted-foreground">{employee.role}</p></div>
                  <p className="shrink-0 text-sm font-medium tabular-nums">{assignedTasks} <span className="text-xs font-normal text-muted-foreground">{assignedTasks === 1 ? "task" : "tasks"}</span></p>
                </div>
                <div className="mt-3 flex min-w-0 items-center gap-2">
                  <div role="img" aria-label={`${sharePercent}% of assigned demo task volume`} className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-secondary">
                    <div aria-hidden="true" className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${sharePercent}%` }} />
                  </div>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{sharePercent}% share</span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-4">
                  {(["Not Started", "In Progress", "Review", "Completed"] as const).map((status) => (
                    <div key={status} className="flex min-w-0 items-center justify-between gap-1 rounded-md bg-secondary/50 px-2 py-1.5 text-xs">
                      <dt className="min-w-0 break-words text-muted-foreground">{status}</dt><dd className="shrink-0 font-medium tabular-nums">{statusCounts[status]}</dd>
                    </div>
                  ))}
                </dl>
                <p className={`mt-2 text-xs ${overdueTasks > 0 ? "font-medium text-destructive" : "text-muted-foreground"}`}>Overdue: {overdueTasks}</p>
              </article>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}
