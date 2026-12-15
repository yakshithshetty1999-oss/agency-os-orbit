import { useCallback, useState } from "react";
import { Trash2, UserPlus, Edit2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app/ui-bits";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDepartments } from "./useDepartments";
import { useTeam } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";

function DepartmentForm({
  initialName,
  initialDescription,
  onSave,
  onClose,
}: {
  initialName?: string;
  initialDescription?: string | null;
  onSave: (name: string, description: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initialName ?? "");
  const [description, setDescription] = useState(initialDescription ?? "");
  const [saving, setSaving] = useState(false);
  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      if (await onSave(name.trim(), description.trim())) onClose();
    } finally {
      setSaving(false);
    }
  };
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-1">
        <label htmlFor="department-name" className="text-xs font-medium text-muted-foreground">Department name</label>
        <Input id="department-name" required placeholder="Department name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1">
        <label htmlFor="department-description" className="text-xs font-medium text-muted-foreground">Description</label>
        <Input id="department-description" placeholder="Optional description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={!name.trim() || saving}>{saving ? "Saving…" : "Save"}</Button>
        <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function ManagerSelect({
  members,
  value,
  onValueChange,
  disabled,
}: {
  members: { id: string; display_name: string }[];
  value: string | null;
  onValueChange: (value: string | null) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-muted-foreground">Department manager</label>
      <Select
        value={value ?? "__unassigned__"}
        onValueChange={(val) => onValueChange(val === "__unassigned__" ? null : val)}
        disabled={disabled}
      >
        <SelectTrigger>
          <SelectValue placeholder="Unassigned" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem key="none" value="__unassigned__">
            Unassigned
          </SelectItem>
          {members.map((m) => (
            <SelectItem key={m.id} value={m.id}>
              {m.display_name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function DepartmentsPage() {
  const team = useTeam();
  const agencyId = team.data?.agency?.id ?? "";
  const {
    departments,
    loading,
    error,
    refresh,
    createDepartment,
    editDepartment,
    deleteDepartment,
    assignManager,
    assignMemberToDepartment,
    removeMemberFromDepartment,
    getMembersByDepartment,
    departmentNames,
  } = useDepartments(agencyId);
  const [creating, setCreating] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const manage = team.can("team.manage");
  const members = team.data?.members ?? [];
  const roles = team.data?.roles ?? [];

  const department = (id: string) => departments.find((d) => d.id === id);

  const roleName = (roleId: string | undefined) => {
    if (!roleId) return "Unassigned";
    return roles.find((r) => r.id === roleId)?.name ?? "Unassigned";
  };

  const handleCreate = useCallback(
    async (name: string, description: string) => {
      return createDepartment(name, description);
    },
    [createDepartment],
  );

  const handleDelete = useCallback(async (name: string) => {
    if (!confirm(`Delete department "${name}"? This cannot be undone.`)) return;
    await deleteDepartment(name);
  }, [deleteDepartment]);

  const handleSaveEdit = useCallback(
    async (id: string, name: string, description: string) => {
      return editDepartment(id, { name, description });
    },
    [editDepartment],
  );

  const handleAssignManager = useCallback(
    async (id: string, memberId: string | null) => {
      await assignManager(id, memberId);
    },
    [assignManager],
  );

  const officialDepartments = departments.filter((d) => d.id);

  return (
    <TeamGate team={team} title="Departments & Allocation">
      <NewHeader
        title="Departments & Allocation"
        description="Manage departments and member allocation within your agency"
        actions={
          <Button size="sm" variant="outline" onClick={refresh} disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : null}
            Refresh
          </Button>
        }
      />

      {error && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2" role="alert">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={refresh}>Try again</Button>
        </div>
      )}

      <Panel
        title={
          loading
            ? "Loading Departments"
            : error
              ? "Departments unavailable"
              : `Departments (${departments.length})`
        }
        bodyClass="p-0"
      >
        {loading ? (
          <div className="p-5 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading…
          </div>
        ) : error ? (
          <p className="p-5 text-muted-foreground text-sm text-center" role="status">
            Department records could not be loaded.
          </p>
        ) : departments.length === 0 ? (
          <p className="p-5 text-muted-foreground text-[11px] text-center">
            No departments found. Create a department to get started, or assign members to departments from the Members page.
          </p>
        ) : (
          <div className="divide-y">
            {departments.map((d) => {
              const isOfficial = Boolean(d.id);
              return (
                <div key={d.id || d.name} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <strong className="truncate">{d.name}</strong>
                      {!isOfficial && (
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-tighter border border-current/30 px-1.5 rounded">
                          legacy
                        </span>
                      )}
                    </div>
                    {d.description && (
                      <p className="text-[11px] text-muted-foreground mt-0.5">{d.description}</p>
                    )}
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Manager: {d.managerName ?? "Unassigned"} · {d.memberCount} member{s(d.memberCount)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {manage && isOfficial && (
                      <>
                        <Button
                          size="icon"
                          onClick={() => setEditingId(d.id)}
                          aria-label={`Edit department ${d.name}`}
                        >
                          <Edit2 className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="destructive"
                          onClick={() => handleDelete(d.name)}
                          aria-label={`Delete department ${d.name}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      {manage && (
        <Panel title="Create New Department" bodyClass="p-0">
          {creating ? (
            <DepartmentForm
              onSave={handleCreate}
              onClose={() => setCreating(false)}
            />
          ) : (
            <Button onClick={() => setCreating(true)}>
              <UserPlus className="mr-2 size-4" /> Create Department
            </Button>
          )}
        </Panel>
      )}

      {manage && officialDepartments.length > 0 && (
        <Panel title="Assign Department Manager" bodyClass="p-0">
          <p className="text-[11px] text-muted-foreground mb-4">
            Select a member of this agency to manage a department.
          </p>
          <div className="space-y-3">
            {officialDepartments.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-background/50">
                <div>
                  <div className="font-medium">{d.name}</div>
                  <div className="text-[11px] text-muted-foreground">
                    Current: {d.managerName ?? "Unassigned"}
                  </div>
                </div>
                <ManagerSelect
                  members={members.map((m) => ({ id: m.id, display_name: m.display_name }))}
                  value={d.managerId}
                  onValueChange={(memberId) => void handleAssignManager(d.id, memberId)}
                  disabled={loading}
                />
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="Member Allocation" bodyClass="p-0">
        <div className="space-y-4">
          {departmentNames.map((deptName) => {
            const deptMembers = getMembersByDepartment(deptName);
            const official = departments.find((d) => d.name === deptName);
            return (
              <div key={deptName} className="border rounded-md p-3">
                <div className="flex items-center justify-between mb-2">
                  <strong>{deptName}</strong>
                  <span className="text-[11px] text-muted-foreground">
                    {deptMembers.length} member{s(deptMembers.length)}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="p-2 text-left text-xs text-muted-foreground">Name</th>
                        <th className="p-2 text-left text-xs text-muted-foreground">Email</th>
                        <th className="p-2 text-left text-xs text-muted-foreground">Role</th>
                        <th className="p-2 text-left text-xs text-muted-foreground">Department</th>
                        {manage && official ? <th className="p-2 text-right text-xs text-muted-foreground" /> : null}
                      </tr>
                    </thead>
                    <tbody>
                      {deptMembers.map((m) => (
                        <tr key={m.id} className="border-b last:border-0">
                          <td className="p-2">{m.display_name}</td>
                          <td className="p-2 text-xs text-muted-foreground">{m.email}</td>
                          <td className="p-2 text-xs">{roleName(m.role_id)}</td>
                          <td className="p-2 text-xs">{m.department ?? "Unassigned"}</td>
                          {manage && official ? (
                            <td className="p-2 text-right">
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => void removeMemberFromDepartment(m.id)}
                                disabled={!(m.department?.trim() || "").length}
                              >
                                Remove
                              </Button>
                            </td>
                          ) : null}
                        </tr>
                      ))}
                      {deptMembers.length === 0 && (
                        <tr>
                          <td colSpan={manage && official ? 5 : 4} className="p-2 text-center text-xs text-muted-foreground">
                            No members assigned
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {manage && official && (
                  <div className="mt-3 flex gap-2">
                    <label className="sr-only" htmlFor={`add-member-${official.id}`}>
                      Add member to {deptName}
                    </label>
                    <select
                      id={`add-member-${official.id}`}
                      aria-label={`Add member to ${deptName}`}
                      className="h-9 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm"
                      value=""
                      disabled={loading}
                      onChange={(event) => {
                        if (event.target.value) {
                          void assignMemberToDepartment(event.target.value, deptName);
                        }
                      }}
                    >
                      <option value="" disabled>Add a member…</option>
                      {members
                        .filter((member) => member.department?.trim() !== deptName)
                        .map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.display_name}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
                {!manage && (
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Ask an agency manager to assign you to a department.
                  </p>
                )}
              </div>
            );
          })}
          {departmentNames.length === 0 && (
            <p className="text-[11px] text-muted-foreground text-center p-4">
              No departments or member assignments yet.
            </p>
          )}
        </div>
      </Panel>

      {manage && (
        <Dialog open={editingId !== null} onOpenChange={(open) => setEditingId(open ? editingId : null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Department</DialogTitle>
              <DialogDescription>
                Update the department name or description. The department stays in your agency.
              </DialogDescription>
            </DialogHeader>
            {editingId && (
              <DepartmentForm
                initialName={department(editingId)?.name ?? ""}
                initialDescription={department(editingId)?.description ?? null}
                onSave={(name, description) => handleSaveEdit(editingId, name, description)}
                onClose={() => setEditingId(null)}
              />
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Cancel</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {!manage && (
        <p className="text-[11px] text-muted-foreground mt-4 text-center">
          You are viewing department data for your agency. Create, edit, delete and manager assignment require the
          <strong>team.manage</strong> permission.
        </p>
      )}
    </TeamGate>
  );
}

function s(count: number): "" | "s" {
  return count === 1 ? "" : "s";
}
