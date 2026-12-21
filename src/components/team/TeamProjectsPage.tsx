import { useSessionState } from "@/hooks/useSessionState";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { CheckCircle2, Circle, Pencil, Plus, Send, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Bar, Panel, StatusBadge } from "@/components/app/ui-bits";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useDemo } from "@/lib/demo/store";
import {
  isProjectPriority,
  MILESTONE_STATUSES,
  milestoneDoneFromStatus,
  milestoneStatusUpdate,
  milestoneStatusFromValues,
  parseMentions,
  PRIORITIES,
  PROJECT_STATUSES,
  projectsForFilters,
  projectProgress,
  type MilestoneStatus,
  type ProjectPriority,
} from "@/lib/team/model";
import { useTeam, today, type TMilestone, type TProject } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";
import { NewTaskButton } from "./TaskForm";
import { TaskCard } from "./TeamTasksPage";
import { TaskDrawer } from "./TaskDrawer";

type ProjectDraft = {
  name: string;
  description: string;
  client_id: string;
  owner_id: string;
  start_date: string;
  deadline: string;
  deliverables: string;
  member_ids: string[];
  priority: ProjectPriority;
  status: (typeof PROJECT_STATUSES)[number];
};

type MilestoneDraft = {
  title: string;
  description: string;
  due: string;
  status: MilestoneStatus;
};

function storedValue(record: object, key: string): unknown {
  return Object.getOwnPropertyDescriptor(record, key)?.value;
}

function projectDraft(project: TProject | undefined, userId: string): ProjectDraft {
  const priority = storedValue(project ?? {}, "priority");
  const startDate = storedValue(project ?? {}, "start_date");

  return {
    name: project?.name ?? "",
    description: project?.description ?? "",
    client_id: project?.client_id ?? "",
    owner_id: project?.owner_id ?? userId,
    start_date: typeof startDate === "string" ? startDate : "",
    deadline: project?.deadline ?? "",
    deliverables: project?.deliverables ?? "",
    member_ids: project?.member_ids ?? [],
    priority: isProjectPriority(priority) ? priority : "Medium",
    status: PROJECT_STATUSES.find((status) => status === project?.status) ?? "Planning",
  };
}

function milestoneDraft(milestone: TMilestone): MilestoneDraft {
  const description = storedValue(milestone, "description");
  return {
    title: milestone.title,
    description: typeof description === "string" ? description : "",
    due: milestone.due ?? "",
    status: milestoneStatusFromValues(storedValue(milestone, "status"), milestone.done),
  };
}

function ProjectForm({
  team,
  project,
}: {
  team: ReturnType<typeof useTeam>;
  project?: TProject;
}) {
  const data = team.data!;
  const clients = useDemo((state) => state.clients);
  const [form, setForm] = useSessionState(`project-form:${project?.id ?? "new"}`, () => projectDraft(project, data.me.user_id));
  const [open, setOpen] = useSessionState(`project-form-open:${project?.id ?? "new"}`, false);
  const selectClassName = "mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm";

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = {
      agency_id: data.agency.id,
      name: form.name.trim(),
      description: form.description,
      client_id: form.client_id || null,
      owner_id: form.owner_id,
      start_date: form.start_date || null,
      deadline: form.deadline || null,
      deliverables: form.deliverables,
      member_ids: form.member_ids,
      priority: form.priority,
      status: form.status,
    };

    const result = project
      ? await supabase.from("team_projects").update(values).eq("id", project.id)
      : await supabase.from("team_projects").insert(values);
    if (result.error) {
      toast.error(result.error.message);
      return;
    }

    toast.success(project ? "Project updated" : "Project created");
    setOpen(false);
    void team.reload();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) setForm(projectDraft(project, data.me.user_id));
      }}
    >
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant={project ? "outline" : "default"}
          className={
            project ? undefined : "bg-new text-destructive-foreground hover:bg-new/90"
          }
        >
          {project ? <Pencil /> : <Plus />}
          {project ? "Edit project" : "New project"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{project ? "Edit project" : "New project"}</DialogTitle>
        </DialogHeader>
        <form className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2" onSubmit={submit}>
          <label className="sm:col-span-2">
            Name
            <Input
              className="mt-1"
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </label>
          <label className="sm:col-span-2">
            Description
            <Textarea
              className="mt-1"
              rows={2}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </label>
          <label>
            Client
            <select
              className={selectClassName}
              value={form.client_id}
              onChange={(event) => setForm({ ...form, client_id: event.target.value })}
            >
              <option value="">Internal</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Owner
            <select
              className={selectClassName}
              value={form.owner_id}
              onChange={(event) => setForm({ ...form, owner_id: event.target.value })}
            >
              {data.members.map((member) => (
                <option key={member.user_id} value={member.user_id}>
                  {member.display_name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select
              className={selectClassName}
              value={form.priority}
              onChange={(event) => {
                if (isProjectPriority(event.target.value)) {
                  setForm({ ...form, priority: event.target.value });
                }
              }}
            >
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select
              className={selectClassName}
              value={form.status}
              onChange={(event) => {
                const status = PROJECT_STATUSES.find((item) => item === event.target.value);
                if (status) setForm({ ...form, status });
              }}
            >
              {PROJECT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label>
            Start date
            <Input
              className="mt-1"
              type="date"
              value={form.start_date}
              onChange={(event) => setForm({ ...form, start_date: event.target.value })}
            />
          </label>
          <label>
            Deadline
            <Input
              className="mt-1"
              type="date"
              required
              value={form.deadline}
              onChange={(event) => setForm({ ...form, deadline: event.target.value })}
            />
          </label>
          <label className="sm:col-span-2">
            Deliverables
            <Textarea
              className="mt-1"
              rows={2}
              required
              placeholder="e.g. 12 static ads, 4 reels, landing page"
              value={form.deliverables}
              onChange={(event) => setForm({ ...form, deliverables: event.target.value })}
            />
          </label>
          <fieldset className="sm:col-span-2">
            <legend>Team members</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {data.members.map((member) => (
                <label
                  key={member.user_id}
                  className="flex items-center gap-1 rounded border px-2 py-1"
                >
                  <input
                    type="checkbox"
                    checked={form.member_ids.includes(member.user_id)}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        member_ids: event.target.checked
                          ? [...form.member_ids, member.user_id]
                          : form.member_ids.filter((id) => id !== member.user_id),
                      })
                    }
                  />
                  {member.display_name}
                </label>
              ))}
            </div>
          </fieldset>
          <Button className="sm:col-span-2" type="submit">
            {project ? "Save project" : "Create project"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ProjectDetail({ team, project }: { team: ReturnType<typeof useTeam>; project: TProject }) {
  const data = team.data!;
  const canManageProject =
    team.can("projects.manage") || project.owner_id === data.me.user_id;
  const [milestoneForm, setMilestoneForm] = useSessionState<MilestoneDraft>(`milestone-new:${project.id}`, {
    title: "",
    description: "",
    due: "",
    status: "Not Started",
  });
  const [editingMilestoneId, setEditingMilestoneId] = useSessionState<string | null>(`milestone-id:${project.id}`, null);
  const [editingMilestone, setEditingMilestone] = useSessionState<MilestoneDraft | null>(`milestone-form:${project.id}`, null);
  const [messages, setMessages] = useState<Tables<"team_messages">[]>([]);
  const [messageBody, setMessageBody] = useSessionState(`project-message:${project.id}`, "");
  const [openTaskId, setOpenTaskId] = useSessionState<string | null>(`project-task:${project.id}`, null);

  const loadMessages = useCallback(async () => {
    const { data: rows, error } = await supabase
      .from("team_messages")
      .select("*")
      .eq("project_id", project.id)
      .is("task_id", null)
      .order("created_at");
    if (error) {
      toast.error(error.message);
      return;
    }
    setMessages(rows ?? []);
  }, [project.id]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const tasks = data.tasks.filter((task) => task.project_id === project.id);
  const milestones = data.milestones.filter((milestone) => milestone.project_id === project.id);
  const progress = projectProgress(tasks, project.id);
  const isLate =
    !!project.deadline &&
    project.deadline < today() &&
    !["Delivered", "Cancelled"].includes(project.status);
  const startDate = storedValue(project, "start_date");
  const priority = storedValue(project, "priority");

  const addMilestone = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = {
      project_id: project.id,
      agency_id: data.agency.id,
      title: milestoneForm.title.trim(),
      due: milestoneForm.due || null,
      description: milestoneForm.description,
      status: milestoneForm.status,
      done: milestoneDoneFromStatus(milestoneForm.status),
    };
    const { error } = await supabase.from("team_milestones").insert(values);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Milestone added");
    setMilestoneForm({ title: "", description: "", due: "", status: "Not Started" });
    void team.reload();
  };

  const updateMilestone = async (milestone: TMilestone, draft: MilestoneDraft) => {
    const values = {
      title: draft.title.trim(),
      due: draft.due || null,
      description: draft.description,
      status: draft.status,
      done: milestoneDoneFromStatus(draft.status),
    };
    const { error } = await supabase
      .from("team_milestones")
      .update(values)
      .eq("id", milestone.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Milestone updated");
    setEditingMilestoneId(null);
    setEditingMilestone(null);
    void team.reload();
  };

  const updateMilestoneStatus = async (milestone: TMilestone, status: MilestoneStatus) => {
    const { error } = await supabase
      .from("team_milestones")
      .update(milestoneStatusUpdate(status))
      .eq("id", milestone.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    void team.reload();
  };

  const updateProjectStatus = async (status: (typeof PROJECT_STATUSES)[number]) => {
    const { error } = await supabase
      .from("team_projects")
      .update({ status })
      .eq("id", project.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    void team.reload();
  };

  const postMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = messageBody.trim();
    if (!body) return;
    const { error } = await supabase.from("team_messages").insert({
      agency_id: data.agency.id,
      project_id: project.id,
      kind: "discussion",
      body,
      mentions: parseMentions(body, data.members),
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setMessageBody("");
    void loadMessages();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Project details</p>
        {canManageProject && <ProjectForm team={team} project={project} />}
      </div>

      <div className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-5">
        <p>
          Owner
          <br />
          <b>{team.nameOf(project.owner_id)}</b>
        </p>
        <p>
          Priority
          <br />
          <b>{isProjectPriority(priority) ? priority : "Medium"}</b>
        </p>
        <p>
          Start date
          <br />
          <b>{typeof startDate === "string" && startDate ? startDate : "—"}</b>
        </p>
        <p>
          Deadline
          <br />
          <b className={isLate ? "text-destructive" : ""}>
            {project.deadline ?? "—"}
            {isLate && " (delayed)"}
          </b>
        </p>
        <label>
          Status
          <br />
          <select
            disabled={!canManageProject}
            className="h-8 rounded-md border bg-background px-2 text-xs"
            value={project.status}
            onChange={(event) => {
              const status = PROJECT_STATUSES.find((item) => item === event.target.value);
              if (status) void updateProjectStatus(status);
            }}
          >
            {PROJECT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="text-sm">
        Progress {progress}% <Bar value={progress} />
      </div>
      <p className="text-sm">
        <b>Deliverables:</b> {project.deliverables || "—"}
      </p>
      <p className="text-xs text-muted-foreground">
        Team: {project.member_ids.map((id) => team.nameOf(id)).join(", ") || "—"}
      </p>

      <Panel title={`Milestones (${milestones.length})`}>
        <div className="space-y-2">
          {milestones.map((milestone) => {
            const status = milestoneStatusFromValues(
              storedValue(milestone, "status"),
              milestone.done,
            );
            const description = storedValue(milestone, "description");
            const isEditing = editingMilestoneId === milestone.id && editingMilestone !== null;

            return (
              <div key={milestone.id} className="rounded-md border p-3">
                {isEditing && editingMilestone ? (
                  <form
                    className="grid gap-2 sm:grid-cols-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void updateMilestone(milestone, editingMilestone);
                    }}
                  >
                    <label className="sm:col-span-2">
                      Title
                      <Input
                        className="mt-1"
                        required
                        value={editingMilestone.title}
                        onChange={(event) =>
                          setEditingMilestone({
                            ...editingMilestone,
                            title: event.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="sm:col-span-2">
                      Description
                      <Textarea
                        className="mt-1"
                        rows={2}
                        value={editingMilestone.description}
                        onChange={(event) =>
                          setEditingMilestone({
                            ...editingMilestone,
                            description: event.target.value,
                          })
                        }
                      />
                    </label>
                    <label>
                      Due date
                      <Input
                        className="mt-1"
                        type="date"
                        value={editingMilestone.due}
                        onChange={(event) =>
                          setEditingMilestone({ ...editingMilestone, due: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Status
                      <select
                        className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                        value={editingMilestone.status}
                        onChange={(event) => {
                          const nextStatus = MILESTONE_STATUSES.find(
                            (item) => item === event.target.value,
                          );
                          if (nextStatus) {
                            setEditingMilestone({
                              ...editingMilestone,
                              status: nextStatus,
                            });
                          }
                        }}
                      >
                        {MILESTONE_STATUSES.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="flex gap-2 sm:col-span-2">
                      <Button type="submit" size="sm">
                        Save milestone
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingMilestoneId(null);
                          setEditingMilestone(null);
                        }}
                      >
                        <X />
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-start gap-2">
                    {status === "Completed" ? (
                      <CheckCircle2
                        aria-label="Completed"
                        className="mt-0.5 size-4 shrink-0 text-primary"
                      />
                    ) : (
                      <Circle
                        aria-label="Not completed"
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={
                            status === "Completed"
                              ? "font-medium line-through text-muted-foreground"
                              : "font-medium"
                          }
                        >
                          {milestone.title}
                        </span>
                        <StatusBadge status={status} />
                        {canManageProject && (
                          <select
                            aria-label={`Update status for milestone ${milestone.title}`}
                            className="h-7 rounded-md border bg-background px-2 text-xs"
                            value={status}
                            onChange={(event) => {
                              const nextStatus = MILESTONE_STATUSES.find(
                                (item) => item === event.target.value,
                              );
                              if (nextStatus) {
                                void updateMilestoneStatus(milestone, nextStatus);
                              }
                            }}
                          >
                            {MILESTONE_STATUSES.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </select>
                        )}
                        <span
                          className={`ml-auto text-xs ${
                            status !== "Completed" &&
                            milestone.due &&
                            milestone.due < today()
                              ? "text-destructive"
                              : "text-muted-foreground"
                          }`}
                        >
                          {milestone.due ?? "No due date"}
                        </span>
                      </div>
                      {typeof description === "string" && description && (
                        <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">
                          {description}
                        </p>
                      )}
                    </div>
                    {canManageProject && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Edit milestone ${milestone.title}`}
                        onClick={() => {
                          setEditingMilestoneId(milestone.id);
                          setEditingMilestone(milestoneDraft(milestone));
                        }}
                      >
                        <Pencil />
                        Edit
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {!milestones.length && (
            <p className="text-xs text-muted-foreground">No milestones yet.</p>
          )}
        </div>

        {canManageProject && (
          <form
            className="mt-3 grid gap-2 border-t pt-3 sm:grid-cols-2"
            onSubmit={(event) => void addMilestone(event)}
          >
            <label className="sm:col-span-2">
              New milestone
              <Input
                className="mt-1"
                required
                placeholder="Milestone title"
                value={milestoneForm.title}
                onChange={(event) =>
                  setMilestoneForm({ ...milestoneForm, title: event.target.value })
                }
              />
            </label>
            <label className="sm:col-span-2">
              Description
              <Textarea
                className="mt-1"
                rows={2}
                value={milestoneForm.description}
                onChange={(event) =>
                  setMilestoneForm({ ...milestoneForm, description: event.target.value })
                }
              />
            </label>
            <label>
              Due date
              <Input
                className="mt-1"
                type="date"
                value={milestoneForm.due}
                onChange={(event) =>
                  setMilestoneForm({ ...milestoneForm, due: event.target.value })
                }
              />
            </label>
            <label>
              Status
              <select
                className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={milestoneForm.status}
                onChange={(event) => {
                  const status = MILESTONE_STATUSES.find((item) => item === event.target.value);
                  if (status) setMilestoneForm({ ...milestoneForm, status });
                }}
              >
                {MILESTONE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <Button className="sm:col-span-2" size="sm" variant="outline" type="submit">
              <Plus />
              Add milestone
            </Button>
          </form>
        )}
      </Panel>

      <Panel
        title={`Tasks (${tasks.length})`}
        action={<NewTaskButton team={team} projectId={project.id} label="Add task" />}
      >
        <div className="grid gap-2 md:grid-cols-3">
          {tasks.map((task) => (
            <div key={task.id}>
              <TaskCard t={task} team={team} onOpen={() => setOpenTaskId(task.id)} dragProps={{}} />
              <p className="mt-0.5 text-[10px] text-muted-foreground">{task.status}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Project discussion">
        {messages.map((message) => (
          <div key={message.id} className="border-b py-1.5 text-xs last:border-0">
            <b>{team.nameOf(message.author_id)}</b>{" "}
            <span className="text-muted-foreground">
              {new Date(message.created_at).toLocaleString("en-IN")}
            </span>
            <p className="whitespace-pre-wrap">{message.body}</p>
          </div>
        ))}
        <form className="mt-2 flex gap-2" onSubmit={postMessage}>
          <Input
            className="h-8"
            value={messageBody}
            onChange={(event) => setMessageBody(event.target.value)}
            placeholder="Message the project team… @Name to mention"
          />
          <Button size="sm" aria-label="Send project message">
            <Send />
          </Button>
        </form>
      </Panel>

      <TaskDrawer
        team={team}
        task={data.tasks.find((task) => task.id === openTaskId) ?? null}
        onClose={() => setOpenTaskId(null)}
      />
    </div>
  );
}

export function TeamProjectsPage() {
  const team = useTeam();
  const data = team.data;
  const clients = useDemo((state) => state.clients);
  const navigate = useNavigate({ from: "/team-projects" });
  const search = useSearch({ from: "/team-projects" });
  const projects = projectsForFilters(data?.projects ?? [], search);
  const selectedProject =
    projects.find((project) => project.id === search.project) ?? projects[0];
  const setProjectFilter = (
    field: "priority" | "startDateFrom" | "startDateTo",
    value: string,
  ) =>
    void navigate({
      to: "/team-projects",
      search: (previous) => ({ ...previous, [field]: value || undefined }),
      replace: true,
    });
  const setSelectedProject = (project: string) =>
    void navigate({
      to: "/team-projects",
      search: (previous) => ({ ...previous, project }),
      replace: true,
    });

  return (
    <TeamGate team={team} title="Team Projects">
      {data && (
        <>
          <NewHeader
            title="Team Projects"
            description="Projects with an owner, deadline, deliverables, milestones, tasks and discussion."
            actions={team.can("projects.manage") && <ProjectForm team={team} />}
          />
          {data.projects.length > 0 && (
            <div className="mb-4 grid gap-3 rounded-md border bg-card p-3 sm:grid-cols-3">
              <label className="text-xs font-medium">
                Priority
                <select
                  className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                  value={isProjectPriority(search.priority) ? search.priority : ""}
                  onChange={(event) => setProjectFilter("priority", event.target.value)}
                >
                  <option value="">All priorities</option>
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-medium">
                Start date from
                <Input
                  className="mt-1"
                  type="date"
                  value={search.startDateFrom ?? ""}
                  onChange={(event) => setProjectFilter("startDateFrom", event.target.value)}
                />
              </label>
              <label className="text-xs font-medium">
                Start date to
                <Input
                  className="mt-1"
                  type="date"
                  value={search.startDateTo ?? ""}
                  onChange={(event) => setProjectFilter("startDateTo", event.target.value)}
                />
              </label>
            </div>
          )}
          {!data.projects.length ? (
            <p className="text-sm text-muted-foreground">
              No projects you can see yet.
              {team.can("projects.manage")
                ? " Create the first one."
                : " A manager will add you to projects."}
            </p>
          ) : !projects.length ? (
            <p className="text-sm text-muted-foreground">No projects match this filter.</p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
              <div className="space-y-2">
                {projects.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => setSelectedProject(project.id)}
                    className={`w-full rounded-md border p-3 text-left text-sm ${
                      selectedProject?.id === project.id
                        ? "border-new bg-new/5"
                        : "bg-card"
                    }`}
                  >
                    <p className="font-medium">{project.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {clients.find((client) => client.id === project.client_id)?.name ??
                        "Internal"}{" "}
                      · Start {project.start_date ?? "—"} · Due {project.deadline ?? "—"}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusBadge status={project.status} />
                      <span className="text-xs text-muted-foreground">
                        {isProjectPriority(project.priority) ? project.priority : "Medium"}
                      </span>
                      <span className="text-xs">
                        {projectProgress(data.tasks, project.id)}%
                      </span>
                    </div>
                  </button>
                ))}
              </div>
              {selectedProject && (
                <Panel title={selectedProject.name} description={selectedProject.description}>
                  <ProjectDetail team={team} project={selectedProject} />
                </Panel>
              )}
            </div>
          )}
        </>
      )}
    </TeamGate>
  );
}
