import { useState } from "react";
import { useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import { Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app/ui-bits";
import { supabase } from "@/integrations/supabase/client";
import { useDemo } from "@/lib/demo/store";
import { PERMISSIONS } from "@/lib/team/model";
import { useTeam, type TRole } from "./useTeam";
import { buildInvitationLink, generateInvitationToken, hashInvitationToken } from "@/lib/team/invitations";
import { NewHeader, TeamGate } from "./TeamGate";

function RoleEditor({ team, role, onDone }: { team: ReturnType<typeof useTeam>; role?: TRole; onDone: () => void }) {
  const [name, setName] = useState(role?.name ?? ""), [perms, setPerms] = useState<string[]>(role?.permissions ?? []);
  return (
    <form className="space-y-2 rounded-md border border-new/40 p-3" onSubmit={async (e) => { e.preventDefault(); const q = role ? supabase.from("agency_roles").update({ name, permissions: perms }).eq("id", role.id) : supabase.from("agency_roles").insert({ agency_id: team.data!.agency.id, name, permissions: perms }); const { error } = await q; if (error) toast.error(error.message); else { toast.success("Role saved"); onDone(); void team.reload(); } }}>
      <Input className="h-8" required placeholder="Custom role name, e.g. Social Media Lead" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="grid gap-1 sm:grid-cols-2">{PERMISSIONS.map((p) => <label key={p.key} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={perms.includes(p.key)} onChange={(e) => setPerms(e.target.checked ? [...perms, p.key] : perms.filter((x) => x !== p.key))} />{p.label}</label>)}</div>
      <p className="text-[11px] text-muted-foreground">Everyone can always work on tasks assigned to them, comment, and add their own leave.</p>
      <div className="flex gap-2"><Button size="sm">Save role</Button><Button size="sm" type="button" variant="ghost" onClick={onDone}>Cancel</Button></div>
    </form>
  );
}

export function TeamMembersPage() {
  const team = useTeam(); const d = team.data; const clients = useDemo((s) => s.clients); const search = useSearch({ from: "/team-members" });
  const [inv, setInv] = useState({ email: "", role_id: "", department: "General" }), [editing, setEditing] = useState<string | null>(null);
  if (!d) return <TeamGate team={team} title="Members & Roles">{null}</TeamGate>;
  const members = d.members.filter((m) => (!search.department || m.department === search.department) && (!search.member || m.user_id === search.member));
  const manage = team.can("team.manage");
  const upd = async (id: string, p: { role_id?: string; department?: string; capacity_hours?: number; client_ids?: string[] }) => { const { error } = await supabase.from("agency_members").update(p).eq("id", id); if (error) toast.error(error.message); else void team.reload(); };
  const sel = "h-8 rounded-md border bg-background px-2 text-xs";
  return (
    <TeamGate team={team} title="Members & Roles">
      <NewHeader title="Members & Roles" description="Invite teammates, set roles, departments, weekly capacity and client access. Custom roles have granular permissions." />
      <Panel title={`Team (${members.length})`} bodyClass="p-0">
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="p-3">Name</th><th>Role</th><th>Department</th><th>Capacity (h/wk)</th><th>Clients</th><th /></tr></thead><tbody>
          {members.map((m) => <tr key={m.id} className="border-b last:border-0"><td className="p-3"><p className="font-medium">{m.display_name}{m.user_id === d.me.user_id && " (you)"}</p><p className="text-xs text-muted-foreground">{m.email}</p></td>
            <td><select aria-label={`Role for ${m.display_name}`} disabled={!manage || m.user_id === d.me.user_id} className={sel} value={m.role_id} onChange={(e) => void upd(m.id, { role_id: e.target.value })}>{d.roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></td>
            <td><input disabled={!manage} className={`${sel} w-28`} defaultValue={m.department} onBlur={(e) => e.target.value !== m.department && void upd(m.id, { department: e.target.value })} /></td>
            <td><input type="number" min={0} max={80} disabled={!manage} className={`${sel} w-20`} defaultValue={m.capacity_hours} onBlur={(e) => Number(e.target.value) !== m.capacity_hours && void upd(m.id, { capacity_hours: Number(e.target.value) })} /></td>
            <td className="max-w-56 text-xs">{manage ? <select multiple aria-label={`Clients for ${m.display_name}`} className="h-16 w-48 rounded border bg-background text-xs" value={m.client_ids} onChange={(e) => void upd(m.id, { client_ids: Array.from(e.target.selectedOptions).map((o) => o.value) })}>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select> : m.client_ids.map((id) => clients.find((c) => c.id === id)?.name).join(", ") || "—"}</td>
            <td>{manage && m.user_id !== d.me.user_id && <Button size="icon" variant="ghost" aria-label={`Remove ${m.display_name}`} onClick={async () => { if (!confirm(`Remove ${m.display_name} from the agency?`)) return; const { error } = await supabase.from("agency_members").delete().eq("id", m.id); if (error) toast.error(error.message); else void team.reload(); }}><Trash2 /></Button>}</td></tr>)}
        </tbody></table></div>
      </Panel>
      {manage && <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Invite a teammate" description="They join automatically when they sign in with this email.">
          <form className="flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); const token = generateInvitationToken(); const tokenHash = await hashInvitationToken(token); const { error } = await supabase.from("agency_invites").insert({ agency_id: d.agency.id, email: inv.email.trim().toLowerCase(), role_id: inv.role_id || d.roles.find((r) => r.name === "Designer")!.id, department: inv.department, token_hash: tokenHash, expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() }); if (error) toast.error(error.message.includes("duplicate") ? "Already invited" : error.message); else { try { await navigator.clipboard.writeText(buildInvitationLink(window.location.origin, token)); toast.success("Invite saved — they'll join on sign-in"); } catch { toast.error("Invite saved, but the invitation link could not be copied. Cancel and invite again."); } setInv({ ...inv, email: "" }); void team.reload(); } }}>
            <Input className="h-8 w-56" type="email" required placeholder="name@agency.com" value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value })} />
            <select aria-label="Invite role" className={sel} value={inv.role_id} onChange={(e) => setInv({ ...inv, role_id: e.target.value })}><option value="">Designer</option>{d.roles.filter((r) => r.name !== "Agency Owner").map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
            <Input className="h-8 w-32" placeholder="Department" value={inv.department} onChange={(e) => setInv({ ...inv, department: e.target.value })} />
            <Button size="sm"><UserPlus />Invite</Button>
          </form>
          {d.invites.map((i) => <p key={i.id} className="mt-2 flex items-center justify-between text-xs">{i.email} · {d.roles.find((r) => r.id === i.role_id)?.name}<button className="text-destructive" onClick={async () => { await supabase.from("agency_invites").delete().eq("id", i.id); void team.reload(); }}>Cancel</button></p>)}
          <p className="mt-2 text-[11px] text-muted-foreground">No invite email is sent yet — share the app link with them.</p>
        </Panel>
        <Panel title="Roles & permissions" action={editing !== "new" && <Button size="sm" variant="outline" onClick={() => setEditing("new")}>New custom role</Button>}>
          {editing === "new" && <RoleEditor team={team} onDone={() => setEditing(null)} />}
          {d.roles.map((r) => editing === r.id ? <RoleEditor key={r.id} team={team} role={r} onDone={() => setEditing(null)} /> : (
            <div key={r.id} className="border-b py-1.5 text-xs last:border-0"><p className="flex items-center justify-between"><b>{r.name}</b>{r.is_system ? <span className="text-muted-foreground">built-in</span> : <span className="flex gap-2"><button className="text-primary" onClick={() => setEditing(r.id)}>Edit</button><button className="text-destructive" onClick={async () => { const { error } = await supabase.from("agency_roles").delete().eq("id", r.id); if (error) toast.error("Can't delete a role that's still assigned"); else void team.reload(); }}>Delete</button></span>}</p>
              <p className="text-muted-foreground">{r.permissions.length ? r.permissions.map((p) => PERMISSIONS.find((x) => x.key === p)?.label ?? p).join(" · ") : "Own assigned work only"}</p></div>))}
        </Panel>
      </div>}
    </TeamGate>
  );
}
