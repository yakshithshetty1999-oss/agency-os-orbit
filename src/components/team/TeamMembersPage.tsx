import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app/ui-bits";
import { supabase } from "@/integrations/supabase/client";
import { useDemo } from "@/lib/demo/store";
import { filterTeamMembers } from "@/lib/team/model";
import { useTeam } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";
import { TeamRolesPanel } from "./TeamRolesPanel";
import { TeamInvitationsPanel } from "./TeamInvitationsPanel";

interface TeamMembersPageProps {
  search: { department?: string; member?: string; invite?: string };
  showManagementPanels?: boolean;
}

export function TeamMembersPage({
  search,
  showManagementPanels = true,
}: TeamMembersPageProps) {
  const team = useTeam();
  const d = team.data;
  const clients = useDemo((s) => s.clients);
  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState(search.department ?? "");
  const [roleFilter, setRoleFilter] = useState("");

  if (!d) return <TeamGate team={team} title="Members & Roles">{null}</TeamGate>;

  const filtered = filterTeamMembers(d.members, {
    ...(query && { query }),
    ...(deptFilter && { department: deptFilter }),
    ...(roleFilter && { role_id: roleFilter }),
  });
  const members = search.member
    ? filtered.filter((m) => m.user_id === search.member)
    : filtered;
  const manage = team.can("team.manage");
  const upd = async (id: string, p: { role_id?: string; department?: string; capacity_hours?: number; client_ids?: string[] }) => {
    if (!manage) return;
    const { data: updated, error } = await supabase
      .from("agency_members")
      .update(p)
      .eq("id", id)
      .eq("agency_id", d.agency.id)
      .select("id");
    if (error) {
      toast.error(error.message);
    } else if (!updated?.length) {
      toast.error("Member could not be updated. Refresh and try again.");
    } else {
      toast.success("Member updated.");
      await team.reload();
    }
  };
  const sel = "h-8 rounded-md border bg-background px-2 text-xs";

  return (
    <TeamGate team={team} title="Members & Roles">
      <NewHeader
        title="Members & Roles"
        description="Invite teammates, set roles, departments, weekly capacity and client access. Custom roles have granular permissions."
      />
      {/* Filter bar */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input
          className="h-8 w-56"
          placeholder="Search by name or email"
          aria-label="Search members"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Filter by department"
          className="h-8 rounded-md border bg-background px-2 text-xs"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
        >
          <option value="">All departments</option>
          {Array.from(new Set(d.members.map((m) => m.department ?? "").filter(Boolean))).sort().map((dept) => (
            <option key={dept} value={dept}>{dept}</option>
          ))}
        </select>
        <select
          aria-label="Filter by role"
          className="h-8 rounded-md border bg-background px-2 text-xs"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="">All roles</option>
          {d.roles.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
      </div>
      {(query || deptFilter || roleFilter) && (
        <div className="mb-2 flex flex-wrap items-center gap-1">
          {query && (
            <span className="rounded border px-2 py-0.5 text-xs text-muted-foreground">
              Search: {query}
            </span>
          )}
          {deptFilter && (
            <span className="rounded border px-2 py-0.5 text-xs text-muted-foreground">
              Dept: {deptFilter}
            </span>
          )}
          {roleFilter && (
            <span className="rounded border px-2 py-0.5 text-xs text-muted-foreground">
              Role: {d.roles.find((r) => r.id === roleFilter)?.name ?? roleFilter}
            </span>
          )}
          <button
            type="button"
            aria-label="Clear member filters"
            className="rounded border px-2 py-0.5 text-xs text-destructive"
            onClick={() => { setQuery(""); setDeptFilter(""); setRoleFilter(""); }}
          >
            Clear filters
          </button>
        </div>
      )}
      <Panel title={`Team (${members.length})`} bodyClass="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs text-muted-foreground">
              <tr>
                <th className="p-3">Name</th>
                <th>Role</th>
                <th>Department</th>
                <th>Capacity (h/wk)</th>
                <th>Clients</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (

                <tr key={m.id} className="border-b last:border-0">
                  <td className="p-3">
                    <p className="font-medium">
                      {m.display_name}{m.user_id === d.me.user_id && " (you)"}
                    </p>
                    <p className="text-xs text-muted-foreground">{m.email}</p>
                  </td>
                  <td>
                    <select
                      aria-label={`Role for ${m.display_name}`}
                      disabled={!manage || m.user_id === d.me.user_id}
                      className={sel}
                      value={m.role_id}
                      onChange={(e) => void upd(m.id, { role_id: e.target.value })}
                    >
                      {d.roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      aria-label={`Department for ${m.display_name}`}
                      disabled={!manage}
                      className={`${sel} w-28`}
                      defaultValue={m.department}
                      onBlur={(e) => e.target.value !== m.department && void upd(m.id, { department: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      aria-label={`Weekly capacity for ${m.display_name}`}
                      min={0}
                      max={80}
                      disabled={!manage}
                      className={`${sel} w-20`}
                      defaultValue={m.capacity_hours}
                      onBlur={(e) => {
                        const value = Number(e.target.value);
                        if (!Number.isFinite(value) || value < 0 || value > 80) {
                          e.target.value = String(m.capacity_hours);
                          toast.error("Weekly capacity must be between 0 and 80 hours.");
                          return;
                        }
                        if (value !== m.capacity_hours) void upd(m.id, { capacity_hours: value });
                      }}
                    />
                  </td>
                  <td className="max-w-56 text-xs">
                    {manage ? (
                      <select
                        multiple
                        aria-label={`Clients for ${m.display_name}`}
                        className="h-16 w-48 rounded border bg-background text-xs"
                        value={m.client_ids}
                        onChange={(e) =>
                          void upd(m.id, {
                            client_ids: Array.from(e.target.selectedOptions).map((o) => o.value),
                          })
                        }
                      >
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      m.client_ids.map((id) => clients.find((c) => c.id === id)?.name).join(", ") || "—"
                    )}
                  </td>
                  <td>
                    {manage && m.user_id !== d.me.user_id && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove ${m.display_name}`}
                        onClick={async () => {
                          if (!confirm(`Remove ${m.display_name} from the agency?`)) return;
                          const { data: removed, error } = await supabase
                            .from("agency_members")
                            .delete()
                            .eq("id", m.id)
                            .eq("agency_id", d.agency.id)
                            .select("id");
                          if (error) toast.error(error.message);
                          else if (!removed?.length) toast.error("Member could not be removed.");
                          else {
                            toast.success(`${m.display_name} removed from the agency.`);
                            await team.reload();
                          }
                        }}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-sm text-muted-foreground">
                    No members match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
      {manage && showManagementPanels && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <TeamInvitationsPanel team={team} />
          <TeamRolesPanel team={team} />
        </div>
      )}
    </TeamGate>
  );
}
