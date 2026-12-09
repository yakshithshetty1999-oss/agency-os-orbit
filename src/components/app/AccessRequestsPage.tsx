import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Clock, Eye, Inbox, ShieldCheck, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState, PageHeader, Panel } from "@/components/app/ui-bits";
import { listAccessRequests, reviewAccessRequest } from "@/lib/waitlist/functions";
import { BRAND_ROLES, countByStatus, type ApprovedProduct, type ReviewAction } from "@/lib/waitlist/model";
import { AUDIT_EVENT_LABELS } from "@/lib/waitlist/audit";
import type { AccessRequestEventRow, AccessRequestRow } from "@/lib/waitlist/types";

const when = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const statusTone: Record<string, string> = {
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  approved: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  rejected: "border-destructive/40 bg-destructive/10 text-destructive",
};

function StatusPill({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusTone[status] ?? ""}`}>
      {status === "pending" ? "Pending" : status === "approved" ? "Approved" : "Rejected"}
    </span>
  );
}

const filters = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
] as const;

/** Owner only console for the OR-E waitlist. The server functions re-check the session user and
 * the Agency Owner membership on every call, so hiding the page is never the security boundary. */
export function AccessRequestsPage() {
  const [requests, setRequests] = useState<AccessRequestRow[]>([]);
  const [events, setEvents] = useState<AccessRequestEventRow[]>([]);
  const [agencies, setAgencies] = useState<
    { id: string; name: string; roles: { id: string; name: string }[] }[]
  >([]);
  const [brandWorkspaces, setBrandWorkspaces] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]["key"]>("all");
  const [open, setOpen] = useState<AccessRequestRow | null>(null);
  const [note, setNote] = useState("");
  const [product, setProduct] = useState<ApprovedProduct>("agency");
  const [workspaceId, setWorkspaceId] = useState("");
  const [roleId, setRoleId] = useState("");
  const [brandRole, setBrandRole] = useState<(typeof BRAND_ROLES)[number]>("Brand Manager");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const result = await listAccessRequests({ data: {} });
      if (!result.ok) throw new Error(result.error);
      const payload = result.value;
      setRequests(payload.requests);
      setEvents(payload.events ?? []);
      setAgencies(payload.agencies);
      setBrandWorkspaces(payload.brandWorkspaces);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "We couldn't load the access requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = countByStatus(requests);
  const visible = filter === "all" ? requests : requests.filter((request) => request.status === filter);
  const requestEvents = events
    .filter((event) => event.request_id === open?.id)
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const selectedAgency = agencies.find((agency) => agency.id === workspaceId);

  function openRequest(request: AccessRequestRow) {
    setOpen(request);
    setNote("");
    setProduct(request.approved_product ?? "agency");
    setWorkspaceId(request.approved_workspace_id ?? agencies[0]?.id ?? "");
    setRoleId(request.approved_role_id ?? agencies[0]?.roles[0]?.id ?? "");
    setBrandRole((request.approved_brand_role as (typeof BRAND_ROLES)[number]) ?? "Brand Manager");
  }

  async function act(action: ReviewAction) {
    if (!open) return;
    setBusy(true);
    try {
      const result = await reviewAccessRequest({
        data: {
          requestId: open.id,
          action,
          adminNote: note.trim() || undefined,
          product: action === "approve" ? product : undefined,
          workspaceId: action === "approve" ? workspaceId : undefined,
          roleId: action === "approve" && product === "agency" ? roleId : undefined,
          brandRole: action === "approve" && product === "brand" ? brandRole : undefined,
        },
      });
      if (!result.ok) throw new Error(result.error);
      toast.success(
        action === "approve"
          ? "Access approved and provisioned"
          : action === "reject"
            ? "Request rejected"
            : action === "keep_pending"
              ? "Request kept pending"
              : "Note saved",
      );
      setOpen(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That action could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  if (loadError) {
    return (
      <div>
        <PageHeader title="OR-E Waitlist Request" description="Review OR-E waitlist applications." demo={false} />
        <Panel title="Not available">
          <EmptyState title="Access requests unavailable" hint={loadError} />
        </Panel>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="OR-E Waitlist Request"
        description="Review waitlist applications and grant access. Only an OR-E platform administrator can open this queue, and an account is only created after you approve it."
        demo={false}
        actions={
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Requests", value: counts.total, icon: Inbox },
          { label: "Pending", value: counts.pending, icon: Clock },
          { label: "Approved", value: counts.approved, icon: UserCheck },
          { label: "Rejected", value: counts.rejected, icon: ShieldCheck },
        ].map((card) => (
          <section key={card.label} className="rounded-lg border bg-card p-4">
            <p className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <card.icon className="size-4 text-primary" />
              {card.label}
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{card.value}</p>
          </section>
        ))}
      </div>

      <Panel
        title="Applications"
        description={loading ? "Loading…" : `${visible.length} of ${requests.length} shown`}
        action={
          <div className="flex flex-wrap gap-1">
            {filters.map((option) => (
              <Button
                key={option.key}
                size="sm"
                variant={filter === option.key ? "default" : "outline"}
                onClick={() => setFilter(option.key)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        }
        bodyClass="p-0"
      >
        {visible.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No applications"
              hint="Requests submitted through the Account Setup page appear here for review."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b text-left text-xs text-muted-foreground">
                <tr>
                  <th className="p-3">Applicant name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Company / agency</th>
                  <th className="p-3">Intended use</th>
                  <th className="p-3">Operational challenge</th>
                  <th className="p-3">Submitted</th>
                  <th className="p-3">Status</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {visible.map((request) => (
                  <tr key={request.id} className="border-b last:border-0">
                    <td className="p-3 font-medium">{request.full_name}</td>
                    <td className="p-3 text-xs text-muted-foreground">{request.email}</td>
                    <td className="p-3 text-xs text-muted-foreground">{request.company_name || "—"}</td>
                    <td className="p-3 text-xs">{request.intended_use}</td>
                    <td className="p-3 text-xs text-muted-foreground">
                      {request.operational_challenge ?? "—"}
                      {request.other_challenge ? ` · ${request.other_challenge}` : ""}
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">{when(request.submitted_at)}</td>
                    <td className="p-3">
                      <StatusPill status={request.status} />
                    </td>
                    <td className="p-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => openRequest(request)}>
                        <Eye className="size-4" />
                        Open
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Dialog open={open !== null} onOpenChange={(value) => !value && setOpen(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{open?.full_name}</DialogTitle>
            <DialogDescription>
              {open ? `${open.email} · submitted ${when(open.submitted_at)}` : ""}
            </DialogDescription>
          </DialogHeader>

          {open && (
            <div className="space-y-4">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Company / agency</dt>
                  <dd>{open.company_name || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Status</dt>
                  <dd>
                    <StatusPill status={open.status} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">How they plan to use OR-E</dt>
                  <dd>{open.intended_use}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Biggest operational challenge</dt>
                  <dd>
                    {open.operational_challenge ?? "—"}
                    {open.other_challenge ? ` · ${open.other_challenge}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Reviewed by</dt>
                  <dd className="text-xs text-muted-foreground">
                    {open.reviewed_at ? `${when(open.reviewed_at)}` : "Not reviewed yet"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Approved access</dt>
                  <dd className="text-xs text-muted-foreground">
                    {open.approved_product
                      ? `${open.approved_product === "agency" ? "Agency OS" : "Brand OS"}${
                          open.approved_brand_role ? ` · ${open.approved_brand_role}` : ""
                        }`
                      : "None yet"}
                  </dd>
                </div>
              </dl>

              <div className="rounded-md border p-3">
                <p className="mb-2 text-xs font-medium">Audit trail</p>
                {requestEvents.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No audit events recorded yet.</p>
                ) : (
                  <ol className="space-y-1.5">
                    {requestEvents.map((event) => (
                      <li key={event.id} className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {AUDIT_EVENT_LABELS[event.event_type] ?? event.event_type}
                        </span>
                        {event.new_status ? ` · ${event.new_status}` : ""}
                        {event.admin_note ? ` · ${event.admin_note}` : ""}
                        {` · ${when(event.created_at)}`}
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              {open.admin_note && (
                <div className="rounded-md border bg-accent/40 p-3 text-xs">
                  <p className="mb-1 font-medium">Internal notes</p>
                  <p className="whitespace-pre-line text-muted-foreground">{open.admin_note}</p>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium" htmlFor="adminNote">
                  Internal note
                </label>
                <Input
                  id="adminNote"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Only the Agency Owner sees this note"
                />
              </div>

              {open.status !== "approved" && (
                <div className="rounded-md border p-3">
                  <p className="mb-2 text-xs font-medium">Approval plan</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <select
                      aria-label="Product access"
                      className="h-9 w-full rounded-md border bg-background px-2 text-xs"
                      value={product}
                      onChange={(event) => {
                        setProduct(event.target.value as ApprovedProduct);
                        setWorkspaceId(product === "agency" ? agencies[0]?.id ?? "" : brandWorkspaces[0]?.id ?? "");
                        setRoleId(agencies[0]?.roles[0]?.id ?? "");
                      }}
                    >
                      <option value="agency">Agency OS</option>
                      <option value="brand">Brand OS</option>
                    </select>
                    {product === "agency" ? (
                      <>
                        <select
                          aria-label="Agency workspace"
                          className="h-9 w-full rounded-md border bg-background px-2 text-xs"
                          value={workspaceId}
                          onChange={(event) => {
                            setWorkspaceId(event.target.value);
                            setRoleId(
                              agencies.find((agency) => agency.id === event.target.value)?.roles[0]?.id ?? "",
                            );
                          }}
                        >
                          {agencies.map((agency) => (
                            <option key={agency.id} value={agency.id}>
                              {agency.name}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Agency role"
                          className="h-9 w-full rounded-md border bg-background px-2 text-xs"
                          value={roleId}
                          onChange={(event) => setRoleId(event.target.value)}
                        >
                          {(selectedAgency?.roles ?? []).map((role) => (
                            <option key={role.id} value={role.id}>
                              {role.name}
                            </option>
                          ))}
                        </select>
                      </>
                    ) : (
                      <>
                        <select
                          aria-label="Brand workspace"
                          className="h-9 w-full rounded-md border bg-background px-2 text-xs"
                          value={workspaceId}
                          onChange={(event) => setWorkspaceId(event.target.value)}
                        >
                          {brandWorkspaces.map((workspace) => (
                            <option key={workspace.id} value={workspace.id}>
                              {workspace.name}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Brand role"
                          className="h-9 w-full rounded-md border bg-background px-2 text-xs"
                          value={brandRole}
                          onChange={(event) => setBrandRole(event.target.value as (typeof BRAND_ROLES)[number])}
                        >
                          {BRAND_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                      </>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <Button variant="outline" size="sm" disabled={busy} onClick={() => void act("note")}>
                  Add internal note
                </Button>
                <Button variant="outline" size="sm" disabled={busy} onClick={() => void act("keep_pending")}>
                  Keep pending
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy || open.status === "approved"}
                  onClick={() => void act("reject")}
                >
                  Reject
                </Button>
                <Button
                  size="sm"
                  disabled={busy || open.status === "approved"}
                  onClick={() => void act("approve")}
                >
                  Approve
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
