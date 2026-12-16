import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Panel } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import {
  canReviewLeave,
  isOnLeaveOn,
  leaveClient,
  leaveDateRangeIsValid,
  myLeaveRequests,
  normalizeLeaveStatus,
  pendingLeaveRequestsForManager,
  uniqueMembersOnLeave,
  type LeaveStatus,
  type ReviewDecision,
  type TLeaveWorkflow,
} from "@/lib/team/leave";
import { today, useTeam } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";

const STATUS_TONE: Record<LeaveStatus, string> = {
  Pending: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Approved: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Rejected: "border-destructive/40 bg-destructive/10 text-destructive",
};

const LEAVE_KINDS = ["Leave", "Vacation", "Personal", "Sick"] as const;

function StatusBadge({ status }: { status: LeaveStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
        STATUS_TONE[status],
      )}
    >
      {status}
    </span>
  );
}

function formatDate(value: string): string {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function formatTimestamp(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

function LeaveForm({
  agencyId,
  userId,
  onSubmitted,
  onClose,
}: {
  agencyId: string;
  userId: string;
  onSubmitted: () => Promise<void>;
  onClose: () => void;
}) {
  const [startDate, setStartDate] = useState(today());
  const [endDate, setEndDate] = useState(today());
  const [kind, setKind] = useState<string>("Leave");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;

    if (!startDate || !endDate) {
      setError("Start and end dates are required.");
      return;
    }
    if (!leaveDateRangeIsValid(startDate, endDate)) {
      setError("End date must be on or after the start date.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      // Status is intentionally omitted: the database defaults it to Pending and
      // the insert policy rejects anything other than the authenticated user's own pending row.
      const { error: insertError } = await leaveClient.from("team_leave").insert({
        agency_id: agencyId,
        user_id: userId,
        start_date: startDate,
        end_date: endDate,
        kind,
        note: note.trim(),
      });

      if (insertError) {
        setError(insertError.message);
        toast.error(insertError.message);
        return;
      }

      toast.success("Leave request submitted. It is pending manager approval.");
      await onSubmitted();
      onClose();
    } catch (submitError) {
      const message =
        submitError instanceof Error ? submitError.message : "Could not submit the leave request.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-medium">
          Start date
          <Input
            type="date"
            required
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
        </label>
        <label className="space-y-1 text-sm font-medium">
          End date
          <Input
            type="date"
            required
            value={endDate}
            min={startDate || undefined}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </label>
      </div>

      <div className="space-y-1 text-sm font-medium">
        <p>Leave type</p>
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger aria-label="Leave type">
            <SelectValue placeholder="Leave type" />
          </SelectTrigger>
          <SelectContent>
            {LEAVE_KINDS.map((leaveKind) => (
              <SelectItem key={leaveKind} value={leaveKind}>
                {leaveKind}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <label className="block space-y-1 text-sm font-medium">
        Reason/note (optional)
        <Textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          placeholder="Anything your manager should know?"
        />
      </label>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" />}
          {saving ? "Submitting…" : "Submit request"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TeamLeavePage() {
  const team = useTeam();
  const agencyId = team.data?.agency.id;
  const myId = team.user?.id;
  const manage = team.can("team.manage");

  const [leaves, setLeaves] = useState<TLeaveWorkflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const loadLeaves = useCallback(async () => {
    if (!agencyId) {
      setLeaves([]);
      setLoading(false);
      return;
    }

    setError(null);
    const { data, error: loadError } = await leaveClient
      .from("team_leave")
      .select("*")
      .eq("agency_id", agencyId)
      .order("start_date", { ascending: false });

    if (loadError) {
      setError(loadError.message);
      setLeaves([]);
    } else {
      setLeaves((data ?? []) as TLeaveWorkflow[]);
    }
    setLoading(false);
  }, [agencyId]);

  useEffect(() => {
    setLoading(true);
    void loadLeaves();
  }, [loadLeaves]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadLeaves(), team.reload()]);
    } finally {
      setRefreshing(false);
    }
  };

  const myLeaves = useMemo(() => myLeaveRequests(leaves, myId), [leaves, myId]);
  const pendingLeaves = useMemo(
    () => pendingLeaveRequestsForManager(leaves, myId, manage),
    [leaves, myId, manage],
  );
  const reviewedLeaves = useMemo(
    () =>
      leaves
        .filter((leave) => normalizeLeaveStatus(leave) !== "Pending")
        .slice()
        .sort((a, b) => (b.reviewed_at ?? "").localeCompare(a.reviewed_at ?? "")),
    [leaves],
  );

  const availability = useMemo(
    () => team.data?.leaveAvailability ?? [],
    [team.data?.leaveAvailability],
  );
  const todayDate = today();
  const awayToday = useMemo(
    () => uniqueMembersOnLeave(availability, todayDate),
    [availability, todayDate],
  );

  const nameFor = (userId: string) =>
    team.data?.members.find((member) => member.user_id === userId)?.display_name ?? "Former member";

  const reviewLeave = async (leave: TLeaveWorkflow, decision: ReviewDecision) => {
    if (!canReviewLeave(leave, myId, manage)) {
      toast.error("You cannot review this request.");
      return;
    }

    setReviewingId(leave.id);
    setDecisionError(null);
    try {
      const reviewNote = (reviewNotes[leave.id] ?? "").trim();
      const { error: reviewError } = await leaveClient.rpc("review_team_leave_request", {
        _leave_id: leave.id,
        _status: decision,
        _review_note: reviewNote,
      });

      if (reviewError) {
        setDecisionError(reviewError.message);
        toast.error(reviewError.message);
        return;
      }

      toast.success(`Leave request ${decision.toLowerCase()}.`);
      setReviewNotes((current) => {
        const next = { ...current };
        delete next[leave.id];
        return next;
      });
      await Promise.all([loadLeaves(), team.reload()]);
    } catch (reviewFailure) {
      const message =
        reviewFailure instanceof Error
          ? reviewFailure.message
          : "Could not review the leave request.";
      setDecisionError(message);
      toast.error(message);
    } finally {
      setReviewingId(null);
    }
  };

  if (!team.data) {
    return (
      <TeamGate team={team} title="Leave & Availability">
        {null}
      </TeamGate>
    );
  }

  return (
    <TeamGate team={team} title="Leave & Availability">
      <NewHeader
        title="Leave & Availability"
        description="Request time off, track approvals and see who is away today. Managers review pending requests for the agency."
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
              disabled={loading || refreshing}
            >
              {refreshing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              Refresh
            </Button>
            <Button size="sm" onClick={() => setCreating(true)} disabled={!agencyId || !myId}>
              <CalendarDays className="size-4" />
              New leave request
            </Button>
          </>
        }
      />

      {(!agencyId || !myId) && (
        <Panel title="Account unavailable">
          <p className="text-sm text-muted-foreground">
            Your agency or signed-in user could not be verified. Reload the page or sign in again.
          </p>
        </Panel>
      )}

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          <Panel
            title="My Leave Requests"
            description="Only your own requests appear in this list."
            bodyClass="p-0"
          >
            {loading ? (
              <p
                className="flex items-center gap-2 p-5 text-sm text-muted-foreground"
                role="status"
              >
                <Loader2 className="size-4 animate-spin" />
                Loading your leave requests…
              </p>
            ) : error ? (
              <div className="space-y-3 p-5">
                <p className="text-sm text-destructive" role="alert">
                  {error}
                </p>
                <Button size="sm" variant="outline" onClick={() => void refresh()}>
                  Try again
                </Button>
              </div>
            ) : myLeaves.length === 0 ? (
              <div className="space-y-3 p-5">
                <p className="text-sm text-muted-foreground">You have no leave requests yet.</p>
                <Button size="sm" onClick={() => setCreating(true)} disabled={!agencyId || !myId}>
                  Submit your first request
                </Button>
              </div>
            ) : (
              <ul className="divide-y">
                {myLeaves.map((leave) => {
                  const status = normalizeLeaveStatus(leave);
                  const reviewedAt = formatTimestamp(leave.reviewed_at);
                  return (
                    <li key={leave.id} className="space-y-2 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium">
                            {formatDate(leave.start_date)} — {formatDate(leave.end_date)}
                          </p>
                          <p className="text-sm text-muted-foreground">{leave.kind}</p>
                        </div>
                        <StatusBadge status={status} />
                      </div>
                      {leave.note && (
                        <p className="text-sm text-muted-foreground">Your note: {leave.note}</p>
                      )}
                      {status === "Pending" ? (
                        <p className="text-xs text-muted-foreground">Awaiting manager review.</p>
                      ) : (
                        <div className="text-xs text-muted-foreground">
                          {reviewedAt && <p>Reviewed {reviewedAt}</p>}
                          {leave.review_note && <p>Review note: {leave.review_note}</p>}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          {manage && (
            <Panel
              title={`Manager review (${pendingLeaves.length})`}
              description="Only pending requests from other team members can be reviewed. You cannot approve your own leave."
              bodyClass="p-0"
            >
              {decisionError && (
                <p
                  className="m-4 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
                  role="alert"
                >
                  {decisionError}
                </p>
              )}
              {pendingLeaves.length === 0 ? (
                <p className="p-5 text-sm text-muted-foreground">No pending requests to review.</p>
              ) : (
                <ul className="divide-y">
                  {pendingLeaves.map((leave) => {
                    const name = nameFor(leave.user_id);
                    const busy = reviewingId !== null;
                    return (
                      <li key={leave.id} className="space-y-3 p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-medium">{name}</p>
                            <p className="text-sm">
                              {formatDate(leave.start_date)} — {formatDate(leave.end_date)} ·{" "}
                              {leave.kind}
                            </p>
                          </div>
                          <StatusBadge status="Pending" />
                        </div>
                        {leave.note && (
                          <p className="text-sm text-muted-foreground">
                            Employee note: {leave.note}
                          </p>
                        )}
                        <Input
                          aria-label={`Review note for ${name}`}
                          placeholder="Review note (optional)"
                          value={reviewNotes[leave.id] ?? ""}
                          onChange={(event) =>
                            setReviewNotes((current) => ({
                              ...current,
                              [leave.id]: event.target.value,
                            }))
                          }
                          disabled={busy}
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            onClick={() => void reviewLeave(leave, "Approved")}
                            disabled={busy}
                            aria-label={`Approve leave for ${name}`}
                          >
                            {reviewingId === leave.id && (
                              <Loader2 className="size-4 animate-spin" />
                            )}
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => void reviewLeave(leave, "Rejected")}
                            disabled={busy}
                            aria-label={`Reject leave for ${name}`}
                          >
                            Reject
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          )}

          {manage && reviewedLeaves.length > 0 && (
            <Panel
              title="Agency review history"
              description="Decisions across the agency. Private employee notes stay in the request record."
              bodyClass="p-0"
            >
              <ul className="divide-y">
                {reviewedLeaves.slice(0, 20).map((leave) => {
                  const status = normalizeLeaveStatus(leave);
                  const reviewedAt = formatTimestamp(leave.reviewed_at);
                  return (
                    <li
                      key={leave.id}
                      className="flex flex-wrap items-start justify-between gap-2 p-4 text-sm sm:p-5"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">{nameFor(leave.user_id)}</p>
                        <p className="text-muted-foreground">
                          {formatDate(leave.start_date)} — {formatDate(leave.end_date)} ·{" "}
                          {leave.kind}
                        </p>
                        {reviewedAt && (
                          <p className="text-xs text-muted-foreground">Reviewed {reviewedAt}</p>
                        )}
                        {leave.review_note && (
                          <p className="text-xs text-muted-foreground">
                            Review note: {leave.review_note}
                          </p>
                        )}
                      </div>
                      <StatusBadge status={status} />
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <Panel title="Team availability today" bodyClass="p-4 sm:p-5">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" />
              {formatDate(todayDate)}
            </p>
            {team.data.leaveAvailabilityError ? (
              <p className="mt-3 text-sm text-muted-foreground" role="status">
                {team.data.leaveAvailabilityError}
              </p>
            ) : awayToday.length === 0 ? (
              <p className="mt-3 text-sm">Everyone is available today.</p>
            ) : (
              <div className="mt-3 space-y-2">
                <p className="text-sm font-medium">
                  {awayToday.length} team member{awayToday.length === 1 ? "" : "s"} on approved
                  leave
                </p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {awayToday.map((userId) => {
                    const record = availability.find(
                      (leave) => leave.user_id === userId && isOnLeaveOn(leave, todayDate),
                    );
                    return (
                      <li key={userId}>
                        {nameFor(userId)}
                        {record ? ` · until ${formatDate(record.end_date)}` : ""}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <p className="mt-4 text-xs text-muted-foreground">
              Only approved leave is shown here. Pending or rejected requests and private notes are
              never exposed in team availability.
            </p>
          </Panel>

          <Panel title="How approvals work">
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Requests are created as Pending for the signed-in employee only.</li>
              <li>Managers with team.manage permission review requests through a secure RPC.</li>
              <li>You can never approve or reject your own request.</li>
              <li>The employee is notified when a decision is recorded.</li>
            </ul>
          </Panel>
        </div>
      </div>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request leave</DialogTitle>
            <DialogDescription>
              Submit a request for yourself. It stays Pending until an authorised manager reviews
              it.
            </DialogDescription>
          </DialogHeader>
          {agencyId && myId ? (
            <LeaveForm
              agencyId={agencyId}
              userId={myId}
              onSubmitted={async () => {
                await Promise.all([loadLeaves(), team.reload()]);
              }}
              onClose={() => setCreating(false)}
            />
          ) : (
            <p className="text-sm text-destructive">
              Your agency membership or signed-in user could not be verified.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </TeamGate>
  );
}
