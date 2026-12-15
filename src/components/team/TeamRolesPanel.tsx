import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app/ui-bits";
import { supabase } from "@/integrations/supabase/client";
import { PERMISSIONS } from "@/lib/team/model";
import type { Team, TRole } from "./useTeam";

export type TeamRoleContext = Pick<Team, "can" | "reload"> & {
  data: { agency: { id: string }; roles: TRole[] } | null;
};

function RoleEditor({
  team,
  role,
  onDone,
}: {
  team: TeamRoleContext;
  role?: TRole;
  onDone: () => void;
}) {
  const [name, setName] = useState(role?.name ?? "");
  const [perms, setPerms] = useState<string[]>(role?.permissions ?? []);
  const [saving, setSaving] = useState(false);
  return (
    <form
      className="space-y-2 rounded-md border border-new/40 p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const normalizedName = name.trim();
        if (saving) return;
        if (!team.can("team.manage") || !team.data) {
          toast.error("You do not have permission to manage roles.");
          return;
        }
        if (!normalizedName) {
          toast.error("Role name is required.");
          return;
        }
        if (
          team.data.roles.some(
            (item) =>
              item.id !== role?.id &&
              item.name.trim().toLowerCase() === normalizedName.toLowerCase(),
          )
        ) {
          toast.error("A role with that name already exists.");
          return;
        }

        setSaving(true);
        try {
          const result = role
            ? await supabase
                .from("agency_roles")
                .update({ name: normalizedName, permissions: perms })
                .eq("id", role.id)
                .eq("agency_id", team.data.agency.id)
                .select("id")
            : await supabase
                .from("agency_roles")
                .insert({
                  agency_id: team.data.agency.id,
                  name: normalizedName,
                  permissions: perms,
                })
                .select("id");
          if (result.error) throw result.error;
          if (!result.data?.length) throw new Error("Role could not be saved.");
          toast.success("Role saved");
          onDone();
          await team.reload();
        } catch (saveError) {
          toast.error(saveError instanceof Error ? saveError.message : "Could not save the role.");
        } finally {
          setSaving(false);
        }
      }}
    >
      <label className="sr-only" htmlFor="custom-role-name">Custom role name</label>
      <Input id="custom-role-name" className="h-8" required placeholder="Custom role name, e.g. Social Media Lead" value={name} onChange={(e) => setName(e.target.value)} disabled={saving} />
      <div className="grid gap-1 sm:grid-cols-2">
        {PERMISSIONS.map((p) => (
          <label key={p.key} className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={perms.includes(p.key)}
              disabled={saving}
              onChange={(e) =>
                setPerms(e.target.checked ? [...perms, p.key] : perms.filter((x) => x !== p.key))
              }
            />
            {p.label}
          </label>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">
        Everyone can always work on tasks assigned to them, comment, and add their own leave.
      </p>
      <div className="flex gap-2">
        <Button size="sm" disabled={saving}>{saving ? "Saving…" : "Save role"}</Button>
        <Button size="sm" type="button" variant="ghost" onClick={onDone} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function TeamRolesPanel({ team }: { team: TeamRoleContext }) {
  const d = team.data;
  const [editing, setEditing] = useState<string | null>(null);

  if (!d) return null;

  const manage = team.can("team.manage");

  return (
    <Panel
      title="Roles & permissions"
      action={
        manage && editing !== "new" ? (
          <Button size="sm" variant="outline" onClick={() => setEditing("new")}>
            New custom role
          </Button>
        ) : undefined
      }
    >
      {editing === "new" && <RoleEditor team={team} onDone={() => setEditing(null)} />}
      {d.roles.map((r) =>
        editing === r.id ? (
          <RoleEditor key={r.id} team={team} role={r} onDone={() => setEditing(null)} />
        ) : (
          <div key={r.id} className="border-b py-1.5 text-xs last:border-0">
            <p className="flex items-center justify-between">
              <b>{r.name}</b>
              {r.is_system ? (
                <span className="text-muted-foreground">built-in</span>
              ) : manage ? (
                <span className="flex gap-2">
                  <button type="button" aria-label={`Edit role ${r.name}`} className="text-primary" onClick={() => setEditing(r.id)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete role ${r.name}`}
                    className="text-destructive"
                    onClick={async () => {
                      const agencyId = d.agency.id;
                      if (!team.can("team.manage")) {
                        toast.error("You do not have permission to manage roles.");
                        return;
                      }
                      const { data, error } = await supabase
                        .from("agency_roles")
                        .delete()
                        .eq("id", r.id)
                        .eq("agency_id", agencyId)
                        .select("id");
                      if (error) toast.error("Can't delete a role that's still assigned");
                      else if (!data?.length) toast.error("Role could not be deleted.");
                      else {
                        toast.success("Role deleted.");
                        await team.reload();
                      }
                    }}
                  >
                    Delete
                  </button>
                </span>
              ) : null}
            </p>
            <p className="text-muted-foreground">
              {r.permissions.length
                ? r.permissions.map((p: string) => PERMISSIONS.find((x) => x.key === p)?.label ?? p).join(" · ")
                : "Own assigned work only"}
            </p>
          </div>
        )
      )}
    </Panel>
  );
}
