import { approvalIsComplete, type ApprovedProduct, type BrandRole, type ReviewAction } from "./model";
import { assertPlatformAdmin } from "./authorization";
import { auditEventForAction, buildAuditEvent, type AuditEventInput } from "./audit";
import { validateApprovalPlan } from "./provisioning";
import type {
  AccessRequestAgencyOption,
  AccessRequestEventRow,
  AccessRequestRow,
  AccessRequestWorkspace,
} from "./types";

/** The waitlist workflow, expressed against injected storage so every rule can be
 * unit tested without a database. The Supabase wiring lives in functions.ts. */

export type ReviewInput = {
  requestId: string;
  action: ReviewAction;
  adminNote?: string | undefined;
  product?: ApprovedProduct | undefined;
  workspaceId?: string | undefined;
  roleId?: string | undefined;
  brandRole?: BrandRole | undefined;
};

export type ReviewOutcome = {
  ok: true;
  status: string;
  alreadyProvisioned?: boolean;
  userId?: string;
  invitation?: "sent" | "existing_account";
};

export type WaitlistConsole = {
  requests: AccessRequestRow[];
  agencies: AccessRequestAgencyOption[];
  brandWorkspaces: AccessRequestWorkspace[];
  events: AccessRequestEventRow[];
};

export type WaitlistDeps = {
  platformAdminLookup(userId: string): Promise<boolean>;
  listRequests(): Promise<AccessRequestRow[]>;
  listEvents(requestIds: string[]): Promise<AccessRequestEventRow[]>;
  getRequest(id: string): Promise<AccessRequestRow | null>;
  listAgencies(): Promise<AccessRequestAgencyOption[]>;
  listBrandWorkspaces(): Promise<AccessRequestWorkspace[]>;
  findCachedIdentity(email: string): Promise<{ id: string } | null>;
  /** Confirms that the Auth user still carries the address of the application. */
  verifyIdentityEmail(userId: string, email: string): Promise<boolean>;
  /** Removes a cached entry that no longer belongs to the address. */
  invalidateCachedIdentity(email: string): Promise<void>;
  cacheIdentity(email: string, userId: string): Promise<void>;
  findIdentity(email: string): Promise<{ id: string } | null>;
  inviteIdentity(email: string): Promise<{ id: string }>;
  upsertProfile(userId: string, displayName: string): Promise<void>;
  upsertAgencyMembership(params: {
    agencyId: string;
    userId: string;
    roleId: string;
    displayName: string;
    email: string;
  }): Promise<void>;
  upsertBrandMembership(params: {
    workspaceId: string;
    userId: string;
    role: BrandRole;
    displayName: string;
  }): Promise<void>;
  updateRequest(id: string, patch: Partial<AccessRequestRow>): Promise<number>;
  markApproved(id: string, patch: Partial<AccessRequestRow>): Promise<number>;
  insertEvent(event: AuditEventInput): Promise<void>;
};

export function appendNote(existing: string, note: string): string {
  const trimmed = note.trim();
  if (!trimmed) return existing;
  return existing ? `${existing}
${trimmed}` : trimmed;
}

export function createWaitlistService(deps: WaitlistDeps) {
  async function requireAdmin(userId: string): Promise<void> {
    assertPlatformAdmin(await deps.platformAdminLookup(userId));
  }

  /** The queue of applications, the workspaces that may be granted and the audit trail. */
  async function listConsole(userId: string): Promise<WaitlistConsole> {
    await requireAdmin(userId);
    const requests = await deps.listRequests();
    const [agencies, brandWorkspaces] = await Promise.all([
      deps.listAgencies(),
      deps.listBrandWorkspaces(),
    ]);
    const events = requests.length
      ? await deps.listEvents(requests.map((request) => request.id))
      : [];
    return { requests, agencies, brandWorkspaces, events };
  }

  /** Resolves the Auth identity of an applicant without ever guessing. */
  async function resolveIdentity(
    email: string,
  ): Promise<{ userId: string; invitation: "sent" | "existing_account" }> {
    const cached = await deps.findCachedIdentity(email);
    if (cached) {
      // A cached entry is only reused when the Auth user still carries this address,
      // so a stale cache can never approve the wrong person.
      const verified = await deps.verifyIdentityEmail(cached.id, email);
      if (verified) return { userId: cached.id, invitation: "existing_account" };
      await deps.invalidateCachedIdentity(email);
    }

    const existing = await deps.findIdentity(email);
    if (existing) {
      await deps.cacheIdentity(email, existing.id);
      return { userId: existing.id, invitation: "existing_account" };
    }

    // No existing identity. The invitation is the only way to create one, and the
    // applicant sets their own password. A failed invitation throws before anything
    // is written, so the request stays pending and can be retried safely.
    const invited = await deps.inviteIdentity(email);
    await deps.cacheIdentity(email, invited.id);
    return { userId: invited.id, invitation: "sent" };
  }

  /** Approve, reject, keep pending or annotate one application. */
  async function review(userId: string, input: ReviewInput): Promise<ReviewOutcome> {
    await requireAdmin(userId);

    const current = await deps.getRequest(input.requestId);
    if (!current) throw new Error("That access request no longer exists.");

    const note = (input.adminNote ?? "").trim();
    const now = new Date().toISOString();

    if (input.action === "note") {
      if (!note) throw new Error("Write the note before saving it.");
      await deps.updateRequest(current.id, { admin_note: appendNote(current.admin_note, note) });
      await deps.insertEvent(
        buildAuditEvent({
          requestId: current.id,
          eventType: auditEventForAction(input.action),
          actorId: userId,
          previousStatus: current.status,
          newStatus: current.status,
          adminNote: note,
        }),
      );
      return { ok: true, status: current.status };
    }

    if (input.action === "keep_pending") {
      if (note) {
        await deps.updateRequest(current.id, { admin_note: appendNote(current.admin_note, note) });
      }
      await deps.insertEvent(
        buildAuditEvent({
          requestId: current.id,
          eventType: "request_kept_pending",
          actorId: userId,
          previousStatus: current.status,
          newStatus: "pending",
          adminNote: note,
        }),
      );
      return { ok: true, status: "pending" };
    }

    if (input.action === "reject") {
      if (current.status === "approved") {
        throw new Error("An approved request cannot be rejected. Remove the granted access instead.");
      }
      await deps.updateRequest(current.id, {
        status: "rejected",
        previous_status: current.status,
        reviewed_at: now,
        reviewed_by: userId,
        admin_note: note ? appendNote(current.admin_note, note) : current.admin_note,
      });
      await deps.insertEvent(
        buildAuditEvent({
          requestId: current.id,
          eventType: "request_rejected",
          actorId: userId,
          previousStatus: current.status,
          newStatus: "rejected",
          adminNote: note,
        }),
      );
      return { ok: true, status: "rejected" };
    }

    // approve
    if (!approvalIsComplete(input)) {
      throw new Error("Choose the product, workspace and role before approving.");
    }
    if (current.status === "approved" && current.provisioned_user_id) {
      return {
        ok: true,
        status: "approved",
        alreadyProvisioned: true,
        userId: current.provisioned_user_id,
      };
    }

    const [agencies, brandWorkspaces] = await Promise.all([
      deps.listAgencies(),
      deps.listBrandWorkspaces(),
    ]);
    const plan = validateApprovalPlan(input, agencies, brandWorkspaces);
    if (!plan.ok) throw new Error(plan.error);
    const target = plan.value;

    const identity = await resolveIdentity(current.email);

    // The membership is written before the status, so a failure never leaves an
    // approved request without access. Every write is an idempotent upsert.
    await deps.upsertProfile(identity.userId, current.full_name);
    if (target.product === "agency") {
      await deps.upsertAgencyMembership({
        agencyId: target.agencyId,
        userId: identity.userId,
        roleId: target.roleId,
        displayName: current.full_name,
        email: current.email,
      });
    } else {
      await deps.upsertBrandMembership({
        workspaceId: target.workspaceId,
        userId: identity.userId,
        role: target.brandRole,
        displayName: current.full_name,
      });
    }

    const updated = await deps.markApproved(current.id, {
      status: "approved",
      previous_status: current.status,
      reviewed_at: now,
      reviewed_by: userId,
      admin_note: note ? appendNote(current.admin_note, note) : current.admin_note,
      approved_product: target.product,
      approved_workspace_id:
        target.product === "agency" ? target.agencyId : target.workspaceId,
      approved_role_id: target.product === "agency" ? target.roleId : null,
      approved_brand_role: target.product === "brand" ? target.brandRole : null,
      provisioned_at: now,
      provisioned_user_id: identity.userId,
    });

    if (updated === 0) {
      // Another administrator approved the same request first.
      const latest = await deps.getRequest(current.id);
      if (latest?.status === "approved" && latest.provisioned_user_id) {
        return {
          ok: true,
          status: "approved",
          alreadyProvisioned: true,
          userId: latest.provisioned_user_id,
        };
      }
      throw new Error("This request was changed by another administrator. Reload the queue and try again.");
    }

    const approvedWorkspaceId =
      target.product === "agency" ? target.agencyId : target.workspaceId;
    const approvedRoleId = target.product === "agency" ? target.roleId : null;
    const approvedBrandRole = target.product === "brand" ? target.brandRole : null;

    await deps.insertEvent(
      buildAuditEvent({
        requestId: current.id,
        eventType: "request_approved",
        actorId: userId,
        previousStatus: current.status,
        newStatus: "approved",
        adminNote: note,
        approvedProduct: target.product,
        approvedWorkspaceId,
        approvedRoleId,
        approvedBrandRole,
      }),
    );
    await deps.insertEvent(
      buildAuditEvent({
        requestId: current.id,
        eventType: "account_provisioned",
        actorId: userId,
        previousStatus: current.status,
        newStatus: "approved",
        approvedProduct: target.product,
        approvedWorkspaceId,
        approvedRoleId,
        approvedBrandRole,
      }),
    );

    return { ok: true, status: "approved", userId: identity.userId, invitation: identity.invitation };
  }

  return { listConsole, review };
}
