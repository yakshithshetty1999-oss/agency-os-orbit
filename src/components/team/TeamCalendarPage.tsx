import { useState, useMemo } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Users, Calendar, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Panel } from "@/components/app/ui-bits";
import { useDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";
import {
  expandLeaveDates,
  isOnLeaveOn,
  leaveClient,
  uniqueMembersOnLeave,
} from "@/lib/team/leave";
import { useTeam, today } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";
import { WorkspaceNav } from "./WorkspaceNav";

type Ev = {
  date: string;
  label: string;
  kind: "task" | "milestone" | "meeting" | "leave";
  time?: string;
  details?: string;
  demo?: boolean;
  // Relationship data for member filtering
  assigneeId?: string | null;
  reviewerId?: string | null;
  projectId?: string;
  projectOwnerId?: string | undefined;
  projectMemberIds?: string[] | undefined;
  leaveUserId?: string;
  meetingParticipantNames?: string[];
};

const color = {
  task: "bg-new/10 text-new",
  milestone: "bg-primary/10 text-primary",
  meeting: "bg-secondary text-foreground",
  leave: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
};

const dayLabel = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

const shortDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function getMonthRange(month: string): { start: string; end: string } {
  const [year, monthNumber] = month.split("-").map(Number) as [number, number];
  const start = `${month}-01`;
  const end = `${month}-${new Date(year, monthNumber, 0).getDate()}`;
  return { start, end };
}

function eventInMonth(event: Ev, month: string): boolean {
  return event.date.startsWith(`${month}-`);
}

function filterEventsByMember(
  events: Ev[],
  memberId: string | "all",
  teamData: ReturnType<typeof useTeam>["data"],
): Ev[] {
  if (memberId === "all" || !teamData) return events;
  const memberName = teamData.members.find((m) => m.user_id === memberId)?.display_name;
  return events.filter((event) => {
    // Tasks: assignee or reviewer
    if (event.kind === "task") {
      return event.assigneeId === memberId || event.reviewerId === memberId;
    }
    // Milestones: project owner or project member
    if (event.kind === "milestone") {
      return (
        event.projectOwnerId === memberId || (event.projectMemberIds?.includes(memberId) ?? false)
      );
    }
    // Leave: leave user
    if (event.kind === "leave") {
      return event.leaveUserId === memberId;
    }
    // Meetings: participant by display name
    if (event.kind === "meeting" && memberName) {
      return event.meetingParticipantNames?.includes(memberName) ?? false;
    }
    return false;
  });
}

function computeSummary(events: Ev[], month: string) {
  const monthEvents = events.filter((e) => eventInMonth(e, month));
  return {
    tasks: monthEvents.filter((e) => e.kind === "task").length,
    milestones: monthEvents.filter((e) => e.kind === "milestone").length,
    meetings: monthEvents.filter((e) => e.kind === "meeting").length,
    leave: monthEvents.filter((e) => e.kind === "leave").length,
  };
}

type TeamCalendarData = NonNullable<ReturnType<typeof useTeam>["data"]>;

type TeamCalendarContentProps = {
  team: ReturnType<typeof useTeam>;
  d: TeamCalendarData;
};

export function TeamCalendarPage() {
  const team = useTeam();
  const d = team.data;

  if (!d) {
    return (
      <TeamGate team={team} title="Team Calendar">
        {null}
      </TeamGate>
    );
  }

  return <TeamCalendarContent team={team} d={d} />;
}

function TeamCalendarContent({ team, d }: TeamCalendarContentProps) {
  const meetings = useDemo((s) => s.meetings);
  const clients = useDemo((s) => s.clients);

  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [view, setView] = useState<"me" | "team">("me");
  const [selectedMember, setSelectedMember] = useState<"all" | string>("all");
  const [lv, setLv] = useState({
    start_date: "",
    end_date: "",
    kind: "Leave",
    note: "",
  });
  const [savingLeave, setSavingLeave] = useState(false);

  const me = d.me.user_id;
  const teamView = view === "team" && team.can("tasks.view_all");
  const myName = team.nameOf(me);

  const nameOf = team.nameOf;
  const todayDate = today();
  const availability = useMemo(() => d.leaveAvailability ?? [], [d.leaveAvailability]);

  // Build one stable event collection for the current data and view scope.
  // Memoizing this collection prevents downstream useMemo dependencies from
  // changing on every render while preserving the existing event rules.
  const evs = useMemo<Ev[]>(() => {
    const events: Ev[] = [];

    // Projects I own or belong to.
    const myProjectIds = new Set(
      d.projects
        .filter((project) => project.owner_id === me || (project.member_ids || []).includes(me))
        .map((project) => project.id),
    );

    // Valid project IDs for milestone filtering.
    const validProjectIds = new Set(d.projects.map((project) => project.id));

    // My Calendar shows tasks assigned to me or awaiting my review.
    // Team View shows all tasks available to the authorised team view.
    // Cancelled tasks are excluded from both views.
    d.tasks
      .filter(
        (task) =>
          task.deadline &&
          (teamView || task.assignee_id === me || task.reviewer_id === me) &&
          task.status !== "Cancelled",
      )
      .forEach((task) => {
        const client = clients.find((item) => item.id === task.client_id)?.name ?? "Internal";
        events.push({
          date: task.deadline!,
          label: `${task.title}${teamView ? ` · ${nameOf(task.assignee_id)}` : ""}`,
          details: `${client} · ${nameOf(task.assignee_id)}`,
          kind: "task",
          assigneeId: task.assignee_id,
          reviewerId: task.reviewer_id,
        });
      });

    // My Calendar shows milestones only for projects I own or belong to.
    // Team View shows all milestones for valid agency projects.
    // Member filtering uses the project owner/member relationships below.
    const milestoneSource = teamView
      ? d.milestones.filter(
          (milestone) => milestone.due && validProjectIds.has(milestone.project_id),
        )
      : d.milestones.filter((milestone) => milestone.due && myProjectIds.has(milestone.project_id));

    milestoneSource.forEach((milestone) => {
      const project = d.projects.find((item) => item.id === milestone.project_id);
      events.push({
        date: milestone.due!,
        label: `◆ ${milestone.title}`,
        details: project?.name ? `Project · ${project.name}` : "Project milestone",
        kind: "milestone",
        projectId: milestone.project_id,
        projectOwnerId: project?.owner_id,
        projectMemberIds: project?.member_ids,
      });
    });

    // Only the approved, minimal availability projection is used here. Detailed
    // leave rows (notes, categories, pending/rejected state) are never rendered
    // in either calendar scope.
    availability
      .filter((leave) => teamView || leave.user_id === me)
      .forEach((leave) => {
        expandLeaveDates(leave).forEach((date) => {
          events.push({
            date,
            label: `${nameOf(leave.user_id)} · On leave`,
            details: "Approved leave",
            kind: "leave",
            leaveUserId: leave.user_id,
          });
        });
      });

    // Demo meetings use participant display names. My Calendar shows meetings
    // that include the current user; Team View shows all demo meetings.
    const meetingSource = teamView
      ? meetings
      : meetings.filter((meeting) => meeting.participants.includes(myName));

    meetingSource.forEach((meeting) => {
      const client = clients.find((item) => item.id === meeting.clientId)?.name;
      events.push({
        date: meeting.date,
        time: meeting.time,
        label: meeting.title,
        details: [
          client ?? (meeting.type === "Internal" ? "Internal" : "Client meeting"),
          meeting.participants.join(", "),
        ]
          .filter(Boolean)
          .join(" · "),
        kind: "meeting",
        demo: true,
        meetingParticipantNames: meeting.participants,
      });
    });

    return events;
  }, [availability, clients, d.milestones, d.projects, d.tasks, me, meetings, myName, nameOf, teamView]);

  const [year, monthNumber] = month.split("-").map(Number) as [number, number];
  const first = new Date(year, monthNumber - 1, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(year, monthNumber, 0).getDate();

  const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, index) => {
    const day = index - offset + 1;
    return day >= 1 && day <= days ? `${month}-${String(day).padStart(2, "0")}` : null;
  });

  const shift = (amount: number) => {
    const next = new Date(year, monthNumber - 1 + amount, 1);
    setMonth(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`);
  };

  const away = availability.filter((leave) => isOnLeaveOn(leave, todayDate));
  const awayToday = useMemo(
    () => uniqueMembersOnLeave(availability, todayDate),
    [availability, todayDate],
  );

  // Compute summary for the current month and member filter
  const filteredEvents = useMemo(
    () => filterEventsByMember(evs, selectedMember, d),
    [evs, selectedMember, d],
  );
  const summary = useMemo(() => computeSummary(filteredEvents, month), [filteredEvents, month]);
  const filteredMonthEvents = useMemo(
    () => filteredEvents.filter((event) => event.date.startsWith(`${month}-`)),
    [filteredEvents, month],
  );
  const filteredAgendaDays = useMemo(
    () => [...new Set(filteredMonthEvents.map((event) => event.date))],
    [filteredMonthEvents],
  );

  const memberOptions = useMemo(
    () => [
      { value: "all", label: "All members" },
      ...d.members.map((m) => ({ value: m.user_id, label: m.display_name })),
    ],
    [d.members],
  );

  return (
    <TeamGate team={team} title="Team Calendar">
      <WorkspaceNav active="calendar" />
      <NewHeader
        title={teamView ? "Team Calendar" : "My Calendar"}
        description={
          teamView
            ? "Agency-wide task deadlines, project milestones, meetings, leave and availability."
            : "Your personal task deadlines, project milestones, meetings and leave."
        }
        actions={
          <>
            <Button
              size="sm"
              variant={view === "me" ? "default" : "outline"}
              onClick={() => {
                setView("me");
                setSelectedMember("all");
              }}
            >
              My calendar
            </Button>
            {team.can("tasks.view_all") && (
              <Button
                size="sm"
                variant={view === "team" ? "default" : "outline"}
                onClick={() => setView("team")}
              >
                Team view
              </Button>
            )}
          </>
        }
      />

      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-start">
          <Button
            size="icon"
            variant="outline"
            aria-label="Previous month"
            onClick={() => shift(-1)}
          >
            <ChevronLeft />
          </Button>
          <b className="min-w-0 flex-1 text-center sm:w-40 sm:flex-none">
            {first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
          </b>
          <Button size="icon" variant="outline" aria-label="Next month" onClick={() => shift(1)}>
            <ChevronRight />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-2 text-xs" aria-label="Calendar event types">
            {Object.entries(color).map(([kind, classes]) => (
              <span key={kind} className={cn("rounded px-2 py-1 capitalize", classes)}>
                {kind}
              </span>
            ))}
          </div>

          {teamView && (
            <div className="flex items-center gap-2">
              <label htmlFor="member-filter" className="sr-only">
                Filter by team member
              </label>
              <Select value={selectedMember} onValueChange={setSelectedMember}>
                <SelectTrigger
                  id="member-filter"
                  className="w-auto min-w-[180px] h-8 text-xs"
                  aria-label="Filter events by team member"
                >
                  <SelectValue placeholder="All members" />
                  <Filter className="mr-2 h-3 w-3" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent>
                  {memberOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      {teamView && (
        <Panel className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4" title="Monthly Summary">
          <div className="flex items-center gap-2 p-3 rounded-lg bg-new/5 border border-new/20">
            <Calendar className="h-5 w-5 text-new" aria-hidden="true" />
            <div>
              <p className="text-2xl font-bold text-new">{summary.tasks}</p>
              <p className="text-xs text-muted-foreground">Tasks</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 border border-primary/20">
            <Calendar className="h-5 w-5 text-primary" aria-hidden="true" />
            <div>
              <p className="text-2xl font-bold text-primary">{summary.milestones}</p>
              <p className="text-xs text-muted-foreground">Milestones</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/5 border border-secondary/20">
            <Calendar className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            <div>
              <p className="text-2xl font-bold text-foreground">{summary.meetings}</p>
              <p className="text-xs text-muted-foreground">Meetings</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
            <Calendar className="h-5 w-5 text-amber-500" aria-hidden="true" />
            <div>
              <p className="text-2xl font-bold text-amber-500">{summary.leave}</p>
              <p className="text-xs text-muted-foreground">Leave / Unavailability</p>
            </div>
          </div>
        </Panel>
      )}

      <p className="mb-3 text-xs text-muted-foreground">
        Calendar dates follow today in Asia/Kolkata. Meeting entries are labelled demo samples.
      </p>

      <div className="hidden grid-cols-7 gap-px overflow-hidden rounded-lg border bg-border text-xs min-[640px]:grid">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <div key={day} className="bg-secondary p-2 text-center font-medium">
            {day}
          </div>
        ))}

        {cells.map((cell, index) => (
          <div
            key={index}
            className={cn(
              "min-h-24 min-w-0 bg-card p-1",
              cell === today() && "ring-2 ring-inset ring-new",
            )}
          >
            {cell && (
              <>
                <p className="text-xs text-muted-foreground">{Number(cell.slice(8))}</p>
                {filteredEvents
                  .filter((event) => event.date === cell)
                  .slice(0, 4)
                  .map((event, eventIndex) => (
                    <p
                      key={eventIndex}
                      className={cn(
                        "mt-0.5 truncate rounded px-1 py-0.5 text-[11px]",
                        color[event.kind],
                      )}
                      title={`${event.demo ? "Demo sample · " : ""}${event.time ? `${event.time} · ` : ""}${event.label}`}
                    >
                      {event.demo ? "Demo · " : ""}
                      {event.time ? `${event.time} ` : ""}
                      {event.label}
                    </p>
                  ))}
                {filteredEvents.filter((event) => event.date === cell).length > 4 && (
                  <p className="text-[11px] text-muted-foreground">
                    +{filteredEvents.filter((event) => event.date === cell).length - 4} more
                  </p>
                )}
              </>
            )}
          </div>
        ))}
      </div>

      <section className="space-y-3 min-[640px]:hidden" aria-label="Calendar agenda">
        {filteredAgendaDays.length ? (
          filteredAgendaDays.map((date) => (
            <div key={date} className="rounded-lg border bg-card p-4">
              <h2 className="mb-3 text-sm font-semibold">
                {dayLabel(date)}
                {date === today() && (
                  <span className="ml-2 text-xs font-medium text-new">Today</span>
                )}
              </h2>

              <ul className="space-y-3">
                {filteredMonthEvents
                  .filter((event) => event.date === date)
                  .map((event, index) => (
                    <li
                      key={`${event.kind}-${event.label}-${index}`}
                      className="flex min-w-0 items-start gap-3"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-1.5 size-2 shrink-0 rounded-full",
                          event.kind === "task"
                            ? "bg-new"
                            : event.kind === "milestone"
                              ? "bg-primary"
                              : event.kind === "leave"
                                ? "bg-amber-500"
                                : "bg-muted-foreground",
                        )}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="break-words text-sm font-medium">{event.label}</p>
                          <span
                            className={cn(
                              "rounded px-2 py-0.5 text-xs capitalize",
                              color[event.kind],
                            )}
                          >
                            {event.kind}
                          </span>
                          {event.demo && (
                            <span className="rounded border px-2 py-0.5 text-xs text-muted-foreground">
                              Demo sample
                            </span>
                          )}
                        </div>

                        {event.time && (
                          <p className="mt-1 text-sm text-muted-foreground">{event.time}</p>
                        )}
                        {event.details && (
                          <p className="mt-1 break-words text-sm text-muted-foreground">
                            {event.details}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
          ))
        ) : (
          <Panel title="No events this month">
            <p className="text-sm text-muted-foreground">
              There are no scheduled tasks, milestones, leave or demo meetings in this month.
            </p>
          </Panel>
        )}
      </section>

      <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
        <Panel className="min-w-0" title="Availability today">
          {d.leaveAvailabilityError ? (
            <p className="text-sm text-muted-foreground" role="status">
              {d.leaveAvailabilityError}
            </p>
          ) : (
            <>
              <p className="mb-2 text-xs text-muted-foreground">
                {awayToday.length} team member{awayToday.length === 1 ? "" : "s"} on approved leave
                today.
              </p>
              {d.members.map((member) => {
                const leave = away.find((item) => item.user_id === member.user_id);
                return (
                  <p
                    key={member.user_id}
                    className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-1 text-sm"
                  >
                    <span className="min-w-0 break-words">{member.display_name}</span>
                    <span
                      className={cn(
                        "break-words",
                        leave ? "text-amber-600" : "text-muted-foreground",
                      )}
                    >
                      {leave ? `On approved leave until ${shortDate(leave.end_date)}` : "Available"}
                    </span>
                  </p>
                );
              })}
            </>
          )}
        </Panel>

        <Panel className="min-w-0" title="Add leave / unavailability">
          <form
            className="grid grid-cols-1 gap-3 text-sm min-[24rem]:grid-cols-2"
            onSubmit={async (event) => {
              event.preventDefault();
              if (savingLeave) return;
              if (!lv.start_date || !lv.end_date) {
                return void toast.error("Start and end dates are required");
              }
              if (lv.end_date < lv.start_date) {
                return void toast.error("End date is before start date");
              }

              setSavingLeave(true);
              try {
                // Status is omitted so the database applies its Pending default.
                const { error } = await leaveClient.from("team_leave").insert({
                  agency_id: d.agency.id,
                  user_id: d.me.user_id,
                  start_date: lv.start_date,
                  end_date: lv.end_date,
                  kind: lv.kind,
                  note: lv.note.trim(),
                });

                if (error) {
                  toast.error(error.message);
                } else {
                  toast.success("Leave request submitted. It is pending manager approval.");
                  setLv({ start_date: "", end_date: "", kind: "Leave", note: "" });
                  await team.reload();
                }
              } finally {
                setSavingLeave(false);
              }
            }}
          >
            <label>
              From
              <Input
                type="date"
                required
                value={lv.start_date}
                max={lv.end_date || undefined}
                onChange={(event) => setLv({ ...lv, start_date: event.target.value })}
              />
            </label>

            <label>
              To
              <Input
                type="date"
                required
                value={lv.end_date}
                min={lv.start_date || undefined}
                onChange={(event) => setLv({ ...lv, end_date: event.target.value })}
              />
            </label>

            <label>
              Type
              <select
                className="mt-1 h-10 w-full rounded-md border bg-background px-3"
                value={lv.kind}
                onChange={(event) => setLv({ ...lv, kind: event.target.value })}
              >
                {["Leave", "Sick leave", "Holiday", "Out of office", "Half day"].map((kind) => (
                  <option key={kind}>{kind}</option>
                ))}
              </select>
            </label>

            <label>
              Note
              <Input
                value={lv.note}
                onChange={(event) => setLv({ ...lv, note: event.target.value })}
              />
            </label>

            <Button
              className="min-h-10 min-[24rem]:col-span-2"
              size="sm"
              disabled={savingLeave}
            >
              {savingLeave ? "Submitting…" : "Submit for approval"}
            </Button>
            <p className="text-xs text-muted-foreground min-[24rem]:col-span-2">
              Requests are saved as Pending. They appear in the calendar only after a manager
              approves them.
            </p>
          </form>
        </Panel>
      </div>
    </TeamGate>
  );
}
