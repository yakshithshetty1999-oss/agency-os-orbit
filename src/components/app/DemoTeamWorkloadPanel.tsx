import { EmptyState, Panel } from "@/components/app/ui-bits";
import { useDemo } from "@/lib/demo/store";
import { TODAY } from "@/lib/demo/data";
import { aggregateDemoTeamWorkload } from "@/lib/demo/dashboardFilters";

export function DemoTeamWorkloadPanel() {
  const employees = useDemo((state) => state.employees);
  const tasks = useDemo((state) => state.tasks);
  const workload = aggregateDemoTeamWorkload(employees, tasks, TODAY);

  return (
    <Panel className="min-w-0" title="Demo Team Workload" description="Agency demo task counts by assigned employee. Bars show each employee's share of assigned task volume, not capacity or utilisation." bodyClass="p-0">
      {workload.members.length === 0 ? (
        <div className="p-4"><EmptyState title="No demo employees are configured." hint="Task assignments cannot be attributed without employee records." /></div>
      ) : (
        <>
          {workload.totalAssignedTasks === 0 && <p className="px-4 pt-4 text-sm text-muted-foreground">No assigned demo tasks are recorded. Employees are shown with zero counts.</p>}
          {workload.unmatchedTaskCount > 0 && <p role="note" className="px-4 pt-4 text-xs text-muted-foreground">{workload.unmatchedTaskCount} task {workload.unmatchedTaskCount === 1 ? "assignment does" : "assignments do"} not match a listed employee and were not attributed.</p>}
          <p id="team-workload-scroll-help" className="px-4 pt-3 text-xs text-muted-foreground">Scroll horizontally to view every status count. Task volume is not a measure of capacity or performance.</p>
          <div role="region" aria-label="Demo team workload table" aria-describedby="team-workload-scroll-help" tabIndex={0} className="overflow-x-auto rounded-b-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
            <table className="w-full min-w-[880px] text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-y bg-secondary/30">
                  {["Employee", "Role", "Not Started", "In Progress", "Review", "Completed", "Overdue", "Task volume share", "Total assigned"].map((heading) => <th key={heading} scope="col" className="px-3 py-2 text-left font-medium">{heading}</th>)}
                </tr>
              </thead>
              <tbody>
                {workload.members.map(({ employee, assignedTasks, statusCounts, overdueTasks, sharePercent }) => (
                  <tr key={employee.id} className="border-b last:border-0">
                    <th scope="row" className="px-3 py-3 text-left font-medium">{employee.name}</th>
                    <td className="px-3 py-3 text-muted-foreground">{employee.role || "Role unavailable"}</td>
                    <td className="px-3 py-3 tabular-nums">{statusCounts["Not Started"]}</td>
                    <td className="px-3 py-3 tabular-nums">{statusCounts["In Progress"]}</td>
                    <td className="px-3 py-3 tabular-nums">{statusCounts.Review}</td>
                    <td className="px-3 py-3 tabular-nums">{statusCounts.Completed}</td>
                    <td className={overdueTasks > 0 ? "px-3 py-3 font-medium tabular-nums text-destructive" : "px-3 py-3 tabular-nums"}>{overdueTasks}</td>
                    <td className="w-40 px-3 py-3">
                      <div className="flex items-center gap-2">
                        <div role="img" aria-label={`${sharePercent}% of assigned demo task volume`} className="h-2 min-w-[4rem] flex-1 overflow-hidden rounded-full bg-secondary">
                          <div aria-hidden="true" className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${sharePercent}%` }} />
                        </div>
                        <span className="text-xs tabular-nums text-muted-foreground">{sharePercent}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-medium tabular-nums">{assignedTasks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {workload.members.every((member) => member.overdueTasks === 0) && <p className="px-4 py-3 text-xs text-muted-foreground">No overdue demo tasks in this snapshot.</p>}
        </>
      )}
    </Panel>
  );
}
