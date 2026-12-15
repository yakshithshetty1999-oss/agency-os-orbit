import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Copy, Loader2, RotateCw, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app/ui-bits";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  buildInvitationLink,
  generateInvitationToken,
  hashInvitationToken,
  invitationStatus,
} from "@/lib/team/invitations";
import type { Team } from "./useTeam";

type DatabaseWithInvitationReissue = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Functions"> & {
    Functions: Database["public"]["Functions"] & {
      reinvite_team_member: {
        Args: {
          _invite_id: string;
          _new_token: string;
          _new_expires_at: string;
        };
        Returns: string;
      };
    };
  };
};

const invitationClient =
  supabase as unknown as SupabaseClient<DatabaseWithInvitationReissue>;

const STATUS_TONE = {
  Pending: "text-emerald-700 dark:text-emerald-300",
  Accepted: "text-muted-foreground",
  Expired: "text-amber-700 dark:text-amber-300",
  Revoked: "text-destructive",
} as const;

function formatExpiry(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Expiry unavailable"
    : `Expires ${date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}`;
}

export function TeamInvitationsPanel({ team }: { team: Team }) {
  const data = team.data;
  const [invite, setInvite] = useState({ email: "", role_id: "", department: "General" });
  const [busy, setBusy] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!data) return null;

  const canManage = team.can("team.manage");
  const defaultRole = data.roles.find((role) => role.name !== "Agency Owner");
  const setShareLink = async (token: string) => {
    const link = buildInvitationLink(window.location.origin, token);
    setCreatedLink(link);
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Invitation link copied.");
    } catch {
      toast.error("The invitation is saved. Copy the link shown below to share it.");
    }
  };
  const refreshTeam = async (afterSave: string) => {
    try {
      await team.reload();
    } catch {
      toast.error(`${afterSave}, but the team could not be refreshed.`);
    }
  };

  const createInvitation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManage || busy) return;

    const email = invite.email.trim().toLowerCase();
    const roleId = invite.role_id || defaultRole?.id;
    const role = data.roles.find((item) => item.id === roleId && item.name !== "Agency Owner");
    if (!role) {
      const message = "Select a valid non-owner role for this invitation.";
      setError(message);
      toast.error(message);
      return;
    }

    setBusy("create");
    setError(null);
    try {
      const token = generateInvitationToken();
      const tokenHash = await hashInvitationToken(token);
      const { error: insertError } = await supabase.from("agency_invites").insert({
        agency_id: data.agency.id,
        email,
        role_id: role.id,
        department: invite.department.trim() || "General",
        token_hash: tokenHash,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      });

      if (insertError) throw insertError;
      setInvite((current) => ({ ...current, email: "" }));
      await refreshTeam("Invitation created");
      await setShareLink(token);
    } catch (createError) {
      const message =
        createError instanceof Error ? createError.message : "Could not create the invitation.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(null);
    }
  };

  const reissueInvitation = async (inviteId: string) => {
    if (!canManage || busy) return;

    setBusy(inviteId);
    setError(null);
    try {
      const token = generateInvitationToken();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { error: reissueError } = await invitationClient.rpc("reinvite_team_member", {
        _invite_id: inviteId,
        _new_token: token,
        _new_expires_at: expiresAt,
      });
      if (reissueError) throw reissueError;
      await refreshTeam("Invitation reissued");
      await setShareLink(token);
    } catch (reissueError) {
      const message =
        reissueError instanceof Error ? reissueError.message : "Could not reissue the invitation.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(null);
    }
  };

  const revokeInvitation = async (inviteId: string) => {
    if (!canManage || busy) return;
    if (!confirm("Revoke this invitation? This preserves history but prevents acceptance.")) return;

    setBusy(inviteId);
    setError(null);
    try {
      const { data: updated, error: revokeError } = await supabase
        .from("agency_invites")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", inviteId)
        .eq("agency_id", data.agency.id)
        .select("id");
      if (revokeError) throw revokeError;
      if (!updated?.length) throw new Error("Invitation could not be revoked.");
      toast.success("Invitation revoked.");
      await refreshTeam("Invitation revoked");
    } catch (revokeError) {
      const message =
        revokeError instanceof Error ? revokeError.message : "Could not revoke the invitation.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Panel
      title="Invitations"
      description="Invitations expire after seven days. No email is sent; share the generated link with the invitee."
    >
      {canManage && (
        <form className="flex flex-wrap items-end gap-2" onSubmit={createInvitation}>
          <label className="min-w-52 flex-1 space-y-1 text-xs font-medium">
            Invitee email
            <Input
              className="h-9"
              type="email"
              required
              placeholder="name@agency.com"
              value={invite.email}
              onChange={(event) =>
                setInvite((current) => ({ ...current, email: event.target.value }))
              }
              disabled={busy !== null}
            />
          </label>
          <label className="space-y-1 text-xs font-medium">
            Role
            <select
              aria-label="Invite role"
              className="h-9 rounded-md border bg-background px-2 text-sm"
              value={invite.role_id || defaultRole?.id || ""}
              onChange={(event) =>
                setInvite((current) => ({ ...current, role_id: event.target.value }))
              }
              disabled={busy !== null}
              required
            >
              {data.roles
                .filter((role) => role.name !== "Agency Owner")
                .map((role) => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
            </select>
          </label>
          <label className="w-36 space-y-1 text-xs font-medium">
            Department
            <Input
              className="h-9"
              value={invite.department}
              onChange={(event) =>
                setInvite((current) => ({ ...current, department: event.target.value }))
              }
              disabled={busy !== null}
            />
          </label>
          <Button type="submit" size="sm" disabled={busy !== null || !defaultRole}>
            {busy === "create" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <UserPlus className="size-4" />
            )}
            Invite
          </Button>
        </form>
      )}

      {error && <p className="mt-3 text-sm text-destructive" role="alert">{error}</p>}

      {createdLink && (
        <div className="mt-4 space-y-2 rounded-md border p-3">
          <label htmlFor="created-invitation-link" className="text-sm font-medium">
            Invitation link
          </label>
          <div className="flex min-w-0 gap-2">
            <Input id="created-invitation-link" readOnly value={createdLink} />
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Copy invitation link"
              onClick={() => void navigator.clipboard.writeText(createdLink).then(
                () => toast.success("Invitation link copied."),
                () => toast.error("Could not copy the invitation link."),
              )}
            >
              <Copy className="size-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="mt-4 space-y-2">
        <h3 className="text-sm font-medium">Invitation history ({data.invites.length})</h3>
        {data.invites.length === 0 ? (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
            No invitations found.
          </p>
        ) : (
          <ul className="divide-y">
            {data.invites.map((item) => {
              const status = invitationStatus(item);
              const isBusy = busy === item.id;
              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="break-all text-sm font-medium">{item.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {data.roles.find((role) => role.id === item.role_id)?.name ?? "Unknown role"}
                      {" · "}{item.department}
                      {" · "}{formatExpiry(item.expires_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className={`text-xs font-medium ${STATUS_TONE[status]}`} role="status">
                      {status}
                    </span>
                    {canManage && status === "Pending" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void revokeInvitation(item.id)}
                        disabled={busy !== null}
                      >
                        {isBusy ? <Loader2 className="size-4 animate-spin" /> : null}
                        Revoke
                      </Button>
                    )}
                    {canManage && status !== "Pending" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void reissueInvitation(item.id)}
                        disabled={busy !== null}
                      >
                        {isBusy ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <RotateCw className="size-4" />
                        )}
                        Reissue
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
}
