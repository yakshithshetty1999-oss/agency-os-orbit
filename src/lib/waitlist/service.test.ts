import { describe, expect, it, vi } from "vitest";
import { createWaitlistService, type WaitlistDeps } from "./service";
import { PLATFORM_ADMIN_REQUIRED_MESSAGE } from "./authorization";
import type { AuditEventInput } from "./audit";
import type { AccessRequestEventRow, AccessRequestRow } from "./types";

function makeRequest(overrides: Partial<AccessRequestRow> = {}): AccessRequestRow {
  return {
    id: "req-1",
    full_name: "Ada Lovelace",
    email: "ada@example.com",
    normalized_email: "ada@example.com",
    company_name: "Analytical Engines",
    intended_use: "Run a marketing / growth agency",
    operational_challenge: null,
    other_challenge: null,
    status: "pending",
    previous_status: null,
    submitted_at: "2026-01-01T00:00:00.000Z",
    reviewed_at: null,
    reviewed_by: null,
    admin_note: "",
    approved_product: null,
    approved_workspace_id: null,
    approved_role_id: null,
    approved_brand_role: null,
    provisioned_at: null,
    provisioned_user_id: null,
    submitter_ip_hash: "",
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const agencies = [
  {
    id: "agency-1",
    name: "North Studio",
    roles: [{ id: "role-1", name: "Marketing Manager" }],
  },
  {
    id: "agency-2",
    name: "South Studio",
    roles: [{ id: "role-9", name: "Operations Manager" }],
  },
];

function makeDeps(overrides: Partial<WaitlistDeps> = {}) {
  const events: AuditEventInput[] = [];
  const base: WaitlistDeps = {
    platformAdminLookup: vi.fn(async () => true),
    listRequests: vi.fn(async () => [makeRequest()]),
    listEvents: vi.fn(async () => [] as AccessRequestEventRow[]),
    getRequest: vi.fn(async () => makeRequest()),
    listAgencies: vi.fn(async () => agencies),
    listBrandWorkspaces: vi.fn(async () => [{ id: "brand-1", name: "Acme" }]),
    findCachedIdentity: vi.fn(async () => null),
    verifyIdentityEmail: vi.fn(async () => true),
    invalidateCachedIdentity: vi.fn(async () => {}),
    cacheIdentity: vi.fn(async () => {}),
    findIdentity: vi.fn(async () => ({ id: "user-existing" })),
    inviteIdentity: vi.fn(async () => ({ id: "user-new" })),
    upsertProfile: vi.fn(async () => {}),
    upsertAgencyMembership: vi.fn(async () => {}),
    upsertBrandMembership: vi.fn(async () => {}),
    updateRequest: vi.fn(async () => 1),
    markApproved: vi.fn(async () => 1),
    insertEvent: vi.fn(async (event: AuditEventInput) => {
      events.push(event);
    }),
    ...overrides,
  };
  return { deps: base, events };
}

const agencyPlan = {
  requestId: "req-1",
  action: "approve" as const,
  product: "agency" as const,
  workspaceId: "agency-1",
  roleId: "role-1",
};

describe("waitlist service authorisation", () => {
  it("denies an agency owner who is not a platform administrator", async () => {
    const { deps } = makeDeps({ platformAdminLookup: vi.fn(async () => false) });
    const service = createWaitlistService(deps);
    await expect(service.listConsole("agency-owner")).rejects.toThrow(
      PLATFORM_ADMIN_REQUIRED_MESSAGE,
    );
    await expect(service.review("agency-owner", agencyPlan)).rejects.toThrow(
      PLATFORM_ADMIN_REQUIRED_MESSAGE,
    );
  });

  it("denies an ordinary member", async () => {
    const { deps } = makeDeps({ platformAdminLookup: vi.fn(async () => false) });
    const service = createWaitlistService(deps);
    await expect(service.listConsole("member")).rejects.toThrow(
      PLATFORM_ADMIN_REQUIRED_MESSAGE,
    );
  });

  it("never provisions for a caller that is not authorised", async () => {
    const { deps } = makeDeps({ platformAdminLookup: vi.fn(async () => false) });
    const service = createWaitlistService(deps);
    await expect(service.review("member", agencyPlan)).rejects.toThrow();
    expect(deps.inviteIdentity).not.toHaveBeenCalled();
    expect(deps.upsertAgencyMembership).not.toHaveBeenCalled();
    expect(deps.markApproved).not.toHaveBeenCalled();
  });

  it("returns the queue and the audit trail for a platform administrator", async () => {
    const { deps } = makeDeps({
      listEvents: vi.fn(async (): Promise<AccessRequestEventRow[]> => [
        {
          id: "event-1",
          request_id: "req-1",
          event_type: "request_submitted",
          actor_id: null,
          previous_status: null,
          new_status: "pending",
          admin_note: "",
          approved_product: null,
          approved_workspace_id: null,
          approved_role_id: null,
          approved_brand_role: null,
          created_at: "2026-01-01T00:00:00.000Z",
        },
      ]),
    });
    const service = createWaitlistService(deps);
    const console = await service.listConsole("platform-admin");
    expect(console.requests).toHaveLength(1);
    expect(console.events).toHaveLength(1);
    expect(console.agencies.length).toBeGreaterThan(0);
  });
});

describe("waitlist service review actions", () => {
  it("records an internal note without provisioning", async () => {
    const { deps, events } = makeDeps();
    const service = createWaitlistService(deps);
    const result = await service.review("platform-admin", {
      requestId: "req-1",
      action: "note",
      adminNote: "Called the applicant.",
    });
    expect(result.status).toBe("pending");
    expect(deps.updateRequest).toHaveBeenCalled();
    expect(events.map((event) => event.eventType)).toEqual(["admin_note_updated"]);
    expect(deps.inviteIdentity).not.toHaveBeenCalled();
    expect(deps.upsertAgencyMembership).not.toHaveBeenCalled();
  });

  it("keeps a request pending without provisioning", async () => {
    const { deps, events } = makeDeps();
    const service = createWaitlistService(deps);
    const result = await service.review("platform-admin", {
      requestId: "req-1",
      action: "keep_pending",
      adminNote: "Need more information.",
    });
    expect(result.status).toBe("pending");
    expect(events.map((event) => event.eventType)).toEqual(["request_kept_pending"]);
    expect(deps.inviteIdentity).not.toHaveBeenCalled();
    expect(deps.markApproved).not.toHaveBeenCalled();
  });

  it("rejects without provisioning", async () => {
    const { deps, events } = makeDeps();
    const service = createWaitlistService(deps);
    const result = await service.review("platform-admin", {
      requestId: "req-1",
      action: "reject",
      adminNote: "Not a fit.",
    });
    expect(result.status).toBe("rejected");
    expect(events.map((event) => event.eventType)).toEqual(["request_rejected"]);
    expect(deps.inviteIdentity).not.toHaveBeenCalled();
    expect(deps.upsertAgencyMembership).not.toHaveBeenCalled();
    expect(deps.markApproved).not.toHaveBeenCalled();
  });
});

describe("waitlist service approval", () => {
  it("reuses an existing identity instead of inviting again", async () => {
    const { deps, events } = makeDeps();
    const service = createWaitlistService(deps);
    const result = await service.review("platform-admin", agencyPlan);
    expect(result.status).toBe("approved");
    expect(result.invitation).toBe("existing_account");
    expect(result.userId).toBe("user-existing");
    expect(deps.inviteIdentity).not.toHaveBeenCalled();
    expect(deps.upsertAgencyMembership).toHaveBeenCalledWith(
      expect.objectContaining({ agencyId: "agency-1", roleId: "role-1", userId: "user-existing" }),
    );
    expect(events.map((event) => event.eventType)).toEqual([
      "request_approved",
      "account_provisioned",
    ]);
  });

  it("invites a genuinely new identity and never creates a password", async () => {
    const { deps } = makeDeps({ findIdentity: vi.fn(async () => null) });
    const service = createWaitlistService(deps);
    const result = await service.review("platform-admin", agencyPlan);
    expect(result.invitation).toBe("sent");
    expect(deps.inviteIdentity).toHaveBeenCalledWith("ada@example.com");
    const inviteArgs = JSON.stringify((deps.inviteIdentity as ReturnType<typeof vi.fn>).mock.calls);
    expect(inviteArgs).not.toMatch(/password/i);
  });

  it("uses the cached identity when it is known", async () => {
    const { deps } = makeDeps({ findCachedIdentity: vi.fn(async () => ({ id: "user-cached" })) });
    const service = createWaitlistService(deps);
    const result = await service.review("platform-admin", agencyPlan);
    expect(result.userId).toBe("user-cached");
    expect(deps.findIdentity).not.toHaveBeenCalled();
    expect(deps.inviteIdentity).not.toHaveBeenCalled();
  });

  it("verifies the address of a cached identity before reusing it", async () => {
    const { deps } = makeDeps({ findCachedIdentity: vi.fn(async () => ({ id: "user-cached" })) });
    const service = createWaitlistService(deps);
    await service.review("platform-admin", agencyPlan);
    expect(deps.verifyIdentityEmail).toHaveBeenCalledWith("user-cached", "ada@example.com");
  });

  it("resolves the identity again when a cached entry no longer matches", async () => {
    const { deps } = makeDeps({
      findCachedIdentity: vi.fn(async () => ({ id: "user-stale" })),
      verifyIdentityEmail: vi.fn(async () => false),
      findIdentity: vi.fn(async () => ({ id: "user-current" })),
    });
    const service = createWaitlistService(deps);
    const result = await service.review("platform-admin", agencyPlan);
    expect(result.userId).toBe("user-current");
    expect(deps.invalidateCachedIdentity).toHaveBeenCalledWith("ada@example.com");
    expect(deps.inviteIdentity).not.toHaveBeenCalled();
  });

  it("refuses a role from another agency and provisions nothing", async () => {
    const { deps } = makeDeps();
    const service = createWaitlistService(deps);
    await expect(
      service.review("platform-admin", { ...agencyPlan, roleId: "role-9" }),
    ).rejects.toThrow(/does not belong/i);
    expect(deps.inviteIdentity).not.toHaveBeenCalled();
    expect(deps.markApproved).not.toHaveBeenCalled();
  });

  it("refuses an unknown brand workspace and provisions nothing", async () => {
    const { deps } = makeDeps();
    const service = createWaitlistService(deps);
    await expect(
      service.review("platform-admin", {
        requestId: "req-1",
        action: "approve",
        product: "brand",
        workspaceId: "brand-unknown",
        brandRole: "Brand Manager",
      }),
    ).rejects.toThrow(/no longer exists/i);
    expect(deps.inviteIdentity).not.toHaveBeenCalled();
    expect(deps.markApproved).not.toHaveBeenCalled();
  });

  it("is idempotent when the request is already provisioned", async () => {
    const { deps } = makeDeps({
      getRequest: vi.fn(async () =>
        makeRequest({ status: "approved", provisioned_user_id: "user-existing" }),
      ),
    });
    const service = createWaitlistService(deps);
    const result = await service.review("platform-admin", agencyPlan);
    expect(result.alreadyProvisioned).toBe(true);
    expect(result.userId).toBe("user-existing");
    expect(deps.inviteIdentity).not.toHaveBeenCalled();
    expect(deps.markApproved).not.toHaveBeenCalled();
  });

  it("survives a concurrent approval without provisioning twice", async () => {
    const getRequest = vi
      .fn()
      .mockResolvedValueOnce(makeRequest())
      .mockResolvedValue(makeRequest({ status: "approved", provisioned_user_id: "user-other" }));
    const { deps } = makeDeps({ getRequest, markApproved: vi.fn(async () => 0) });
    const service = createWaitlistService(deps);
    const result = await service.review("platform-admin", agencyPlan);
    expect(result.alreadyProvisioned).toBe(true);
    expect(result.userId).toBe("user-other");
  });

  it("fails closed when the identity lookup is uncertain", async () => {
    const { deps } = makeDeps({
      findIdentity: vi.fn(async () => {
        throw new Error("The identity lookup failed: timeout. No invitation was sent.");
      }),
    });
    const service = createWaitlistService(deps);
    await expect(service.review("platform-admin", agencyPlan)).rejects.toThrow(/identity lookup/i);
    expect(deps.inviteIdentity).not.toHaveBeenCalled();
    expect(deps.markApproved).not.toHaveBeenCalled();
  });

  it("keeps the request recoverable when the invitation fails", async () => {
    const { deps } = makeDeps({
      findIdentity: vi.fn(async () => null),
      inviteIdentity: vi.fn(async () => {
        throw new Error("The invitation email could not be sent: smtp not configured.");
      }),
    });
    const service = createWaitlistService(deps);
    await expect(service.review("platform-admin", agencyPlan)).rejects.toThrow(/invitation/i);
    expect(deps.markApproved).not.toHaveBeenCalled();
    expect(deps.updateRequest).not.toHaveBeenCalled();
  });

  it("never marks an approved request without a provisioned account", async () => {
    const { deps } = makeDeps();
    const service = createWaitlistService(deps);
    await service.review("platform-admin", agencyPlan);
    const patch = (deps.markApproved as ReturnType<typeof vi.fn>).mock.calls[0]?.[1];
    expect(patch.status).toBe("approved");
    expect(patch.provisioned_user_id).toBe("user-existing");
    expect(patch.provisioned_at).toBeTruthy();
    expect(patch.reviewed_by).toBe("platform-admin");
  });
});
