import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/app/ui-bits";
import { useActivityEvents } from "@/lib/activity/useActivityEvents";
import { presentActivityEvent } from "@/lib/activity/presenters";
import {
  normalizeLeaveStatus,
  pendingLeaveRequestsForManager,
  uniqueMembersOnLeave,
} from "@/lib/team/leave";
import { useMemo } from "react";
import { useDepartments } from "./useDepartments";
import { TeamGate } from "./TeamGate";
import { today, useTeam } from "./useTeam";

const SECTION_LINKS = [
  ["members", "Members"],
  ["roles", "Roles & permissions"],
  ["invitations", "Invitations"],
  ["departments", "Departments"],
  ["collaboration", "Collaboration"],
  ["leave", "Leave & availability"],
] as const;

export function TeamWorkspaceDashboard() {
  const team = useTeam();
  const data = team.data;
  const departmentData = useDepartments(data?.agency.id ?? "");
  const { events, loaded, error } = useActivityEvents({
    product: "agency_os",
    agencyId: data?.agency.id,
  });
  const actorNames = useMemo(
    () => ({
      actors: Object.fromEntries(
        data?.members.map((member) => [
          member.user_id,
          member.display_name || member.email,
        ]) ?? [],
      ),
    }),
    [data?.members],
  );
  const recentActivity = useMemo(
    () =>
      events
        .map((event) => presentActivityEvent(event, actorNames))
        .sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at))
        .slice(0, 5),
    [events, actorNames],
  );

  if (!data) return <TeamGate team={team} title="Team Workspace">{null}</TeamGate>;

  const day = today();
  const awayToday = uniqueMembersOnLeave(data.leaveAvailability ?? [], day);
  const pendingInvitations = data.invites.filter(
    (invite) =>
      invite.revoked_at === null &&
      invite.used_at === null &&
      Date.parse(invite.expires_at) > Date.now(),
  );
  const pendingReview = pendingLeaveRequestsForManager(
    data.leave,
    data.me.user_id,
    team.can("team.manage"),
  ).length;
  const myPendingLeave = data.leave.filter(
    (leave) =>
      leave.user_id === data.me.user_id && normalizeLeaveStatus(leave) === "Pending",
  ).length;

  return (
    <div className="space-y-4">
      <Panel title={`Overview · ${data.agency.name}`}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Link
            to="/team-workspace"
            search={{ tab: "members" }}
            className="rounded-lg border p-4 transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <p className="text-sm text-muted-foreground">Team members</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">{data.members.length}</p>
          </Link>
          <Link
            to="/team-workspace"
            search={{ tab: "departments" }}
            className="rounded-lg border p-4 transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <p className="text-sm text-muted-foreground">Departments</p>
            {departmentData.error ? (
              <p className="mt-2 text-sm" role="status">Unavailable</p>
            ) : departmentData.loading ? (
              <p className="mt-2 text-sm" role="status">Loading…</p>
            ) : (
              <p className="mt-1 text-3xl font-semibold tabular-nums">
                {departmentData.departments.length}
              </p>
            )}
          </Link>
          <Link
            to="/team-workspace"
            search={{ tab: "invitations" }}
            className="rounded-lg border p-4 transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <p className="text-sm text-muted-foreground">Pending invitations</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">
              {pendingInvitations.length}
            </p>
          </Link>
          <Link
            to="/team-workspace"
            search={{ tab: "leave" }}
            className="rounded-lg border p-4 transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <p className="text-sm text-muted-foreground">On approved leave today</p>
            {data.leaveAvailabilityError ? (
              <p className="mt-2 text-sm" role="status">{data.leaveAvailabilityError}</p>
            ) : (
              <p className="mt-1 text-3xl font-semibold tabular-nums">{awayToday.length}</p>
            )}
          </Link>
        </div>
        {(pendingReview > 0 || myPendingLeave > 0) && (
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            {pendingReview > 0 && (
              <Link
                to="/team-workspace"
                search={{ tab: "leave" }}
                className="rounded-md border px-3 py-2 hover:bg-accent"
              >
                {pendingReview} leave request{pendingReview === 1 ? "" : "s"} to review
              </Link>
            )}
            {myPendingLeave > 0 && (
              <Link
                to="/team-workspace"
                search={{ tab: "leave" }}
                className="rounded-md border px-3 py-2 hover:bg-accent"
              >
                {myPendingLeave} of your leave request{myPendingLeave === 1 ? "" : "s"} pending
              </Link>
            )}
          </div>
        )}
      </Panel>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel
          title="Departments"
          description="Current member allocation across the agency."
          action={
            <Button asChild size="sm" variant="outline">
              <Link to="/team-workspace" search={{ tab: "departments" }}>Manage</Link>
            </Button>
          }
        >
          {departmentData.error ? (
            <p className="text-sm text-destructive" role="alert">{departmentData.error}</p>
          ) : departmentData.loading ? (
            <p className="text-sm text-muted-foreground" role="status">Loading departments…</p>
          ) : departmentData.departments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No departments yet.</p>
          ) : (
            <ul className="divide-y">
              {departmentData.departments.slice(0, 6).map((department) => (
                <li key={department.id || department.name}>
                  <Link
                    to="/team-workspace"
                    search={{ tab: "departments" }}
                    className="flex items-center justify-between gap-3 py-2 text-sm hover:text-primary"
                  >
                    <span className="min-w-0 truncate">{department.name}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {department.memberCount} member{department.memberCount === 1 ? "" : "s"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Recent team activity"
          description="Latest activity records visible to your agency account."
          action={
            <Button asChild size="sm" variant="outline">
              <Link to="/team-workspace" search={{ tab: "activity" }}>View logs</Link>
            </Button>
          }
        >
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              Activity could not be loaded. Open Activity Logs to retry.
            </p>
          ) : !loaded ? (
            <p className="text-sm text-muted-foreground" role="status">Loading activity…</p>
          ) : recentActivity.length === 0 ? (
            <p className="text-sm text-muted-foreground">No team activity has been recorded yet.</p>
          ) : (
            <ul className="divide-y">
              {recentActivity.map((entry) => (
                <li key={entry.id} className="py-2">
                  <p className="text-sm font-medium">{entry.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {entry.actor_name} ·{" "}
                    {new Date(entry.occurred_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Workspace shortcuts">
        <div className="flex flex-wrap gap-2">
          {SECTION_LINKS.map(([tab, label]) => (
            <Button key={tab} asChild size="sm" variant="outline">
              <Link to="/team-workspace" search={{ tab }}>{label}</Link>
            </Button>
          ))}
        </div>
      </Panel>
    </div>
  );
}
